import {
  AfterViewChecked,
  AfterViewInit,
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
import { RaisButtonComponent } from '../button/rais-button.component';
import { RaisRadioOrCheckboxComponent } from '../radio-or-checkbox/rais-radio-or-checkbox.component';

/**
 * PageFilter Dropdown Menu — RAIS Filters component
 *
 * The menu panel under `rais-page-filter-dropdown` (the pill-shaped page
 * filter). Mirrors the Figma `PageFilter Dropdown Menu` set (file
 * cCX0CnHdQeFNhZBkP12aWS, Filters page). Unlike `rais-dropdown-menu`, this
 * panel has its own search field: the pill is too narrow to type in, so the
 * user types in the Search field at the top of the open menu to narrow the list.
 *
 *   selection   single · multi
 *   states      default (menu just opened, full list, scrolls after
 *               `maxVisibleRows` rows) · typing (only the rows matching the
 *               search text; the first match is keyboard-active, so Enter
 *               commits or toggles it; X clears the text) · no results
 *
 * Multi: Select All / Clear (`showSelectAll`), Search, checkbox rows,
 * Cancel / Apply. Single: Search, plain rows, Cancel / Apply.
 * With `showFooter` on, choices take effect on Apply (`applied`); with it off,
 * every click emits `applied` straight away.
 *
 * Indices (`selectedIndex`, `selectedIndices`) always refer to `options`, not
 * to the filtered list. Place the panel 4px below the pill, left edges aligned.
 *
 * Keyboard (focus in Search): Up/Down move the active row, Enter commits
 * (single) or toggles (multi), Escape emits `closed`.
 *
 * Styling uses the RAIS design tokens in `src/index.css` only.
 */
export type PageFilterMenuSelection = 'single' | 'multi';

export interface PageFilterMenuApplied {
  indices: number[];
  options: string[];
}

@Component({
  selector: 'rais-page-filter-dropdown-menu',
  standalone: true,
  imports: [CommonModule, RaisButtonComponent, RaisRadioOrCheckboxComponent],
  templateUrl: './rais-page-filter-dropdown-menu.component.html',
  styleUrls: ['./rais-page-filter-dropdown-menu.component.scss'],
})
export class RaisPageFilterDropdownMenuComponent implements OnChanges, AfterViewInit, AfterViewChecked {
  private static seq = 0;

  /** Options to list */
  @Input() options: string[] = [
    'Option 1', "Builders & Tradesmen's Insurance Services, Inc.", 'Option 3', 'Option 4', 'Option 5',
    'Option 6', 'Option 7', 'Option 8', 'Option 9', 'Option 10', 'Option 11', 'Option 12',
  ];
  /** single = plain rows, one value | multi = checkbox rows, several values */
  @Input() selection: PageFilterMenuSelection = 'multi';
  /** Committed option for `single` (index into `options`, -1 for none) */
  @Input() selectedIndex: number = -1;
  /** Committed options for `multi` (indices into `options`) */
  @Input() selectedIndices: number[] = [];
  /** Text in the Search field; the list shows only the options containing it */
  @Input() query: string = '';
  /** Search field placeholder */
  @Input() searchPlaceholder: string = 'Search...';
  /** Multi only: show Select All / Clear above the search field */
  @Input() showSelectAll: boolean = true;
  /** Show Cancel / Apply. Off: every click applies straight away */
  @Input() showFooter: boolean = true;
  /** Put the cursor in the Search field when the menu opens */
  @Input() focusSearch: boolean = true;
  /** Rows visible before the list scrolls */
  @Input() maxVisibleRows: number = 8;
  /** No-results title; `{query}` is replaced with the search text */
  @Input() noResultsTitle: string = 'No matches for “{query}”';
  /** No-results hint line */
  @Input() noResultsHint: string = 'Check the spelling or try a shorter search.';
  /** Accessible name of the option list */
  @Input() ariaLabel: string = 'Filter options';

  /** Emits the search text as the user types or clears it */
  @Output() queryChange = new EventEmitter<string>();
  /** Single: emits the chosen index (pending until Apply when the footer is shown) */
  @Output() selectedIndexChange = new EventEmitter<number>();
  /** Multi: emits the checked indices (pending until Apply when the footer is shown) */
  @Output() selectedIndicesChange = new EventEmitter<number[]>();
  /** Emits the selection that takes effect: on Apply, or on every click without a footer */
  @Output() applied = new EventEmitter<PageFilterMenuApplied>();
  /** Emits when Cancel is clicked; the pending choices are discarded */
  @Output() cancelled = new EventEmitter<void>();
  /** Emits when Escape is pressed */
  @Output() closed = new EventEmitter<void>();

  @ViewChild('search') private searchInput?: ElementRef<HTMLInputElement>;
  @ViewChild('viewport') private viewport?: ElementRef<HTMLElement>;

  readonly uid = ++RaisPageFilterDropdownMenuComponent.seq;

  /** Row height and gap — keep in sync with the SCSS. */
  private static readonly ROW_HEIGHT = 36;
  private static readonly ROW_GAP = 2;

  /** Pending choices, shown in the rows until Apply or Cancel. */
  pendingIndex = -1;
  pendingIndices = new Set<number>();
  /** Keyboard-active row: a position in `visible`, -1 for none. */
  activeRow = -1;

  private pendingScroll = false;

  get isMulti(): boolean { return this.selection === 'multi'; }

  /** The options matching the search text, with their index in `options`. */
  get visible(): { index: number; label: string }[] {
    const q = this.query.trim().toLowerCase();
    return this.options
      .map((label, index) => ({ index, label }))
      .filter((o) => !q || o.label.toLowerCase().includes(q));
  }

  get hasQuery(): boolean { return this.query.length > 0; }
  get noResults(): boolean { return this.visible.length === 0; }
  get noResultsText(): string { return this.noResultsTitle.replace('{query}', this.query.trim()); }

  get maxHeight(): string {
    const rows = Math.max(1, this.maxVisibleRows);
    const { ROW_HEIGHT, ROW_GAP } = RaisPageFilterDropdownMenuComponent;
    return `${rows * ROW_HEIGHT + (rows - 1) * ROW_GAP}px`;
  }

  get listboxId(): string { return `rais-pf-menu-${this.uid}-list`; }
  optionId(row: number): string { return `rais-pf-menu-${this.uid}-opt-${row}`; }
  get activeOptionId(): string | null {
    return this.activeRow >= 0 && this.activeRow < this.visible.length ? this.optionId(this.activeRow) : null;
  }

  isChecked(index: number): boolean {
    return this.isMulti ? this.pendingIndices.has(index) : this.pendingIndex === index;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedIndex'] || changes['selection']) this.pendingIndex = this.selectedIndex;
    if (changes['selectedIndices'] || changes['selection']) this.pendingIndices = new Set(this.selectedIndices ?? []);
    if (changes['query'] || changes['options']) this.resetActive();
  }

  ngAfterViewInit(): void {
    if (this.focusSearch) setTimeout(() => this.searchInput?.nativeElement.focus());
  }

  ngAfterViewChecked(): void {
    if (!this.pendingScroll) return;
    this.pendingScroll = false;
    this.scrollActiveIntoView();
  }

  // ---- Search ----

  onSearchInput(value: string): void {
    this.query = value;
    this.queryChange.emit(value);
    this.resetActive();
  }

  clearSearch(): void {
    this.onSearchInput('');
    this.searchInput?.nativeElement.focus();
  }

  onSearchKeydown(event: KeyboardEvent): void {
    const n = this.visible.length;
    switch (event.key) {
      case 'ArrowDown': if (n) this.setActive(this.activeRow + 1); break;
      case 'ArrowUp': if (n) this.setActive(this.activeRow - 1); break;
      case 'Enter':
        if (this.activeRow >= 0 && this.activeRow < n) this.choose(this.visible[this.activeRow].index);
        break;
      case 'Escape': this.closed.emit(); break;
      default: return;
    }
    event.preventDefault();
  }

  // ---- Choosing ----

  choose(index: number): void {
    if (this.isMulti) {
      const next = new Set(this.pendingIndices);
      if (next.has(index)) next.delete(index); else next.add(index);
      this.setPendingMulti(next);
    } else {
      this.pendingIndex = index;
      this.selectedIndexChange.emit(index);
      if (!this.showFooter) this.apply();
    }
  }

  /** Checks every option the search shows (all options when the search is empty). */
  selectAll(): void {
    const next = new Set(this.pendingIndices);
    this.visible.forEach((o) => next.add(o.index));
    this.setPendingMulti(next);
  }

  clearAll(): void {
    this.setPendingMulti(new Set());
  }

  apply(): void {
    const indices = this.isMulti
      ? [...this.pendingIndices].sort((a, b) => a - b)
      : this.pendingIndex >= 0 ? [this.pendingIndex] : [];
    this.applied.emit({ indices, options: indices.map((i) => this.options[i]) });
  }

  cancel(): void {
    this.pendingIndex = this.selectedIndex;
    this.pendingIndices = new Set(this.selectedIndices ?? []);
    this.cancelled.emit();
  }

  trackRow(_: number, o: { index: number }): number { return o.index; }

  private setPendingMulti(next: Set<number>): void {
    this.pendingIndices = next;
    this.selectedIndicesChange.emit([...next].sort((a, b) => a - b));
    if (!this.showFooter) this.apply();
  }

  // ---- Keyboard-active row ----

  /** While typing, the first match is active so Enter commits it; with no search text, nothing is. */
  private resetActive(): void {
    this.activeRow = this.query.trim() && this.visible.length ? 0 : -1;
    this.pendingScroll = true;
  }

  private setActive(row: number): void {
    const n = this.visible.length;
    this.activeRow = Math.min(Math.max(row, 0), n - 1);
    this.pendingScroll = true;
  }

  private scrollActiveIntoView(): void {
    const vp = this.viewport?.nativeElement;
    if (!vp || this.activeRow < 0) return;
    const el = vp.querySelector<HTMLElement>(`[data-rais-row="${this.activeRow}"]`);
    if (!el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < vp.scrollTop) vp.scrollTop = top;
    else if (bottom > vp.scrollTop + vp.clientHeight) vp.scrollTop = bottom - vp.clientHeight;
  }
}
