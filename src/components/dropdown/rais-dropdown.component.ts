import {
  AfterViewChecked,
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  DropdownMenuItem,
  DropdownMenuOption,
  DropdownMenuResultsState,
  DropdownMenuSelection,
  DropdownMenuSelectionMode,
  RaisDropdownMenuComponent,
  normalizeDropdownOptions,
} from '../dropdown-menu/rais-dropdown-menu.component';
import { RaisSelectionLabelComponent } from '../selection-label/rais-selection-label.component';

/**
 * Dropdown — RAIS Inputs component
 *
 * One dropdown field for every select. Mirrors the Figma `Dropdown` set (file
 * cCX0CnHdQeFNhZBkP12aWS, Inputs page). It replaces the former
 * `rais-dropdown-multiselect` and `rais-dropdown-searchable`.
 *
 * selection
 *   single  one value (`value`, `valueChange`)
 *   multi   several values shown as chips (`values`, `valuesChange`). When the
 *           chips do not fit on one line the field shows "N items selected"
 *           (Figma "Filled Overflow").
 *
 * searchable
 *   false   Space / Enter / Up / Down open the menu; typing a letter jumps to
 *           the first matching option.
 *   true    the user types in the field itself to filter the menu (there is no
 *           search box inside the menu). Focus opens the full list, typing
 *           filters it and the first match is keyboard-active, the X clears.
 *           `queryChange` emits the typed text for remote search; set `loading`
 *           while results are being fetched.
 *
 * All: Up / Down move the keyboard-active row (focus ring) without committing,
 * Enter commits (multi: toggles), Escape closes, Tab closes and moves on.
 *
 * Multi extras (passed to `rais-dropdown-menu`): `showSelectAll` adds Select
 * All / Clear; `showFooter` adds Cancel / Apply, and the selection then only
 * takes effect on Apply. Without the footer each check applies at once.
 *
 * Width: the field is fluid — it fills its container, so it lines up with the
 * text fields next to it in a drawer. Wrap it to size it (the stories use
 * 350px). A long value is cut with an ellipsis in the closed field and wraps
 * in the open menu (CRE-3438).
 *
 * `state` only forces the look for static mockups (`open` and `typing` draw
 * the menu). Real interaction opens and closes the menu itself.
 *
 * Icons (public/assets/boxicons/): bx-caret-down.svg, bx-caret-up.svg and
 * bx-x-large-spacing.svg, drawn as token-colored masks.
 */
export type DropdownState =
  | 'default'
  | 'filled'
  | 'filled-overflow'
  | 'focus'
  | 'open'
  | 'typing'
  | 'error'
  | 'disabled';

export type DropdownSelection = DropdownMenuSelectionMode;

@Component({
  selector: 'rais-dropdown',
  standalone: true,
  imports: [CommonModule, RaisDropdownMenuComponent, RaisSelectionLabelComponent],
  templateUrl: './rais-dropdown.component.html',
  styleUrls: ['./rais-dropdown.component.scss'],
})
export class RaisDropdownComponent implements OnChanges, AfterViewInit, AfterViewChecked, OnDestroy {
  private static seq = 0;

  /** Field label */
  @Input() label: string = 'Label';
  /** Whether to show the label row */
  @Input() showLabel: boolean = true;
  /** Whether to show the "(Optional)" hint next to the label */
  @Input() optional: boolean = false;
  /** Whether to show the instructions line under the label */
  @Input() instructions: boolean = false;
  /** The instructions text; long text wraps above the field */
  @Input() instructionsText: string = 'More instructions here.';
  /** Placeholder shown when there is no value */
  @Input() placeholder: string = '-- Select --';
  /** `single` holds one value; `multi` holds several, shown as chips */
  @Input() selection: DropdownSelection = 'single';
  /** The user types in the field to filter the menu */
  @Input() searchable: boolean = false;
  /** Single: the selected value (empty shows the placeholder) */
  @Input() value: string = '';
  /** Multi: the selected values */
  @Input() values: string[] = [];
  /** Searchable: the typed text */
  @Input() query: string = '';
  /** Searchable: show the loading panel while results are being fetched */
  @Input() loading: boolean = false;
  /** Visual state for static mockups (`open` and `typing` draw the menu) */
  @Input() state: DropdownState = 'default';
  /** Error message shown when state === 'error' */
  @Input() errorMessage: string = 'Error message.';
  /** Menu options: strings, or `{ label, detail?, disabled? }` objects */
  @Input() options: DropdownMenuItem[] = [
    'Option 1', 'Option 2', 'Option 3', 'Option 4', 'Option 5',
    'Option 6', 'Option 7', 'Option 8', 'Option 9',
  ];
  /** Menu rows visible before the menu scrolls */
  @Input() maxVisibleRows: number = 8;
  /** Multi: show Select All / Clear above the list */
  @Input() showSelectAll: boolean = false;
  /** Multi: show Cancel / Apply; the selection only takes effect on Apply */
  @Input() showFooter: boolean = false;

  /** Single: emits the new value when an option is committed ('' when cleared) */
  @Output() valueChange = new EventEmitter<string>();
  /** Multi: emits the new values when they change */
  @Output() valuesChange = new EventEmitter<string[]>();
  /** Searchable: emits the typed text as it changes */
  @Output() queryChange = new EventEmitter<string>();
  /** Emits when the menu opens (true) or closes (false) */
  @Output() openChange = new EventEmitter<boolean>();

  @ViewChild('trigger') private triggerEl?: ElementRef<HTMLElement>;
  @ViewChild('input') private inputEl?: ElementRef<HTMLInputElement>;
  @ViewChild('chips') private chipsEl?: ElementRef<HTMLElement>;
  @ViewChild(RaisDropdownMenuComponent) private menu?: RaisDropdownMenuComponent;

  readonly uid = ++RaisDropdownComponent.seq;
  /** The menu was opened by the user (as opposed to `state="open"`). */
  menuOpen = false;
  /** Keyboard-active row in the menu, -1 for none. */
  activeIndex = -1;
  /** Multi: the chips do not fit on one line, so the count is shown instead. */
  overflowing = false;

  /** Searchable: the user has edited the text since the menu opened. */
  private editing = false;
  private typeahead = '';
  private typeaheadTimer?: ReturnType<typeof setTimeout>;
  private needsMeasure = true;
  private destroyed = false;
  /** Set while the field is refocused after a commit, so that focus does not reopen the menu. */
  private skipFocusOpen = false;
  private resizeObserver?: ResizeObserver;

  private cachedQuery = '';
  private cachedOptions?: DropdownMenuItem[];
  private cachedAll: DropdownMenuOption[] = [];
  private cachedRows: DropdownMenuOption[] = [];

  constructor(
    private readonly host: ElementRef<HTMLElement>,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  get isMulti(): boolean { return this.selection === 'multi'; }
  get isDisabled(): boolean { return this.state === 'disabled'; }
  get isError(): boolean { return this.state === 'error'; }
  get isFocus(): boolean { return this.state === 'focus'; }
  get isOpen(): boolean {
    return !this.isDisabled && (this.state === 'open' || this.state === 'typing' || this.menuOpen);
  }
  get hasValue(): boolean { return this.isMulti ? this.values.length > 0 : !!this.value; }
  get isFilled(): boolean { return this.hasValue; }
  get displayValue(): string { return this.value || this.placeholder; }
  get showCount(): boolean {
    return this.isMulti && this.values.length > 0 && (this.overflowing || this.state === 'filled-overflow');
  }
  get countText(): string {
    return `${this.values.length} ${this.values.length === 1 ? 'item' : 'items'} selected`;
  }
  /** Multi shows the X while it holds values; searchable single while it holds a value or typed text. */
  get showClear(): boolean {
    if (this.isDisabled) return false;
    if (this.isMulti) return this.values.length > 0 || (this.searchable && !!this.query);
    return this.searchable && !!(this.value || this.query);
  }
  get showDivider(): boolean { return this.isMulti || this.searchable; }
  get clearLabel(): string {
    return this.isMulti && this.values.length ? 'Clear selections' : 'Clear';
  }

  /** Searchable: the text in the field. Before the user edits, a single select shows its value. */
  get inputValue(): string {
    if (this.query || this.editing || this.isMulti) return this.query;
    return this.value;
  }
  get inputPlaceholder(): string {
    return this.isMulti && this.values.length ? '' : this.placeholder;
  }

  /** The options matching the typed text (all of them when nothing is typed). Memoized so the menu's inputs stay stable. */
  get rows(): DropdownMenuOption[] {
    if (this.options !== this.cachedOptions) {
      this.cachedOptions = this.options;
      this.cachedAll = normalizeDropdownOptions(this.options);
      this.cachedQuery = '\u0000';
    }
    const q = this.searchable ? this.query.trim().toLowerCase() : '';
    if (q !== this.cachedQuery) {
      this.cachedQuery = q;
      this.cachedRows = q
        ? this.cachedAll.filter((o) => o.label.toLowerCase().includes(q) || (o.detail ?? '').toLowerCase().includes(q))
        : this.cachedAll;
    }
    return this.cachedRows;
  }

  get resultsState(): DropdownMenuResultsState {
    if (this.loading) return 'loading';
    if (!this.searchable || !this.query.trim()) return 'default';
    return this.rows.length ? 'filtered' : 'no-results';
  }

  get selectedIndex(): number {
    return !this.isMulti && this.value ? this.rows.findIndex((o) => o.label === this.value) : -1;
  }

  /** The keyboard-active row: while mocking `state="typing"`, the first match. */
  get effectiveActiveIndex(): number {
    if (this.activeIndex >= 0) return this.activeIndex;
    return this.state === 'typing' && this.query.trim() ? this.firstEnabled() : -1;
  }

  get labelId(): string { return `rais-dropdown-${this.uid}-label`; }
  get instructionsId(): string { return `rais-dropdown-${this.uid}-instructions`; }
  get listboxId(): string { return `rais-dropdown-${this.uid}-listbox`; }
  get activeOptionId(): string | null {
    const i = this.effectiveActiveIndex;
    return this.isOpen && i >= 0 ? `${this.listboxId}-opt-${i}` : null;
  }

  ngOnChanges(): void {
    this.needsMeasure = true;
  }

  ngAfterViewInit(): void {
    // A narrower or wider field changes whether the chips fit.
    if (typeof ResizeObserver !== 'undefined' && this.triggerEl) {
      this.resizeObserver = new ResizeObserver(() => this.measureChips());
      this.resizeObserver.observe(this.triggerEl.nativeElement);
    }
  }

  ngAfterViewChecked(): void {
    if (!this.needsMeasure) return;
    this.needsMeasure = false;
    // After this check, so the flag never changes while the view is being verified.
    Promise.resolve().then(() => this.measureChips());
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    clearTimeout(this.typeaheadTimer);
  }

  toggle(): void {
    if (this.menuOpen) this.close();
    else this.open();
  }

  open(): void {
    if (this.menuOpen || this.isDisabled) return;
    this.menuOpen = true;
    this.editing = false;
    this.activeIndex = this.selectedIndex >= 0 ? this.selectedIndex : this.firstEnabled();
    this.openChange.emit(true);
  }

  close(refocus = false): void {
    if (!this.menuOpen) return;
    this.menuOpen = false;
    this.activeIndex = -1;
    this.editing = false;
    this.setQuery('');
    this.openChange.emit(false);
    if (refocus) {
      this.skipFocusOpen = true;
      this.focusField();
      this.skipFocusOpen = false;
    }
  }

  /** A click on the field (not on a chip X or the clear X) opens or closes the menu. */
  onTriggerClick(): void {
    if (this.isDisabled) return;
    if (this.searchable) {
      this.inputEl?.nativeElement.focus();
      if (!this.menuOpen) this.open();
      return;
    }
    this.toggle();
  }

  onCaretClick(event: Event): void {
    if (!this.searchable || this.isDisabled) return; // the field's own click handles it
    event.stopPropagation();
    if (this.menuOpen) this.close();
    else {
      this.open();
      this.inputEl?.nativeElement.focus();
    }
  }

  // ── Menu events ──────────────────────────────────────────────────────────
  onOptionSelected(selection: DropdownMenuSelection): void {
    this.value = selection.option;
    this.valueChange.emit(this.value);
    this.close(true);
  }

  /** Multi without the footer: every check applies at once. */
  onSelectionChange(values: string[]): void {
    if (!this.showFooter) this.setValues(values);
  }

  onApply(values: string[]): void {
    this.setValues(values);
    this.close(true);
  }

  onCancel(): void {
    this.close(true);
  }

  // ── Field actions ────────────────────────────────────────────────────────
  removeValue(value: string): void {
    if (this.isDisabled) return;
    this.setValues(this.values.filter((v) => v !== value));
  }

  clear(event: Event): void {
    event.stopPropagation();
    if (this.searchable && this.query) {
      // Typing: the X clears the typed text first.
      this.setQuery('');
      this.editing = true;
      this.activeIndex = this.firstEnabled();
    } else if (this.isMulti) {
      this.setValues([]);
    } else {
      this.value = '';
      this.editing = true;
      this.valueChange.emit('');
    }
    this.focusField();
  }

  // ── Searchable: the input ────────────────────────────────────────────────
  onInput(event: Event): void {
    this.editing = true;
    this.setQuery((event.target as HTMLInputElement).value);
    if (!this.menuOpen) this.open();
    this.editing = true; // open() resets it
    this.activeIndex = this.firstEnabled();
  }

  onInputFocus(): void {
    // Single with a value: select the text so typing replaces it.
    if (!this.isMulti && this.value && !this.query) this.inputEl?.nativeElement.select();
    if (!this.menuOpen && !this.skipFocusOpen) this.open();
  }

  onInputKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        if (!this.menuOpen) this.open();
        else this.moveActive(1);
        break;
      case 'ArrowUp':
        if (!this.menuOpen) this.open();
        else this.moveActive(-1);
        break;
      case 'Enter':
        if (this.isOpen && this.effectiveActiveIndex >= 0) this.commit(this.effectiveActiveIndex);
        else return;
        break;
      case 'Escape':
        if (!this.menuOpen) return;
        this.cancelOrClose();
        break;
      case 'Backspace':
        // Multi: Backspace in an empty field removes the last chip.
        if (this.isMulti && !this.query && this.values.length && !this.showFooter) {
          this.setValues(this.values.slice(0, -1));
          break;
        }
        return;
      case 'Tab': this.close(); return;
      default: return;
    }
    event.preventDefault();
  }

  // ── Not searchable: the field itself is the combobox ─────────────────────
  onTriggerKeydown(event: KeyboardEvent): void {
    if (this.searchable || this.isDisabled) return;
    if (event.target !== this.triggerEl?.nativeElement) return; // the clear X handles its own keys
    const key = event.key;
    if (!this.menuOpen) {
      if (key === 'Enter' || key === ' ' || key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        this.open();
        return;
      }
      if (this.isMulti && key === 'Backspace' && this.values.length) {
        event.preventDefault();
        this.setValues(this.values.slice(0, -1));
        return;
      }
      if (this.isTypeahead(event)) {
        event.preventDefault();
        this.open();
        this.jumpTo(key);
      }
      return;
    }
    switch (key) {
      case 'ArrowDown': this.moveActive(1); break;
      case 'ArrowUp': this.moveActive(-1); break;
      case 'Home': this.activeIndex = this.firstEnabled(); break;
      case 'End': this.activeIndex = this.lastEnabled(); break;
      case 'Enter':
      case ' ':
        this.commit(this.activeIndex);
        break;
      case 'Escape': this.cancelOrClose(); break;
      case 'Tab': this.close(); return;
      default:
        if (this.isTypeahead(event)) this.jumpTo(key);
        else return;
    }
    event.preventDefault();
  }

  /** Close when focus or a click lands outside the field. */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.menuOpen && !this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  @HostListener('focusout', ['$event'])
  onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (this.menuOpen && next && !this.host.nativeElement.contains(next)) this.close();
  }

  trackValue(_: number, value: string): string { return value; }

  /** Single: commit the row and close. Multi: toggle its checkbox. Both go through the menu. */
  private commit(index: number): void {
    if (index < 0 || index >= this.rows.length) return;
    this.menu?.select(index);
  }

  /** Escape: with a footer it drops the pending checks, like Cancel. */
  private cancelOrClose(): void {
    if (this.isMulti && this.showFooter) this.menu?.onCancel();
    else this.close(true);
  }

  private setValues(values: string[]): void {
    this.values = values;
    this.overflowing = false; // chips are drawn again, then measured
    this.needsMeasure = true;
    this.valuesChange.emit(values);
  }

  private setQuery(text: string): void {
    if (text === this.query) return;
    this.query = text;
    this.queryChange.emit(text);
  }

  private focusField(): void {
    (this.searchable ? this.inputEl : this.triggerEl)?.nativeElement.focus();
  }

  private firstEnabled(): number {
    return this.rows.findIndex((o) => !o.disabled);
  }

  private lastEnabled(): number {
    for (let i = this.rows.length - 1; i >= 0; i--) if (!this.rows[i].disabled) return i;
    return -1;
  }

  private moveActive(delta: 1 | -1): void {
    const n = this.rows.length;
    if (!n) return;
    let i = this.activeIndex + delta;
    while (i >= 0 && i < n && this.rows[i].disabled) i += delta;
    if (i >= 0 && i < n) this.activeIndex = i;
  }

  private isTypeahead(event: KeyboardEvent): boolean {
    return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && event.key !== ' ';
  }

  private jumpTo(char: string): void {
    clearTimeout(this.typeaheadTimer);
    this.typeahead += char.toLowerCase();
    this.typeaheadTimer = setTimeout(() => (this.typeahead = ''), 500);
    const start = this.activeIndex + 1;
    const n = this.rows.length;
    for (let i = 0; i < n; i++) {
      const idx = (start + i) % n;
      if (!this.rows[idx].disabled && this.rows[idx].label.toLowerCase().startsWith(this.typeahead)) {
        this.activeIndex = idx;
        return;
      }
    }
  }

  /** Multi: switch to "N items selected" when the chips are wider than the field. */
  private measureChips(): void {
    if (this.destroyed) return;
    const el = this.chipsEl?.nativeElement;
    const over = !!el && el.scrollWidth > el.clientWidth + 1;
    if (over === this.overflowing) return;
    this.overflowing = over;
    this.cdr.detectChanges();
  }
}
