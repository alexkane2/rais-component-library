import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Selection Label — RAIS Inputs component
 *
 * The removable chip for a chosen value. Mirrors the Figma `Selection Label`
 * set (file cCX0CnHdQeFNhZBkP12aWS, Inputs page). Two shapes:
 *   Squared — 4px radius (the chips inside a multi-select `rais-dropdown`)
 *   Rounded — 16px radius (filter bars)
 *
 * Usage in an Angular template:
 *   <rais-selection-label label="Label" [style]="'squared'" (removed)="remove()"></rais-selection-label>
 *   <rais-selection-label label="Label" [style]="'rounded'"></rais-selection-label>
 *
 * Bind `style` as above: Angular treats a static style="rounded" attribute as inline CSS,
 * so it never reaches the input and the chip keeps the default squared shape.
 *
 * Styling uses the RAIS design tokens in `src/index.css` only.
 */
export type SelectionLabelStyle = 'squared' | 'rounded';

@Component({
  selector: 'rais-selection-label',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './rais-selection-label.component.html',
  styleUrls: ['./rais-selection-label.component.scss'],
})
export class RaisSelectionLabelComponent {
  /** Chip label text. */
  @Input() label: string = 'Label';
  /** Shape — squared=4px radius (dropdowns), rounded=16px radius (filter bars). */
  @Input() style: SelectionLabelStyle = 'squared';
  /** Show the remove X on the right (Figma "Show Icon Right"). */
  @Input() showIcon: boolean = true;

  /** Emits when the remove X is clicked. */
  @Output() removed = new EventEmitter<void>();

  onRemove(event: Event): void {
    event.stopPropagation();
    this.removed.emit();
  }
}
