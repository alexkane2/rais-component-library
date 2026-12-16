import { Component, EventEmitter, HostBinding, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Table Header — RAIS Tables component
 *
 * The column-header cell of a RAIS data table. Renders one of three modes:
 *
 *   default          — column-name text + optional sort icon (white on slate)
 *   skeleton-loader  — gray gradient bar
 *   checkbox         — centered 14×14 checkbox (master/select-all)
 *
 * Usage:
 *   <rais-table-header variant="default" columnName="Date"></rais-table-header>
 *   <rais-table-header variant="skeleton-loader"></rais-table-header>
 *   <rais-table-header variant="checkbox"></rais-table-header>
 *
 * Interactive sorting (the header becomes a button and reports clicks):
 *   <rais-table-header columnName="Date" [interactive]="true"
 *     [sortDirection]="dir" (sort)="toggleSort()"></rais-table-header>
 */
export type TableHeaderVariant = 'default' | 'skeleton-loader' | 'checkbox';
export type TableHeaderSortDirection = 'asc' | 'desc' | null;
export type TableHeaderAlign = 'start' | 'center' | 'end';

@Component({
  selector: 'rais-table-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './rais-table-header.component.html',
  styleUrls: ['./rais-table-header.component.scss'],
})
export class RaisTableHeaderComponent {
  /** Header content variant. */
  @Input() variant: TableHeaderVariant = 'default';
  /** Label displayed in the `default` variant. */
  @Input() columnName: string = 'Column Name';
  /** Whether the `default` variant shows a sort icon. */
  @Input() sortable: boolean = true;
  /** Checked state for the `checkbox` variant. */
  @Input() checked: boolean = false;
  /** Some, but not all, rows are selected (`checkbox` variant). */
  @Input() indeterminate: boolean = false;
  /** Current sort direction of this column, or null when it is not sorted. */
  @Input() sortDirection: TableHeaderSortDirection = null;
  /**
   * Make the header respond to the user: a sortable header becomes a button
   * that emits `sort`, and the checkbox becomes focusable and emits
   * `checkedChange`. Off by default, so the header stays presentational.
   */
  @Input() interactive: boolean = false;
  /** Fill the parent's width instead of the fixed 134px (used by rais-table). */
  @Input() fluid: boolean = false;
  /** Horizontal alignment of the label. */
  @Input() align: TableHeaderAlign = 'start';
  /** Accessible name for the `checkbox` variant. */
  @Input() ariaLabel: string = '';

  /** Emits when an interactive, sortable header is activated. */
  @Output() sort = new EventEmitter<void>();
  /** Emits the new checked state when an interactive checkbox is toggled. */
  @Output() checkedChange = new EventEmitter<boolean>();

  @HostBinding('class.rais-table-header-host--fluid')
  get hostFluid(): boolean {
    return this.fluid;
  }

  /** The sortable header is rendered as a button. */
  get sortButton(): boolean {
    return this.interactive && this.sortable;
  }

  /** What activating the sort button will do, for screen readers. */
  get sortHint(): string {
    if (this.sortDirection === 'asc') return 'sorted ascending, activate to sort descending';
    if (this.sortDirection === 'desc') return 'sorted descending, activate to clear sorting';
    return 'activate to sort ascending';
  }

  toggleChecked(event?: Event): void {
    if (!this.interactive) return;
    event?.preventDefault();
    this.checkedChange.emit(!(this.checked && !this.indeterminate));
  }
}
