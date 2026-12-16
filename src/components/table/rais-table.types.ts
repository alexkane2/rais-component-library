import { TemplateRef } from '@angular/core';

/**
 * Public types for `rais-table` in data mode (`columns` + `rows`).
 */

export type RaisTableSortDirection = 'asc' | 'desc';

/** Which column the table is sorted by, and in which direction. */
export interface RaisTableSort {
  key: string;
  direction: RaisTableSortDirection;
}

/** Column widths in px, by column `key`. Save it and hand it back to restore. */
export type RaisTableColumnWidths = Record<string, number>;

/** Context a cell template receives: `let-row`, `let-value="value"`, … */
export interface RaisTableCellContext<T = any> {
  /** The row object (`let-row`). */
  $implicit: T;
  row: T;
  /** The column's value for this row (`field` or `value()`). */
  value: unknown;
  column: RaisTableColumnDef<T>;
  /** Index of the row in the `rows` input, before sorting and paging. */
  rowIndex: number;
}

/** Context a header template receives. */
export interface RaisTableHeaderContext<T = any> {
  $implicit: RaisTableColumnDef<T>;
  column: RaisTableColumnDef<T>;
}

export interface RaisTableColumnDef<T = any> {
  /** Unique id. Used for sorting, saved widths and `raisTableCell="key"` templates. */
  key: string;
  /** Header label. Also names the column for screen readers. */
  header: string;
  /** Property of the row to show. Defaults to `key`. */
  field?: string;
  /** Computes the cell value, instead of reading `field`. */
  value?: (row: T, rowIndex: number) => unknown;
  /** Value to sort by, when it differs from what the cell shows. */
  sortValue?: (row: T) => unknown;
  /** `checkbox` makes this the row-selection column. */
  variant?: 'default' | 'checkbox';
  /** Starting width in px (134 by default, 50 for a checkbox column). */
  width?: number;
  /** Narrowest the user can drag it, in px (64 by default). */
  minWidth?: number;
  /** Widest the user can drag it, in px (1200 by default). */
  maxWidth?: number;
  /** Take up the spare width when the table is wider than its columns. */
  grow?: boolean;
  /** Clicking the header sorts by this column (on by default). */
  sortable?: boolean;
  /** The column edge can be dragged (on by default; off for checkbox columns). */
  resizable?: boolean;
  /** Pin the column to the start or end edge while scrolling sideways. */
  sticky?: 'start' | 'end';
  /** Horizontal alignment of the header label and cell content. */
  align?: 'start' | 'center' | 'end';
  /** Let cell content spill outside the cell (for menus and popovers). Clipped by default. */
  overflowVisible?: boolean;
  /** Renders the cell. A `<ng-template raisTableCell="key">` child does the same. */
  cellTemplate?: TemplateRef<RaisTableCellContext<T>>;
  /** Renders the header instead of the standard label and sort button. */
  headerTemplate?: TemplateRef<RaisTableHeaderContext<T>>;
}

/** Emitted when the user finishes resizing or fitting a column. */
export interface RaisTableColumnResizeEvent {
  key: string;
  width: number;
  /** All explicit widths after the change (same value as `columnWidthsChange`). */
  widths: RaisTableColumnWidths;
}
