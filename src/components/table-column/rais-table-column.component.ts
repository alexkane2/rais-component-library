import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, TemplateRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RaisTableHeaderComponent, TableHeaderSortDirection, TableHeaderVariant } from '../table-header/rais-table-header.component';
import { RaisTableCellComponent, TableCellVariant } from '../table-cell/rais-table-cell.component';

/**
 * Table Column — RAIS Tables component
 *
 * A vertical stack of a single header on top of N table cells, used as the
 * building block for the full Table component. Renders one of three modes:
 *
 *   default               — text header (sortable) + default text cells
 *   checkboxes            — checkbox header + checkbox cells
 *   input-field-selectors — text header + inline-dropdown cells
 *
 * Usage:
 *   <rais-table-column variant="default" columnName="Date" [cellCount]="20"></rais-table-column>
 *   <rais-table-column variant="checkboxes" [cellCount]="10"></rais-table-column>
 *   <rais-table-column variant="default" columnName="Name" [cellValues]="names"></rais-table-column>
 *
 * Interactive use (sorting, row selection, custom cell content):
 *   <rais-table-column columnName="Name" [cellValues]="names" [interactive]="true"
 *     [sortDirection]="dir" (sort)="toggleSort()" [cellTemplate]="nameCell"></rais-table-column>
 *   <rais-table-column variant="checkboxes" [cellCount]="rows.length" [interactive]="true"
 *     [checkedRows]="checked" [allChecked]="all" (toggleRow)="toggle($event)" (toggleAll)="toggleAll()">
 *   </rais-table-column>
 *
 * For a full data table (resizable and sticky columns, pinned scrollbar,
 * pagination, loading and empty states) use `rais-table` with `columns` + `rows`.
 */
/** Context handed to a `cellTemplate`: the cell's value and its row index. */
export interface TableColumnCellContext {
  $implicit: string;
  value: string;
  rowIndex: number;
}

export type TableColumnVariant = 'default' | 'checkboxes' | 'input-field-selectors';

@Component({
  selector: 'rais-table-column',
  standalone: true,
  imports: [CommonModule, RaisTableHeaderComponent, RaisTableCellComponent],
  templateUrl: './rais-table-column.component.html',
  styleUrls: ['./rais-table-column.component.scss'],
})
export class RaisTableColumnComponent implements OnChanges {
  /** Column variant — drives the header + cell variants. */
  @Input() variant: TableColumnVariant = 'default';
  /** Label for the header (default + input-field-selectors variants). */
  @Input() columnName: string = 'Column Name';
  /** How many cells to render when `cellValues` is not provided. */
  @Input() cellCount: number = 20;
  /** Optional explicit cell values — when provided, drives count too. */
  @Input() cellValues: string[] = [];
  /** Column width (CSS value). */
  @Input() width: string = 'auto';
  /** Whether the header shows the sort icon. */
  @Input() sortable: boolean = true;
  /** Current sort direction of this column, or null when it is not sorted. */
  @Input() sortDirection: TableHeaderSortDirection = null;
  /** Make the header sort button and the checkboxes respond to the user. */
  @Input() interactive: boolean = false;
  /** Row indexes that are checked (`checkboxes` variant). */
  @Input() checkedRows: number[] = [];
  /** Checked state of the header's select-all checkbox (`checkboxes` variant). */
  @Input() allChecked: boolean = false;
  /** Optional template that renders each cell instead of plain text. */
  @Input() cellTemplate: TemplateRef<TableColumnCellContext> | null = null;

  /** Emits when the interactive header is activated to sort. */
  @Output() sort = new EventEmitter<void>();
  /** Emits the row index whose checkbox was toggled. */
  @Output() toggleRow = new EventEmitter<number>();
  /** Emits when the header's select-all checkbox is toggled. */
  @Output() toggleAll = new EventEmitter<boolean>();

  /** Resolved list of cell text values used by the template. */
  cells: string[] = [];

  ngOnChanges(_: SimpleChanges): void {
    this.cells =
      this.cellValues && this.cellValues.length > 0
        ? this.cellValues
        : Array.from({ length: Math.max(0, this.cellCount) }, () => 'Content');
  }

  // ─── Derived child variants ─────────────────────────────────────
  get headerVariant(): TableHeaderVariant {
    if (this.variant === 'checkboxes') return 'checkbox';
    return 'default';
  }

  get cellVariant(): TableCellVariant {
    if (this.variant === 'checkboxes') return 'checkbox';
    if (this.variant === 'input-field-selectors') return 'input-field-selector';
    return 'default';
  }
}
