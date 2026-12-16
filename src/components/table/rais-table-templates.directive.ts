import { Directive, Input, TemplateRef, inject } from '@angular/core';
import { RaisTableCellContext } from './rais-table.types';

/**
 * Cell template for one `rais-table` column, matched by column key:
 *
 *   <rais-table [columns]="columns" [rows]="rows">
 *     <ng-template raisTableCell="status" let-row let-value="value">
 *       <rais-colorful-label-chip [label]="value"></rais-colorful-label-chip>
 *     </ng-template>
 *   </rais-table>
 *
 * The template can hold anything: read-only content, links, buttons, or an
 * editor such as a text field bound to the row.
 */
@Directive({
  selector: 'ng-template[raisTableCell]',
  standalone: true,
})
export class RaisTableCellDefDirective {
  /** Key of the column this template renders. */
  @Input('raisTableCell') columnKey: string = '';

  readonly template: TemplateRef<RaisTableCellContext> = inject(TemplateRef);
}

/**
 * Replaces the standard "no rows" message of a `rais-table`:
 *
 *   <ng-template raisTableEmpty>No reports match these filters.</ng-template>
 */
@Directive({
  selector: 'ng-template[raisTableEmpty]',
  standalone: true,
})
export class RaisTableEmptyDefDirective {
  readonly template: TemplateRef<unknown> = inject(TemplateRef);
}
