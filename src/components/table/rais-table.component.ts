import {
  AfterContentInit,
  ChangeDetectorRef,
  Component,
  ContentChild,
  ContentChildren,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  QueryList,
  SimpleChanges,
  TemplateRef,
  ViewChild,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RaisTableColumnComponent } from '../table-column/rais-table-column.component';
import { RaisTableHeaderComponent } from '../table-header/rais-table-header.component';
import { RaisTableCellComponent } from '../table-cell/rais-table-cell.component';
import { RaisDatatableFooterComponent } from '../datatable-footer/rais-datatable-footer.component';
import { RaisTooltipComponent } from '../tooltip/rais-tooltip.component';
import { RaisTableCellDefDirective, RaisTableEmptyDefDirective } from './rais-table-templates.directive';
import {
  RaisTableCellContext,
  RaisTableColumnDef,
  RaisTableColumnWidths,
  RaisTableHeaderContext,
  RaisTableSort,
  RaisTableSortDirection,
} from './rais-table.types';

/**
 * Table — RAIS Tables component
 *
 * The top-level data table surface. It works in two modes.
 *
 * DATA MODE — give it `columns` and `rows`:
 *
 *   <rais-table
 *     [columns]="columns"
 *     [rows]="reports"
 *     rowKey="id"
 *     [paginated]="true"
 *     [(columnWidths)]="savedWidths"
 *     (sortChange)="onSort($event)"
 *   >
 *     <ng-template raisTableCell="status" let-row let-value="value">
 *       <rais-colorful-label-chip [label]="value"></rais-colorful-label-chip>
 *     </ng-template>
 *   </rais-table>
 *
 *   - Sorting: click a header (ascending → descending → off). `sortMode="manual"`
 *     only reports the change, for server-side sorting.
 *   - Resizing: drag a column edge, double-click it to fit the column to its
 *     header and content, or focus the edge and use the arrow keys / Enter.
 *   - Saved widths: bind `[(columnWidths)]` and store the value, or set
 *     `persistWidthsKey` to keep widths in the browser's localStorage.
 *   - Sticky columns: `sticky: 'start' | 'end'` on a column definition.
 *   - Scrolling: the table scrolls sideways when its columns are wider than
 *     the page, and a horizontal scrollbar stays pinned to the bottom of the
 *     window while the user scrolls through the rows. `minWidth` keeps the
 *     table from shrinking below a width.
 *   - Cells: plain text by default; a `cellTemplate` on the column or a
 *     `<ng-template raisTableCell="key">` child renders anything else,
 *     read-only or editable.
 *   - States: `loading` shows skeleton rows; no rows shows the empty message
 *     (`emptyTitle`, `emptyMessage` or a `<ng-template raisTableEmpty>`).
 *   - Pagination: `paginated` adds the DatatableFooter. The table pages the
 *     rows itself, or only reports the page with `paginationMode="manual"`.
 *   - Selection: a column with `variant: 'checkbox'` selects rows
 *     (`selectedKeys`, `selectedKeysChange`, `rowKey`).
 *
 * PLACEHOLDER MODE — no `columns`; the table draws placeholder rows for
 * wireframes and loading screens, exactly as before:
 *
 *   default            — N standard columns
 *   loading            — N skeleton-loader columns
 *   pagination-footer  — N standard columns + a footer row
 *
 *   <rais-table variant="default" [columnCount]="10" [rowCount]="20"></rais-table>
 *   <rais-table variant="loading" [columnCount]="5" [rowCount]="8"></rais-table>
 *   <rais-table variant="pagination-footer" [currentPage]="2" [totalPages]="10"></rais-table>
 */
export type TableVariant = 'default' | 'loading' | 'pagination-footer';

/**
 * A row object. The table accepts any row type; type the column definitions
 * (`RaisTableColumnDef<Report>[]`) to get typed `value` and `sortValue` functions.
 */
type T = any;

/** A column definition with its layout worked out. */
interface ResolvedColumn<T> {
  def: RaisTableColumnDef<T>;
  key: string;
  isCheckbox: boolean;
  width: number;
  minWidth: number;
  maxWidth: number;
  sortable: boolean;
  resizable: boolean;
  sticky: 'start' | 'end' | null;
  /** Distance from the sticky edge, in px. */
  stickyOffset: number;
  /** The sticky column next to the scrolling columns (draws the shadow). */
  stickyEdge: boolean;
  sortDirection: RaisTableSortDirection | null;
  ariaSort: 'ascending' | 'descending' | 'none' | null;
  cellTemplate: TemplateRef<RaisTableCellContext<T>> | null;
  headerTemplate: TemplateRef<RaisTableHeaderContext<T>> | null;
  headerContext: RaisTableHeaderContext<T>;
}

interface ViewCell<T> {
  text: string;
  context: RaisTableCellContext<T>;
}

interface ViewRow<T> {
  row: T;
  /** Index in the `rows` input. */
  index: number;
  key: unknown;
  cells: ViewCell<T>[];
}

const DEFAULT_WIDTH = 134;
const CHECKBOX_WIDTH = 50;
const DEFAULT_MIN_WIDTH = 64;
const CHECKBOX_MIN_WIDTH = 40;
const DEFAULT_MAX_WIDTH = 1200;
const KEY_STEP = 10;
const KEY_STEP_LARGE = 50;
const STORAGE_PREFIX = 'rais-table:widths:';

let nextTableId = 0;

@Component({
  selector: 'rais-table',
  standalone: true,
  imports: [
    CommonModule,
    RaisTableColumnComponent,
    RaisTableHeaderComponent,
    RaisTableCellComponent,
    RaisDatatableFooterComponent,
    RaisTooltipComponent,
  ],
  templateUrl: './rais-table.component.html',
  styleUrls: ['./rais-table.component.scss'],
})
export class RaisTableComponent implements OnChanges, AfterContentInit, OnDestroy {
  // ─── Shared inputs ──────────────────────────────────────────────
  @Input() variant: TableVariant = 'default';
  /** Current page index (1-based). */
  @Input() currentPage: number = 1;
  /** Total page count. Used in placeholder mode and with `paginationMode="manual"`. */
  @Input() totalPages: number = 10;
  /** Page size (rows-per-page) shown in the footer dropdown. */
  @Input() pageSize: number = 10;

  // ─── Placeholder mode ───────────────────────────────────────────
  @Input() columnCount: number = 10;
  @Input() rowCount: number = 20;
  /** Optional explicit column header labels. */
  @Input() columnNames: string[] = [];

  // ─── Data mode ──────────────────────────────────────────────────
  /** Column definitions. Giving any switches the table to data mode. */
  @Input() columns: RaisTableColumnDef[] = [];
  /** The row objects to show. */
  @Input() rows: any[] | null = null;
  /**
   * Name of the property that identifies a row, such as `id`. Used for
   * selection and to keep rows stable while sorting. Defaults to the row's index.
   */
  @Input() rowKey: string | null = null;
  /** Accessible name of the table. */
  @Input() ariaLabel: string = 'Data table';

  /** Show skeleton rows instead of data (also `variant="loading"`). */
  @Input() loading: boolean = false;
  /** How many skeleton rows the loading state draws. */
  @Input() skeletonRowCount: number = 5;
  /** Heading of the empty state. */
  @Input() emptyTitle: string = 'No Results';
  /** Optional line under the empty-state heading. */
  @Input() emptyMessage: string = '';
  /** Text shown in a cell whose value is empty. */
  @Input() emptyCellText: string = '';

  /** The table never gets narrower than this many px; it scrolls sideways instead. */
  @Input() minWidth: number | null = null;
  /**
   * Limits the table's height, in px. The rows then scroll inside the table
   * under a fixed header, with the table's own scrollbars.
   */
  @Input() maxHeight: number | null = null;
  /**
   * Keep a horizontal scrollbar pinned to the bottom of the window while the
   * user scrolls through the rows. Only applies when `maxHeight` is not set.
   */
  @Input() pinnedScrollbar: boolean = true;
  /** Tint the row under the pointer. */
  @Input() rowHover: boolean = true;

  /** Current sort, or null. Two-way: `[(sort)]`. */
  @Input() sort: RaisTableSort | null = null;
  /** `client` sorts the rows here; `manual` only emits `sortChange`. */
  @Input() sortMode: 'client' | 'manual' = 'client';
  @Output() sortChange = new EventEmitter<RaisTableSort | null>();

  /** Show the pagination footer (also `variant="pagination-footer"`). */
  @Input() paginated: boolean = false;
  /** `client` pages the rows here; `manual` only emits `pageChange`. */
  @Input() paginationMode: 'client' | 'manual' = 'client';
  /** Rows-per-page choices in the footer dropdown. */
  @Input() pageSizeOptions: number[] = [10, 25, 50, 100];
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  /** Columns can be resized by dragging their edge. */
  @Input() resizable: boolean = true;
  /**
   * Column widths in px by column key. Bind `[(columnWidths)]`, save the value
   * wherever the page keeps its settings, and pass it back to restore.
   */
  @Input() columnWidths: Record<string, number> | null = null;
  @Output() columnWidthsChange = new EventEmitter<Record<string, number>>();
  /** Emits once when the user finishes resizing or fitting one column. */
  @Output() columnResize = new EventEmitter<{ key: string; width: number; widths: Record<string, number> }>();
  /**
   * When set, the table saves widths in localStorage under this key and
   * restores them itself. Use a key that is unique per table.
   */
  @Input() persistWidthsKey: string | null = null;

  /** Keys of the selected rows (needs a `variant: 'checkbox'` column). */
  @Input() selectedKeys: unknown[] = [];
  @Output() selectedKeysChange = new EventEmitter<unknown[]>();

  @ContentChildren(RaisTableCellDefDirective) cellDefs?: QueryList<RaisTableCellDefDirective>;
  @ContentChild(RaisTableEmptyDefDirective) emptyDef?: RaisTableEmptyDefDirective;

  // ─── Template state: placeholder mode ───────────────────────────
  /** Resolved column header labels used by the placeholder template. */
  placeholderColumns: string[] = [];
  /** Resolved row range used by the placeholder template (loading variant). */
  placeholderRows: number[] = [];

  // ─── Template state: data mode ──────────────────────────────────
  cols: ResolvedColumn<T>[] = [];
  viewRows: ViewRow<T>[] = [];
  skeletonRows: number[] = [];
  gridTemplate = '';
  page = 1;
  size = 10;
  resolvedTotalPages = 1;
  allSelected = false;
  someSelected = false;
  /** The scrolling area is narrower than the columns. */
  hasOverflow = false;
  /** Width of the pinned scrollbar's inner spacer, in px. */
  spacerWidth = 0;
  /** Key of the column being dragged. */
  resizingKey: string | null = null;
  /** Where the resize hint tooltip is shown (viewport px), or null. */
  tip: { x: number; y: number } | null = null;
  readonly resizeHint = 'Drag to resize. Double-click to fit.';
  readonly hintId = `rais-table-resize-hint-${++nextTableId}`;

  private readonly zone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  private activeSort: RaisTableSort | null = null;
  /** Widths set explicitly: restored, passed in, or dragged by the user. */
  private sized: RaisTableColumnWidths = {};
  private selected = new Set<unknown>();
  private drag: { key: string; startX: number; startWidth: number; direction: 1 | -1 } | null = null;
  private restoredKey: string | null = null;
  private destroyed = false;

  private scrollerEl: HTMLElement | null = null;
  private hscrollEl: HTMLElement | null = null;
  private gridEl: HTMLElement | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private syncing = false;

  private readonly onScrollerScroll = (): void => {
    if (this.tip) {
      this.zone.run(() => {
        this.hideTip();
        this.cdr.detectChanges();
      });
    }
    this.syncScroll(this.scrollerEl, this.hscrollEl);
  };
  private readonly onProxyScroll = (): void => this.syncScroll(this.hscrollEl, this.scrollerEl);

  @ViewChild('scroller') set scrollerRef(ref: ElementRef<HTMLElement> | undefined) {
    const el = ref?.nativeElement ?? null;
    if (el === this.scrollerEl) return;
    this.scrollerEl?.removeEventListener('scroll', this.onScrollerScroll);
    this.scrollerEl = el;
    if (el) this.zone.runOutsideAngular(() => el.addEventListener('scroll', this.onScrollerScroll, { passive: true }));
    this.observeSize();
  }

  @ViewChild('hscroll') set hscrollRef(ref: ElementRef<HTMLElement> | undefined) {
    const el = ref?.nativeElement ?? null;
    if (el === this.hscrollEl) return;
    this.hscrollEl?.removeEventListener('scroll', this.onProxyScroll);
    this.hscrollEl = el;
    if (el) this.zone.runOutsideAngular(() => el.addEventListener('scroll', this.onProxyScroll, { passive: true }));
    this.observeSize();
  }

  @ViewChild('grid') set gridRef(ref: ElementRef<HTMLElement> | undefined) {
    const el = ref?.nativeElement ?? null;
    if (el === this.gridEl) return;
    this.gridEl = el;
    this.observeSize();
  }

  // ─── Derived flags ──────────────────────────────────────────────
  get dataMode(): boolean {
    return !!this.columns && this.columns.length > 0;
  }

  get isLoading(): boolean {
    return this.loading || this.variant === 'loading';
  }

  get showFooter(): boolean {
    return this.paginated || this.variant === 'pagination-footer';
  }

  get isEmpty(): boolean {
    return !this.isLoading && this.viewRows.length === 0;
  }

  /** The pinned scrollbar replaces the scrolling area's own horizontal bar. */
  get useProxy(): boolean {
    return this.pinnedScrollbar && this.maxHeight == null;
  }

  get maxHeightCss(): string | null {
    return this.maxHeight == null ? null : `${this.maxHeight}px`;
  }

  get minWidthCss(): string {
    return this.minWidth != null ? `max(100%, ${this.minWidth}px)` : '100%';
  }

  // ─── Lifecycle ──────────────────────────────────────────────────
  ngOnChanges(changes: SimpleChanges): void {
    this.computePlaceholder();
    if (!this.dataMode) return;

    if (changes['currentPage']) this.page = Math.max(1, Math.round(this.currentPage) || 1);
    if (changes['pageSize']) this.size = Math.max(1, Math.round(this.pageSize) || 1);
    if (changes['sort']) this.activeSort = this.sort ? { ...this.sort } : null;
    if (changes['selectedKeys']) this.selected = new Set(this.selectedKeys ?? []);
    if (changes['persistWidthsKey'] || this.restoredKey !== this.persistWidthsKey) this.restoreWidths();
    if (changes['columnWidths'] && this.columnWidths) this.sized = { ...this.sized, ...this.cleanWidths(this.columnWidths) };

    this.skeletonRows = Array.from({ length: Math.max(0, this.skeletonRowCount) }, (_, i) => i);
    this.rebuildColumns();
    this.rebuildRows();
  }

  ngAfterContentInit(): void {
    if (this.dataMode) {
      this.rebuildColumns();
      this.rebuildRows();
    }
    this.cellDefs?.changes.subscribe(() => {
      if (!this.dataMode || this.destroyed) return;
      this.rebuildColumns();
      this.rebuildRows();
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    this.scrollerEl?.removeEventListener('scroll', this.onScrollerScroll);
    this.hscrollEl?.removeEventListener('scroll', this.onProxyScroll);
  }

  // ─── Template helpers ───────────────────────────────────────────
  trackCol = (_: number, col: ResolvedColumn<T>): string => col.key;
  trackRow = (_: number, row: ViewRow<T>): unknown => row.key;
  trackIndex = (index: number): number => index;

  isSelected(row: ViewRow<T>): boolean {
    return this.selected.has(row.key);
  }

  // ─── Sorting ────────────────────────────────────────────────────
  /** Header click: ascending → descending → not sorted. */
  toggleSort(col: ResolvedColumn<T>): void {
    if (!col.sortable) return;
    let next: RaisTableSort | null;
    if (this.activeSort?.key !== col.key) next = { key: col.key, direction: 'asc' };
    else if (this.activeSort.direction === 'asc') next = { key: col.key, direction: 'desc' };
    else next = null;

    this.activeSort = next;
    this.applySortToColumns();
    if (this.sortMode === 'client') this.rebuildRows();
    this.sortChange.emit(next ? { ...next } : null);
  }

  // ─── Pagination ─────────────────────────────────────────────────
  onPage(page: number): void {
    if (page === this.page) return;
    this.page = page;
    if (this.paginationMode === 'client') this.rebuildRows();
    this.pageChange.emit(page);
  }

  onPageSize(size: number): void {
    this.size = Math.max(1, size);
    const pageChanged = this.page !== 1;
    this.page = 1;
    if (this.paginationMode === 'client') this.rebuildRows();
    this.pageSizeChange.emit(this.size);
    if (pageChanged) this.pageChange.emit(1);
  }

  // ─── Selection ──────────────────────────────────────────────────
  toggleRow(row: ViewRow<T>): void {
    if (this.selected.has(row.key)) this.selected.delete(row.key);
    else this.selected.add(row.key);
    this.afterSelectionChange();
  }

  /** Select every row in view, or clear them when they are all selected. */
  toggleAll(): void {
    const clear = this.allSelected;
    for (const row of this.viewRows) {
      if (clear) this.selected.delete(row.key);
      else this.selected.add(row.key);
    }
    this.afterSelectionChange();
  }

  private afterSelectionChange(): void {
    this.updateSelectionSummary();
    this.selectedKeysChange.emit(Array.from(this.selected));
  }

  private updateSelectionSummary(): void {
    const count = this.viewRows.reduce((n, row) => n + (this.selected.has(row.key) ? 1 : 0), 0);
    this.allSelected = this.viewRows.length > 0 && count === this.viewRows.length;
    this.someSelected = count > 0 && !this.allSelected;
  }

  // ─── Column resizing ────────────────────────────────────────────
  onResizeStart(event: PointerEvent, col: ResolvedColumn<T>): void {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget as HTMLElement;
    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      /* the pointer is already gone; the drag simply will not start */
    }
    this.drag = {
      key: col.key,
      startX: event.clientX,
      // A growing column can be wider than its set width: start from what is on screen.
      startWidth: this.renderedWidth(col),
      direction: col.sticky === 'end' ? -1 : 1,
    };
    this.resizingKey = col.key;
    this.hideTip();
  }

  onResizeMove(event: PointerEvent, col: ResolvedColumn<T>): void {
    if (!this.drag || this.drag.key !== col.key) return;
    const delta = (event.clientX - this.drag.startX) * this.drag.direction;
    this.setWidth(col, this.drag.startWidth + delta);
  }

  onResizeEnd(event: PointerEvent, col: ResolvedColumn<T>): void {
    if (!this.drag || this.drag.key !== col.key) return;
    const changed = Math.round(this.drag.startWidth) !== col.width;
    this.drag = null;
    this.resizingKey = null;
    try {
      (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
    if (changed) this.commitWidths(col);
  }

  /** Arrow keys resize, Enter or Space fits, Home goes to the minimum width. */
  onResizeKey(event: KeyboardEvent, col: ResolvedColumn<T>): void {
    const step = event.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
    const direction = col.sticky === 'end' ? -1 : 1;
    let width: number | null = null;
    if (event.key === 'ArrowRight') width = this.renderedWidth(col) + step * direction;
    else if (event.key === 'ArrowLeft') width = this.renderedWidth(col) - step * direction;
    else if (event.key === 'Home') width = col.minWidth;
    else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.fitColumn(col);
      return;
    } else return;

    event.preventDefault();
    const before = col.width;
    this.setWidth(col, width);
    if (col.width !== before) this.commitWidths(col);
  }

  /** Size the column to the widest of its header and the cells on screen. */
  fitColumn(col: ResolvedColumn<T>): void {
    const grid = this.gridEl;
    if (!grid) return;
    const previous = grid.style.gridTemplateColumns;
    grid.style.gridTemplateColumns = this.cols
      .map((c) => (c === col ? 'max-content' : `${this.renderedWidth(c)}px`))
      .join(' ');
    let widest = 0;
    grid.querySelectorAll<HTMLElement>('[data-rais-col]').forEach((cell) => {
      if (cell.getAttribute('data-rais-col') === col.key) widest = Math.max(widest, cell.getBoundingClientRect().width);
    });
    grid.style.gridTemplateColumns = previous;
    if (widest <= 0) return;

    this.hideTip();
    this.setWidth(col, Math.ceil(widest) + 1);
    this.commitWidths(col);
  }

  showTip(event: Event): void {
    if (this.resizingKey) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.tip = { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.bottom + 4) };
  }

  hideTip(): void {
    this.tip = null;
  }

  private setWidth(col: ResolvedColumn<T>, width: number): void {
    const clamped = Math.round(Math.min(col.maxWidth, Math.max(col.minWidth, width)));
    this.sized = { ...this.sized, [col.key]: clamped };
    this.layoutColumns();
  }

  /** The resize is finished: tell the page and save if asked to. */
  private commitWidths(col: ResolvedColumn<T>): void {
    const widths = { ...this.sized };
    this.storeWidths(widths);
    this.columnWidthsChange.emit(widths);
    this.columnResize.emit({ key: col.key, width: col.width, widths });
  }

  private renderedWidth(col: ResolvedColumn<T>): number {
    const cell = this.gridEl?.querySelector<HTMLElement>(`.rais-table__hcell[data-rais-col="${cssEscape(col.key)}"]`);
    const width = cell?.getBoundingClientRect().width ?? 0;
    return width > 0 ? Math.round(width) : col.width;
  }

  // ─── Saved widths ───────────────────────────────────────────────
  private restoreWidths(): void {
    this.restoredKey = this.persistWidthsKey;
    if (!this.persistWidthsKey) return;
    try {
      const raw = globalThis.localStorage?.getItem(STORAGE_PREFIX + this.persistWidthsKey);
      if (raw) this.sized = { ...this.sized, ...this.cleanWidths(JSON.parse(raw)) };
    } catch {
      /* storage is unavailable or the saved value is unreadable: use the defaults */
    }
  }

  private storeWidths(widths: RaisTableColumnWidths): void {
    if (!this.persistWidthsKey) return;
    try {
      globalThis.localStorage?.setItem(STORAGE_PREFIX + this.persistWidthsKey, JSON.stringify(widths));
    } catch {
      /* storage is unavailable or full: the widths still apply for this visit */
    }
  }

  private cleanWidths(value: unknown): RaisTableColumnWidths {
    const clean: RaisTableColumnWidths = {};
    if (!value || typeof value !== 'object') return clean;
    for (const [key, width] of Object.entries(value as Record<string, unknown>)) {
      if (typeof width === 'number' && Number.isFinite(width) && width > 0) clean[key] = Math.round(width);
    }
    return clean;
  }

  // ─── Building the view ──────────────────────────────────────────
  private computePlaceholder(): void {
    const count =
      this.columnNames && this.columnNames.length > 0
        ? this.columnNames.length
        : Math.max(0, this.columnCount);

    this.placeholderColumns = Array.from({ length: count }, (_, i) =>
      this.columnNames && this.columnNames[i] !== undefined
        ? this.columnNames[i]
        : 'Column Name',
    );

    this.placeholderRows = Array.from({ length: Math.max(0, this.rowCount) }, (_, i) => i);
  }

  private rebuildColumns(): void {
    const templates = new Map<string, TemplateRef<RaisTableCellContext<T>>>();
    this.cellDefs?.forEach((def) => templates.set(def.columnKey, def.template as TemplateRef<RaisTableCellContext<T>>));

    const resolved = (this.columns ?? []).map((def): ResolvedColumn<T> => {
      const isCheckbox = def.variant === 'checkbox';
      return {
        def,
        key: def.key,
        isCheckbox,
        width: 0,
        minWidth: def.minWidth ?? (isCheckbox ? CHECKBOX_MIN_WIDTH : DEFAULT_MIN_WIDTH),
        maxWidth: def.maxWidth ?? DEFAULT_MAX_WIDTH,
        sortable: !isCheckbox && def.sortable !== false,
        resizable: this.resizable && !isCheckbox && def.resizable !== false,
        sticky: def.sticky ?? null,
        stickyOffset: 0,
        stickyEdge: false,
        sortDirection: null,
        ariaSort: null,
        cellTemplate: def.cellTemplate ?? templates.get(def.key) ?? null,
        headerTemplate: def.headerTemplate ?? null,
        headerContext: { $implicit: def, column: def },
      };
    });

    // Sticky columns sit at the edges, whatever order they were declared in.
    this.cols = [
      ...resolved.filter((c) => c.sticky === 'start'),
      ...resolved.filter((c) => !c.sticky),
      ...resolved.filter((c) => c.sticky === 'end'),
    ];
    this.applySortToColumns();
    this.layoutColumns();
  }

  private applySortToColumns(): void {
    for (const col of this.cols) {
      const direction = this.activeSort?.key === col.key ? this.activeSort.direction : null;
      col.sortDirection = direction;
      col.ariaSort = !col.sortable ? null : direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none';
    }
  }

  /** Widths, sticky offsets and the grid template. Runs on every resize step. */
  private layoutColumns(): void {
    const cols = this.cols;
    for (const col of cols) {
      const wanted = this.sized[col.key] ?? col.def.width ?? (col.isCheckbox ? CHECKBOX_WIDTH : DEFAULT_WIDTH);
      col.width = Math.round(Math.min(col.maxWidth, Math.max(col.minWidth, wanted)));
      col.stickyOffset = 0;
      col.stickyEdge = false;
    }

    let offset = 0;
    const starts = cols.filter((c) => c.sticky === 'start');
    starts.forEach((col, i) => {
      col.stickyOffset = offset;
      offset += col.width;
      col.stickyEdge = i === starts.length - 1;
    });
    offset = 0;
    const ends = cols.filter((c) => c.sticky === 'end');
    for (let i = ends.length - 1; i >= 0; i--) {
      ends[i].stickyOffset = offset;
      offset += ends[i].width;
      ends[i].stickyEdge = i === 0;
    }

    // Spare width goes to the `grow` columns. Without any, the last ordinary
    // column takes it, until the user gives that column a width of their own.
    const canGrow = (c: ResolvedColumn<T>): boolean => !c.sticky && !c.isCheckbox;
    let growing = cols.filter((c) => canGrow(c) && c.def.grow && !(c.key in this.sized));
    if (growing.length === 0 && !cols.some((c) => c.def.grow)) {
      const last = [...cols].reverse().find(canGrow);
      if (last && !(last.key in this.sized)) growing = [last];
    }
    this.gridTemplate = cols
      .map((c) => (growing.includes(c) ? `minmax(${c.width}px, 1fr)` : `${c.width}px`))
      .join(' ');
  }

  private rebuildRows(): void {
    const source = this.rows ?? [];
    let entries = source.map((row, index) => ({ row, index, key: this.keyOf(row, index) }));

    const sortCol = this.activeSort ? this.cols.find((c) => c.key === this.activeSort!.key) : undefined;
    if (this.sortMode === 'client' && this.activeSort && sortCol) {
      const sign = this.activeSort.direction === 'desc' ? -1 : 1;
      const valueFor = (entry: { row: T; index: number }): unknown =>
        sortCol.def.sortValue ? sortCol.def.sortValue(entry.row) : this.valueOf(entry.row, sortCol.def, entry.index);
      entries = entries
        .map((entry) => ({ entry, value: valueFor(entry) }))
        .sort((a, b) => compareValues(a.value, b.value) * sign || a.entry.index - b.entry.index)
        .map((item) => item.entry);
    }

    if (this.showFooter && this.paginationMode === 'client') {
      this.resolvedTotalPages = Math.max(1, Math.ceil(entries.length / this.size));
      this.page = Math.min(Math.max(1, this.page), this.resolvedTotalPages);
      entries = entries.slice((this.page - 1) * this.size, this.page * this.size);
    } else {
      this.resolvedTotalPages = Math.max(1, this.totalPages);
    }

    this.viewRows = entries.map(({ row, index, key }) => ({
      row,
      index,
      key,
      cells: this.cols.map((col): ViewCell<T> => {
        const value = col.isCheckbox ? null : this.valueOf(row, col.def, index);
        return {
          text: value == null || value === '' ? this.emptyCellText : String(value),
          context: { $implicit: row, row, value, column: col.def, rowIndex: index },
        };
      }),
    }));
    this.updateSelectionSummary();
  }

  private keyOf(row: T, index: number): unknown {
    if (this.rowKey && row != null) return (row as Record<string, unknown>)[this.rowKey];
    return index;
  }

  private valueOf(row: T, def: RaisTableColumnDef<T>, index: number): unknown {
    if (def.value) return def.value(row, index);
    return row == null ? undefined : (row as Record<string, unknown>)[def.field ?? def.key];
  }

  // ─── Scrolling ──────────────────────────────────────────────────
  private syncScroll(from: HTMLElement | null, to: HTMLElement | null): void {
    if (!from || !to || this.syncing) return;
    if (Math.abs(to.scrollLeft - from.scrollLeft) < 1) return;
    this.syncing = true;
    to.scrollLeft = from.scrollLeft;
    this.syncing = false;
  }

  private observeSize(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    if (!this.scrollerEl || typeof ResizeObserver === 'undefined') return;
    this.zone.runOutsideAngular(() => {
      this.resizeObserver = new ResizeObserver(() => this.measure());
      this.resizeObserver.observe(this.scrollerEl!);
      if (this.gridEl) this.resizeObserver.observe(this.gridEl);
    });
  }

  /** Works out whether the table overflows sideways and sizes the pinned scrollbar. */
  private measure(): void {
    const scroller = this.scrollerEl;
    if (!scroller || this.destroyed) return;
    const hasOverflow = scroller.scrollWidth - scroller.clientWidth > 1;
    const proxyExtra = this.hscrollEl ? Math.max(0, this.hscrollEl.clientWidth - scroller.clientWidth) : 0;
    const spacerWidth = scroller.scrollWidth + proxyExtra;
    if (hasOverflow === this.hasOverflow && spacerWidth === this.spacerWidth) return;
    this.zone.run(() => {
      this.hasOverflow = hasOverflow;
      this.spacerWidth = spacerWidth;
      this.cdr.detectChanges();
      if (this.hscrollEl) this.hscrollEl.scrollLeft = scroller.scrollLeft;
    });
  }
}

/** Orders two cell values: empty values last, numbers and dates by value, text naturally. */
function compareValues(a: unknown, b: unknown): number {
  const aEmpty = a == null || a === '';
  const bEmpty = b == null || b === '';
  if (aEmpty || bEmpty) return aEmpty === bEmpty ? 0 : aEmpty ? 1 : -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

/** Escapes a column key for use inside an attribute selector. */
function cssEscape(value: string): string {
  return typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
    ? CSS.escape(value)
    : value.replace(/["\\]/g, '\\$&');
}
