import {
  AfterViewChecked,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RaisRadioOrCheckboxComponent, RcState } from '../radio-or-checkbox/rais-radio-or-checkbox.component';

/**
 * Dropdown Menu — RAIS Inputs component
 *
 * The one menu panel for every dropdown. Mirrors the Figma `Dropdown Menu` set
 * and its `Dropdown Menu / Option` rows (file cCX0CnHdQeFNhZBkP12aWS, Inputs
 * page). It replaces the former `rais-dropdown-menu-multiselect` and
 * `rais-dropdown-menu-searchable`.
 *
 * Selection
 *   single  clicking a row commits it (`optionSelected`); the committed row
 *           shows `--color-bg-selected` + `--color-link-primary` text.
 *   multi   rows carry a checkbox and the panel stays open while rows are
 *           checked; checked rows keep the default background.
 *
 * Multi extras
 *   showSelectAll  adds Select All / Clear above the list.
 *   showFooter     adds Cancel / Apply. Use it when the selection should only
 *                  take effect on Apply (page filters). Without it every check
 *                  applies at once (`selectionChange`). Not for single select.
 *
 * Results (`resultsState`)
 *   default     the list; longer lists stop at `maxVisibleRows` (8) and scroll
 *               inside the panel with a real scrollbar
 *   filtered    the rows matching the text typed in the Dropdown field
 *   no-results  empty-state copy, the panel stays open
 *   loading     shown while a remote search runs
 * There is no search box in the menu: searching is typed in `rais-dropdown`
 * (`searchable`).
 *
 * Rows: an option is a string or `{ label, detail?, disabled? }`. `detail` adds
 * a second line (an address, for example); `disabled` rows cannot be chosen.
 * Long labels wrap inside the row and the row grows (CRE-3438).
 *
 * Keyboard (when the list itself has focus): Up/Down/Home/End move the
 * keyboard-active row (focus ring) without committing, Enter or Space commit
 * (multi: toggle), Escape emits `closed`.
 *
 * Styling uses the RAIS design tokens in `src/index.css` only. The row checkbox
 * is the real `rais-radio-or-checkbox` (checkbox, large = 14px box).
 */
export interface DropdownMenuOption {
  label: string;
  /** Second line under the label */
  detail?: string;
  /** The row cannot be chosen */
  disabled?: boolean;
}

export type DropdownMenuItem = string | DropdownMenuOption;
export type DropdownMenuSelectionMode = 'single' | 'multi';
export type DropdownMenuResultsState = 'default' | 'filtered' | 'no-results' | 'loading';

export interface DropdownMenuSelection {
  index: number;
  /** The chosen option's label */
  option: string;
}

/** Turns the mixed `options` input into option objects. */
export function normalizeDropdownOptions(options: readonly DropdownMenuItem[] | null | undefined): DropdownMenuOption[] {
  return (options ?? []).map((o) => (typeof o === 'string' ? { label: o } : o));
}

@Component({
  selector: 'rais-dropdown-menu',
  standalone: true,
  imports: [CommonModule, RaisRadioOrCheckboxComponent],
  templateUrl: './rais-dropdown-menu.component.html',
  styleUrls: ['./rais-dropdown-menu.component.scss'],
})
export class RaisDropdownMenuComponent implements OnChanges, AfterViewChecked {
  private static seq = 0;

  /** Menu options: strings, or `{ label, detail?, disabled? }` objects */
  @Input() options: DropdownMenuItem[] = [
    'Option 1', 'Option 2', 'Option 3', 'Option 4', 'Option 5',
    'Option 6', 'Option 7', 'Option 8', 'Option 9',
  ];
  /** `single` commits one row; `multi` shows checkboxes and stays open */
  @Input() selection: DropdownMenuSelectionMode = 'single';
  /** Single: index of the committed option, -1 for none */
  @Input() selectedIndex: number = -1;
  /** Multi: labels of the checked options */
  @Input() selectedOptions: string[] = [];
  /** Index of the keyboard-active option (arrow-key focus), -1 for none */
  @Input() activeIndex: number = -1;
  /** Rows visible before the list scrolls (the panel's max height) */
  @Input() maxVisibleRows: number = 8;
  /** Which panel to show: the list, or the no-results / loading message */
  @Input() resultsState: DropdownMenuResultsState = 'default';
  /** The text typed in the field, quoted in the no-results copy */
  @Input() query: string = '';
  /** No-results title; `{query}` is replaced with the typed text */
  @Input() noResultsTitle: string = 'No matches for “{query}”';
  /** No-results hint line */
  @Input() noResultsHint: string = 'Check the spelling or try a shorter search.';
  /** Loading title */
  @Input() loadingTitle: string = 'Searching…';
  /** Loading hint line */
  @Input() loadingHint: string = 'Results update as you type.';
  /** Multi: show Select All / Clear above the list */
  @Input() showSelectAll: boolean = false;
  /** Multi: show Cancel / Apply; the selection only takes effect on Apply */
  @Input() showFooter: boolean = false;
  /** Accessible name of the listbox */
  @Input() ariaLabel: string = 'Options';
  /** Whether the list can take focus itself (false when a combobox drives it) */
  @Input() focusable: boolean = true;
  /** `id` of the listbox element, so a combobox can reference it */
  @Input() listboxId?: string;
  /** Prefix for the option ids (`<prefix>-opt-<index>`), for aria-activedescendant */
  @Input() idPrefix?: string;

  /** Single: emits the committed index when an option is chosen */
  @Output() selectedIndexChange = new EventEmitter<number>();
  /** Emits the keyboard-active index as the arrow keys move it */
  @Output() activeIndexChange = new EventEmitter<number>();
  /** Single: emits the chosen option (click, Enter or Space) */
  @Output() optionSelected = new EventEmitter<DropdownMenuSelection>();
  /** Multi: emits the checked labels whenever a row, Select All or Clear changes them */
  @Output() selectionChange = new EventEmitter<string[]>();
  /** Multi with footer: emits the checked labels when Apply is pressed */
  @Output() apply = new EventEmitter<string[]>();
  /** Multi with footer: emits when Cancel or Escape drops the pending changes */
  @Output() cancel = new EventEmitter<void>();
  /** Emits when Escape is pressed on the list */
  @Output() closed = new EventEmitter<void>();

  @ViewChild('viewport') private viewport?: ElementRef<HTMLElement>;

  readonly uid = ++RaisDropdownMenuComponent.seq;

  /** Option row height and gap — keep in sync with the SCSS. */
  private static readonly ROW_HEIGHT = 36;
  private static readonly ROW_GAP = 2;

  /** Multi: the pending selection — what the checkboxes show. */
  private checked = new Set<string>();
  private checkedSource?: string[];
  /** Row under the pointer, for the checkbox hover look. */
  hoveredIndex = -1;

  private cachedOptions?: DropdownMenuItem[];
  private cachedRows: DropdownMenuOption[] = [];
  private pendingScroll = false;

  /** The options as objects. Memoized so the rows stay stable between checks. */
  get rows(): DropdownMenuOption[] {
    if (this.options !== this.cachedOptions) {
      this.cachedOptions = this.options;
      this.cachedRows = normalizeDropdownOptions(this.options);
    }
    return this.cachedRows;
  }

  get isMulti(): boolean {
    return this.selection === 'multi';
  }

  get showList(): boolean {
    return this.resultsState === 'default' || this.resultsState === 'filtered';
  }

  get showHeader(): boolean {
    return this.isMulti && this.showSelectAll && this.showList;
  }

  get showActions(): boolean {
    return this.isMulti && this.showFooter;
  }

  get maxHeight(): string {
    const rows = Math.max(1, this.maxVisibleRows);
    return `${rows * RaisDropdownMenuComponent.ROW_HEIGHT + (rows - 1) * RaisDropdownMenuComponent.ROW_GAP}px`;
  }

  get messageTitle(): string {
    return this.resultsState === 'loading'
      ? this.loadingTitle
      : this.noResultsTitle.replace('{query}', this.query.trim());
  }

  get messageHint(): string {
    return this.resultsState === 'loading' ? this.loadingHint : this.noResultsHint;
  }

  get activeOptionId(): string | null {
    return this.showList && this.activeIndex >= 0 && this.activeIndex < this.rows.length
      ? this.optionId(this.activeIndex)
      : null;
  }

  /** Multi: the checked labels, in the order they were checked. */
  get checkedOptions(): string[] {
    this.syncChecked();
    return Array.from(this.checked);
  }

  optionId(index: number): string {
    return `${this.idPrefix ?? `rais-menu-${this.uid}`}-opt-${index}`;
  }

  ngOnChanges(changes: SimpleChanges): void {
    const active = changes['activeIndex'];
    if ((active && active.currentValue !== active.previousValue) || changes['options']) this.pendingScroll = true;
    // Filtering (`options`) keeps the pending checks; only a new applied selection resets them.
    if (changes['selectedOptions']) this.resetChecked();
  }

  ngAfterViewChecked(): void {
    if (!this.pendingScroll) return;
    this.pendingScroll = false;
    this.scrollActiveIntoView();
  }

  isSelected(index: number): boolean {
    const row = this.rows[index];
    if (!row) return false;
    return this.isMulti ? this.isChecked(row.label) : index === this.selectedIndex;
  }

  isChecked(label: string): boolean {
    this.syncChecked();
    return this.checked.has(label);
  }

  checkState(row: DropdownMenuOption, index: number): RcState {
    if (row.disabled) return 'disabled';
    if (this.isChecked(row.label)) return 'selected';
    return index === this.hoveredIndex || index === this.activeIndex ? 'hover' : 'unselected';
  }

  /** Single: commits the row. Multi: toggles its checkbox. Disabled rows do nothing. */
  select(index: number): void {
    const row = this.rows[index];
    if (!row || row.disabled) return;
    if (this.isMulti) {
      this.syncChecked();
      if (this.checked.has(row.label)) this.checked.delete(row.label);
      else this.checked.add(row.label);
      this.emitSelection();
      return;
    }
    this.selectedIndex = index;
    this.selectedIndexChange.emit(index);
    this.optionSelected.emit({ index, option: row.label });
  }

  /** Checks every row in the list (the filtered rows while searching). */
  selectAll(): void {
    this.syncChecked();
    for (const row of this.rows) if (!row.disabled) this.checked.add(row.label);
    this.emitSelection();
  }

  /** Unchecks everything, in the list or filtered out of it. */
  clear(): void {
    this.syncChecked();
    this.checked.clear();
    this.emitSelection();
  }

  onApply(): void {
    this.apply.emit(this.checkedOptions);
  }

  onCancel(): void {
    this.resetChecked();
    this.cancel.emit();
  }

  setActive(index: number, direction: 1 | -1 = 1): void {
    const next = this.nextEnabled(index, direction);
    if (next < 0 || next === this.activeIndex) return;
    this.activeIndex = next;
    this.activeIndexChange.emit(next);
    this.scrollActiveIntoView();
  }

  onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown': this.setActive(this.activeIndex + 1, 1); break;
      case 'ArrowUp': this.setActive(this.activeIndex - 1, -1); break;
      case 'Home': this.setActive(0, 1); break;
      case 'End': this.setActive(this.rows.length - 1, -1); break;
      case 'Enter':
      case ' ':
        if (this.activeIndex >= 0) this.select(this.activeIndex);
        break;
      default: return;
    }
    event.preventDefault();
  }

  /** Escape anywhere in the panel: drop pending changes (footer) and ask to close. */
  onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.showActions) this.onCancel();
    this.closed.emit();
  }

  trackOption(index: number): number { return index; }

  /** The closest selectable row at or after `index` in `direction`; -1 when there is none. */
  private nextEnabled(index: number, direction: 1 | -1): number {
    const n = this.rows.length;
    if (!n) return -1;
    let i = Math.min(Math.max(index, 0), n - 1);
    while (i >= 0 && i < n && this.rows[i].disabled) i += direction;
    return i >= 0 && i < n ? i : -1;
  }

  private syncChecked(): void {
    if (this.checkedSource !== this.selectedOptions) this.resetChecked();
  }

  private resetChecked(): void {
    this.checkedSource = this.selectedOptions;
    this.checked = new Set(this.selectedOptions ?? []);
  }

  private emitSelection(): void {
    this.selectionChange.emit(Array.from(this.checked));
  }

  private scrollActiveIntoView(): void {
    const vp = this.viewport?.nativeElement;
    if (!vp || this.activeIndex < 0) return;
    const el = vp.querySelector<HTMLElement>(`[data-rais-option="${this.activeIndex}"]`);
    if (!el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < vp.scrollTop) vp.scrollTop = top;
    else if (bottom > vp.scrollTop + vp.clientHeight) vp.scrollTop = bottom - vp.clientHeight;
  }
}
