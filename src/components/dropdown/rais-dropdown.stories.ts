import type { Meta, StoryObj } from '@storybook/angular';
import { componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { RaisDropdownComponent } from './rais-dropdown.component';
import { RaisTextFieldComponent } from '../text-field/rais-text-field.component';

const REGIONS = ['Northeast', 'Mid-Atlantic', 'Southeast', 'Midwest', 'West'];
const CARRIERS = [
  'Allied Insurance', 'Amerisure', 'Chubb', 'CNA', 'The Hartford', 'Liberty Mutual',
  'Nationwide', 'Progressive', 'Safeco', 'Selective', 'Travelers', 'Zurich',
];
const AGENCIES = [
  { label: '128 Plumbing Heating Inc', detail: '78 Foundry Street, Wakefield, MA 01880' },
  { label: '3D Plumbing Heating Inc', detail: '140 Grove St Apt 1, Clinton, MA 01510' },
  { label: 'A Advantage Plumbing', detail: '34625 Cedar Avenue, Yucaipa, CA 92399' },
  { label: 'Harbor Electric Co', detail: '14 Harbor Way, Quincy, MA 02169' },
  { label: 'Plumb Perfect LLC', detail: '221 Main Street, Lowell, MA 01852' },
];

const meta: Meta<RaisDropdownComponent> = {
  title: 'RAIS/Inputs/Dropdown',
  component: RaisDropdownComponent,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'One dropdown field for every select: label, optional "(Optional)" hint, wrapping instructions, the ' +
          'field and a **Dropdown Menu** under it. Mirrors the Figma `Dropdown` set. It replaces the former ' +
          '`rais-dropdown-multiselect` and `rais-dropdown-searchable`.\n\n' +
          '**Selection.** `single` holds one value (`value`, `valueChange`). `multi` holds several, shown as ' +
          'chips (`values`, `valuesChange`). When the chips do not fit on one line the field shows ' +
          '"N items selected" instead.\n\n' +
          '**Searchable.** With `searchable` the user types in the field itself to filter the menu. There is no ' +
          'search box inside the menu. Sequence: Default, then Focus / Open (text cursor in the field, full list ' +
          'below), then Typing (the list filters as the user types, the X clears the text), then Filled (the X ' +
          'clears the value). `queryChange` emits the typed text for remote search; set `loading` while results ' +
          'are fetched.\n\n' +
          '**Multi extras.** `showSelectAll` adds Select All / Clear. `showFooter` adds Cancel / Apply and the ' +
          'selection then only takes effect on Apply. Without the footer each check applies at once.\n\n' +
          '**Width.** The field is fluid: label, instructions, field and error all fill the container, so it ' +
          'lines up with the text fields beside it in a drawer. Wrap it to size it (these stories use 350px).\n\n' +
          '**Keyboard** (custom list, not the native `<select>`; the arrow keys never change the value by themselves):\n\n' +
          '- Tab focuses the closed field.\n' +
          '- Not searchable: Space, Enter, Up or Down open the menu; typing a letter jumps to the first matching option.\n' +
          '- Searchable: focus opens the full list; typing filters it and the first match is keyboard-active.\n' +
          '- Up / Down move the keyboard-active row (focus ring) without committing.\n' +
          '- Enter commits (multi: toggles); Escape closes without changes; Tab closes and moves on.\n' +
          '- Multi: Backspace in an empty field removes the last chip.\n\n' +
          '`state` only forces the look for static mockups (`open` and `typing` draw the menu). Real interaction ' +
          'opens and closes the menu itself. The menu stops at `maxVisibleRows` (8) and scrolls.\n\n' +
          'Tokens: `--color-input-bg`, `--color-border-default/-focus/-error/-disabled`, `--color-surface-disabled`, ' +
          '`--color-text-primary/-placeholder/-disabled`, `--color-icon-primary/-secondary/-focused`, ' +
          '`--color-divider`, `--color-btn-text-error`, `--spacing-01/03/05`, `--border-radius-sm`, `--shadow-sm`.',
      },
    },
  },
  decorators: [
    moduleMetadata({ imports: [RaisDropdownComponent, RaisTextFieldComponent] }),
    componentWrapperDecorator((story) => `<div style="width:350px;min-height:60px">${story}</div>`),
  ],
  argTypes: {
    label:            { control: 'text', description: 'Field label' },
    showLabel:        { control: 'boolean', description: 'Show the label row' },
    optional:         { control: 'boolean', description: 'Show "(Optional)" after the label' },
    instructions:     { control: 'boolean', description: 'Show the instructions line' },
    instructionsText: { control: 'text', description: 'Instructions copy; long text wraps above the field' },
    placeholder:      { control: 'text', description: 'Shown when there is no value' },
    selection:        { control: 'inline-radio', options: ['single', 'multi'], description: '`single` holds one value; `multi` holds several, shown as chips' },
    searchable:       { control: 'boolean', description: 'The user types in the field to filter the menu' },
    value:            { control: 'text', description: 'Single: committed value (the label of one of `options`)' },
    values:           { control: 'object', description: 'Multi: committed values' },
    query:            { control: 'text', description: 'Searchable: the typed text' },
    loading:          { control: 'boolean', description: 'Searchable: show the loading panel' },
    options:          { control: 'object', description: 'Menu options: strings, or `{ label, detail?, disabled? }`' },
    state:            { control: 'select', options: ['default', 'filled', 'filled-overflow', 'focus', 'open', 'typing', 'error', 'disabled'], description: 'Forces the look for mockups; `open` and `typing` draw the menu' },
    errorMessage:     { control: 'text', description: 'Shown under the field in the error state' },
    maxVisibleRows:   { control: 'number', description: 'Menu rows shown before it scrolls (8)' },
    showSelectAll:    { control: 'boolean', description: 'Multi: Select All / Clear above the list' },
    showFooter:       { control: 'boolean', description: 'Multi: Cancel / Apply; the selection only takes effect on Apply' },
    valueChange:      { action: 'valueChange', description: 'Single: emits the new value when an option is committed' },
    valuesChange:     { action: 'valuesChange', description: 'Multi: emits the new values when they change' },
    queryChange:      { action: 'queryChange', description: 'Searchable: emits the typed text' },
    openChange:       { action: 'openChange', description: 'Emits true / false as the menu opens and closes' },
  },
};

export default meta;
type Story = StoryObj<RaisDropdownComponent>;

// ── Single, not searchable ────────────────────────────────────────────────
export const Default: Story = {
  args: { label: 'Label', state: 'default', options: REGIONS },
};

export const Filled: Story = {
  args: { label: 'Label', value: 'All', state: 'filled', options: ['All', ...REGIONS] },
};

export const Focus: Story = {
  args: { label: 'Label', state: 'focus', options: REGIONS },
};

export const Open: Story = {
  args: { label: 'Label', state: 'open', options: REGIONS },
};

export const Error: Story = {
  args: { label: 'Label', state: 'error', errorMessage: 'Error message.', options: REGIONS },
};

export const Disabled: Story = {
  args: { label: 'Label', state: 'disabled', options: REGIONS },
};

export const Optional: Story = {
  args: { label: 'Label', optional: true, state: 'default', options: REGIONS },
};

export const WithInstructions: Story = {
  args: { label: 'Label', instructions: true, state: 'default', options: REGIONS },
};

// ── Single, searchable ────────────────────────────────────────────────────
/** Type in the field to filter. Focus opens the full list. */
export const Searchable: Story = {
  args: { label: 'Agency', searchable: true, placeholder: 'Type name...', options: AGENCIES },
};

/** The list filters as the user types; the first match is keyboard-active so Enter commits it. The X clears the text. */
export const SearchableTyping: Story = {
  args: { label: 'Agency', searchable: true, state: 'typing', query: 'plum', options: AGENCIES },
};

/** A committed value: the X clears it. */
export const SearchableFilled: Story = {
  args: { label: 'Agency', searchable: true, value: '3D Plumbing Heating Inc', options: AGENCIES },
};

export const SearchableNoResults: Story = {
  args: { label: 'Agency', searchable: true, state: 'typing', query: 'zzz', options: AGENCIES },
};

export const SearchableLoading: Story = {
  args: { label: 'Agency', searchable: true, state: 'typing', query: 'plum', loading: true, options: AGENCIES },
};

// ── Multi ─────────────────────────────────────────────────────────────────
export const Multi: Story = {
  args: { label: 'Carriers', selection: 'multi', options: CARRIERS },
};

/** Each value is a chip; the chip X removes it and the field X clears them all. */
export const MultiFilled: Story = {
  args: { label: 'Carriers', selection: 'multi', values: ['Chubb', 'CNA', 'Zurich'], options: CARRIERS },
};

/** When the chips do not fit on one line the field shows the count. */
export const MultiFilledOverflow: Story = {
  args: {
    label: 'Carriers',
    selection: 'multi',
    values: ['Allied Insurance', 'Liberty Mutual', 'Nationwide', 'Progressive', 'Travelers'],
    options: CARRIERS,
  },
};

/** No footer: each check applies at once. */
export const MultiOpen: Story = {
  args: { label: 'Carriers', selection: 'multi', state: 'open', values: ['Chubb', 'CNA'], options: CARRIERS },
};

/** Select All / Clear plus Cancel / Apply: nothing changes until Apply. */
export const MultiWithApply: Story = {
  args: {
    label: 'Carriers',
    selection: 'multi',
    state: 'open',
    showSelectAll: true,
    showFooter: true,
    values: ['Chubb', 'CNA'],
    options: CARRIERS.slice(0, 6),
  },
};

export const MultiError: Story = {
  args: { label: 'Carriers', selection: 'multi', state: 'error', errorMessage: 'Select at least one carrier.', options: CARRIERS },
};

export const MultiDisabled: Story = {
  args: { label: 'Carriers', selection: 'multi', state: 'disabled', values: ['Chubb', 'CNA'], options: CARRIERS },
};

// ── Multi, searchable ─────────────────────────────────────────────────────
/** Type after the chips to filter; each check applies at once. */
export const MultiSearchable: Story = {
  args: { label: 'Agencies', selection: 'multi', searchable: true, placeholder: 'Type name...', options: AGENCIES },
};

export const MultiSearchableTyping: Story = {
  args: {
    label: 'Agencies',
    selection: 'multi',
    searchable: true,
    state: 'typing',
    query: 'plum',
    values: ['Harbor Electric Co'],
    options: AGENCIES,
  },
};

// ── Behavior ──────────────────────────────────────────────────────────────
/** Click or press Space / Enter / Down to open; arrows move the focus ring, Enter commits, Escape closes. */
export const Interactive: Story = {
  args: { label: 'Carrier', instructions: true, instructionsText: 'Use the arrow keys to move, Enter to choose.', options: CARRIERS, value: 'The Hartford' },
};

/** A long committed value is cut with an ellipsis in the field (hover for the full name) and wraps in the open menu (CRE-3438). */
export const LongOptionNames: Story = {
  args: {
    label: 'Carrier',
    state: 'open',
    value: "Builders & Tradesmen's Insurance Services, Inc.",
    options: ['Allied Insurance', "Builders & Tradesmen's Insurance Services, Inc.", 'Chubb', 'Nationwide Mutual Insurance Company of America, Commercial Lines', 'Zurich'],
  },
};

/** Twelve carriers: the menu stops at 8 rows and scrolls. */
export const LongListScrolls: Story = {
  args: { label: 'Carrier', state: 'open', options: CARRIERS, value: 'The Hartford' },
};

/** The four combinations from the Figma "Dropdown examples" frame. */
export const Examples: Story = {
  decorators: [componentWrapperDecorator((story) => `<div style="width:auto">${story}</div>`)],
  render: () => ({
    template: `
      <div style="display:grid;grid-template-columns:repeat(4,300px);gap:32px;padding:24px;background:#FFFFFF;min-height:420px;align-items:start;">
        <div>
          <div style="font-size:14px;font-weight:600;color:#454545;">Single select</div>
          <div style="font-size:12px;color:#606060;margin-bottom:8px;">selection="single"</div>
          <rais-dropdown label="Carrier" state="open" [options]="carriers" value="Chubb"></rais-dropdown>
        </div>
        <div>
          <div style="font-size:14px;font-weight:600;color:#454545;">Searchable single select</div>
          <div style="font-size:12px;color:#606060;margin-bottom:8px;">User types in the field.</div>
          <rais-dropdown label="Agency" [searchable]="true" state="typing" query="plum" [options]="agencies"></rais-dropdown>
        </div>
        <div>
          <div style="font-size:14px;font-weight:600;color:#454545;">Multi select with Apply</div>
          <div style="font-size:12px;color:#606060;margin-bottom:8px;">showSelectAll + showFooter</div>
          <rais-dropdown label="Carriers" selection="multi" state="open" [showSelectAll]="true" [showFooter]="true" [values]="['Chubb', 'CNA']" [options]="carriers"></rais-dropdown>
        </div>
        <div>
          <div style="font-size:14px;font-weight:600;color:#454545;">Searchable multi select, no Apply</div>
          <div style="font-size:12px;color:#606060;margin-bottom:8px;">Each check applies at once.</div>
          <rais-dropdown label="Agencies" selection="multi" [searchable]="true" state="typing" query="plum" [values]="['Harbor Electric Co']" [options]="agencies"></rais-dropdown>
        </div>
      </div>
    `,
    props: { carriers: CARRIERS.slice(0, 5), agencies: AGENCIES },
  }),
};

/** Every field state for the four Selection × Searchable combinations. */
export const AllVariants: Story = {
  decorators: [componentWrapperDecorator((story) => `<div style="width:auto">${story}</div>`)],
  render: () => ({
    template: `
      <div style="display:grid;grid-template-columns:repeat(4,300px);gap:24px 32px;padding:24px;background:#F0F2F5;border-radius:8px;">
        <rais-dropdown label="Single: default" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Single searchable: default" [searchable]="true" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Multi: default" selection="multi" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Multi searchable: default" selection="multi" [searchable]="true" [options]="regions"></rais-dropdown>

        <rais-dropdown label="Filled" value="Midwest" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Filled" [searchable]="true" value="Midwest" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Filled" selection="multi" [values]="['Midwest', 'West']" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Filled" selection="multi" [searchable]="true" [values]="['Midwest', 'West']" [options]="regions"></rais-dropdown>

        <span></span><span></span>
        <rais-dropdown label="Filled overflow" selection="multi" [values]="regions" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Filled overflow" selection="multi" [searchable]="true" [values]="regions" [options]="regions"></rais-dropdown>

        <rais-dropdown label="Focus" state="focus" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Focus" [searchable]="true" state="focus" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Focus" selection="multi" state="focus" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Focus" selection="multi" [searchable]="true" state="focus" [options]="regions"></rais-dropdown>

        <rais-dropdown label="Error" state="error" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Error" [searchable]="true" state="error" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Error" selection="multi" state="error" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Error" selection="multi" [searchable]="true" state="error" [options]="regions"></rais-dropdown>

        <rais-dropdown label="Disabled" state="disabled" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Disabled" [searchable]="true" state="disabled" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Disabled" selection="multi" state="disabled" [options]="regions"></rais-dropdown>
        <rais-dropdown label="Disabled" selection="multi" [searchable]="true" state="disabled" [options]="regions"></rais-dropdown>
      </div>
    `,
    props: { regions: REGIONS },
  }),
};

/**
 * In a drawer form the dropdown fills the same width as the text fields above it,
 * long instructions wrap, and the open menu shows a committed (blue) row and a
 * separate keyboard-active (focus ring) row.
 */
export const InDrawer: Story = {
  decorators: [componentWrapperDecorator((story) => `<div style="width:auto">${story}</div>`)],
  render: () => ({
    template: `
      <div style="width:560px;padding:24px;background:#FFFFFF;border:1px solid #CCCCCC;border-radius:8px;display:flex;flex-direction:column;gap:24px;">
        <div style="font-size:20px;font-weight:700;color:#454545;">Add New Agency</div>
        <rais-text-field label="Agency Name" style="display:block;width:100%"></rais-text-field>
        <rais-text-field label="Agency Code" style="display:block;width:100%"></rais-text-field>
        <rais-dropdown
          label="Region"
          [instructions]="true"
          instructionsText="The sub-network is assigned to the region and cannot be edited here. Choose the region that this agency reports into; the sub-network updates automatically."
          [options]="regions"
        ></rais-dropdown>
        <rais-dropdown label="Sub-Network" [instructions]="true" instructionsText="Select the sub-network for this agency." state="open" value="Mid-Atlantic" [options]="regions"></rais-dropdown>
        <div style="height:220px"></div>
      </div>
    `,
    props: { regions: REGIONS },
  }),
};
