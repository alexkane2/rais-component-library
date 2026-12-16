import { Component, EventEmitter, HostBinding, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Table Cell — RAIS Tables component
 *
 * The atomic unit of a RAIS data table. A single rectangular cell that
 * renders one of five content modes:
 *
 *   default               — plain text content
 *   custom                — whatever the caller projects into the cell
 *                           (links, chips, buttons, inputs, editors…)
 *   input-field-selector  — inline dropdown selector
 *   skeleton-loader       — animated gray loading bar
 *   checkbox              — centered 14×14 checkbox
 *
 * Usage:
 *   <rais-table-cell variant="default" content="Jane Doe"></rais-table-cell>
 *   <rais-table-cell variant="custom"><a href="/file/1">Report.csv</a></rais-table-cell>
 *   <rais-table-cell variant="checkbox" [checked]="true" (checkedChange)="onToggle($event)"></rais-table-cell>
 *   <rais-table-cell variant="skeleton-loader"></rais-table-cell>
 *   <rais-table-cell variant="input-field-selector"></rais-table-cell>
 */
export type TableCellVariant =
  | 'default'
  | 'custom'
  | 'input-field-selector'
  | 'skeleton-loader'
  | 'checkbox';

export type TableCellAlign = 'start' | 'center' | 'end';

@Component({
  selector: 'rais-table-cell',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './rais-table-cell.component.html',
  styleUrls: ['./rais-table-cell.component.scss'],
})
export class RaisTableCellComponent {
  /** Content/layout variant of the cell. */
  @Input() variant: TableCellVariant = 'default';
  /** Text rendered in the `default` variant. */
  @Input() content: string = 'Content';
  /** Checked state for the `checkbox` variant. */
  @Input() checked: boolean = false;
  /** Horizontal alignment of the cell's content. */
  @Input() align: TableCellAlign = 'start';
  /**
   * Fill the parent's width instead of keeping the 134px minimum. `rais-table`
   * sets this so a column can be resized narrower than the default.
   */
  @Input() fluid: boolean = false;
  /** Clip content that is wider than the cell (text gets an ellipsis). */
  @Input() clip: boolean = false;
  /** Make the `checkbox` variant focusable and clickable. */
  @Input() interactive: boolean = false;
  /** Accessible name for the `checkbox` variant. */
  @Input() ariaLabel: string = '';

  /** Emits the new checked state when an interactive checkbox is toggled. */
  @Output() checkedChange = new EventEmitter<boolean>();

  @HostBinding('class.rais-table-cell-host--fluid')
  get hostFluid(): boolean {
    return this.fluid;
  }

  toggleChecked(event?: Event): void {
    if (!this.interactive) return;
    event?.preventDefault();
    this.checkedChange.emit(!this.checked);
  }
}
