import type { Meta, StoryObj } from '@storybook/angular';
import { componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { RaisDropdownMenuComponent } from './rais-dropdown-menu.component';

const OPTIONS = [
  'Option 1',
  "Builders & Tradesmen's Insurance Services, Inc.",
  'Option 3',
  'Nationwide Mutual Insurance Company of America, Commercial Lines',
  'Option 5',
];

const CARRIERS = [
  'Allied Insurance', 'Amerisure', 'Chubb', 'CNA', 'The Hartford', 'Liberty Mutual',
  'Nationwide', 'Progressive', 'Safeco', 'Selective', 'Travelers', 'Zurich',
];

const AGENCIES = [
  { label: '3D Plumbing Heating Inc', detail: '78 Foundry Street, Wakefield, MA 01880' },
  { label: 'Plumb Perfect LLC', detail: '14 Harbor Way, Quincy, MA 02169' },
  { label: 'Plumbers Supply Co', detail: '221 Main Street, Lowell, MA 01852' },
];

const meta: Meta<RaisDropdownMenuComponent> = {
  title: 'RAIS/Inputs/Dropdown Menu',
  component: RaisDropdownMenuComponent,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'The one menu panel for every **Dropdown**, and on its own for popover menus. Mirrors the Figma ' +
          '`Dropdown Menu` set and its `Dropdown Menu / Option` rows. It replaces the former ' +
          '`rais-dropdown-menu-multiselect` and `rais-dropdown-menu-searchable`.\n\n' +
          '**Selection.** `single`: clicking a row commits it and the committed row shows blue text on ' +
          '`bg-selected`. `multi`: rows carry a checkbox, the panel stays open while rows are checked, and ' +
          'checked rows keep the default background so several stay readable.\n\n' +
          '**Multi extras.** `showSelectAll` adds Select All / Clear above the list. `showFooter` adds ' +
          'Cancel / Apply: use it when the selection should only take effect on Apply (page filters). Leave it ' +
          'off when each check should apply at once (`selectionChange`). Do not use the footer for a single select.\n\n' +
          '**Results.** `resultsState` is `default`, `filtered`, `no-results` or `loading`. There is no search ' +
          'box inside the menu: searching is typed in the Dropdown field (`searchable`).\n\n' +
          '**Rows.** An option is a string or `{ label, detail?, disabled? }`. `detail` adds a second line; ' +
          '`disabled` rows cannot be chosen. Long labels wrap inside the row.\n\n' +
          '**Height.** The panel never grows past `maxVisibleRows` (8). Longer lists scroll inside the panel ' +
          'with a real, token-colored scrollbar.\n\n' +
          '**Row states.** `selectedIndex` is the committed value. `activeIndex` is the row reached with the ' +
          'arrow keys: a focus ring on a hover background, not committed until Enter. A row can be both.\n\n' +
          '**Keyboard** (when the list itself has focus): Up / Down move the active row, Home / End jump, ' +
          'Enter or Space commit (multi: toggle), Escape emits `closed`. When a combobox drives the list ' +
          '(`focusable=false`), the field forwards these keys and the list only renders.\n\n' +
          'Tokens: `--color-surface-primary`, `--color-border-default`, `--color-bg-hover`, `--color-bg-selected`, ' +
          '`--color-border-focus`, `--color-link-primary`, `--color-text-primary/-secondary/-disabled`, ' +
          '`--color-divider`, `--color-btn-*`, `--spacing-01/03/05`, `--border-radius-sm`.',
      },
    },
  },
  decorators: [
    moduleMetadata({ imports: [RaisDropdownMenuComponent] }),
    componentWrapperDecorator((story) => `<div style="width:350px">${story}</div>`),
  ],
  argTypes: {
    options:         { control: 'object', description: 'Options in order: strings, or `{ label, detail?, disabled? }`' },
    selection:       { control: 'inline-radio', options: ['single', 'multi'], description: '`single` commits one row; `multi` shows checkboxes and stays open' },
    selectedIndex:   { control: 'number', description: 'Single: committed option (-1 for none), the blue row' },
    selectedOptions: { control: 'object', description: 'Multi: labels of the checked options' },
    activeIndex:     { control: 'number', description: 'Keyboard-active option (-1 for none), the focus ring; kept in view as it moves' },
    maxVisibleRows:  { control: 'number', description: 'Rows shown before the list scrolls (8 = Figma max height)' },
    resultsState:    { control: 'select', options: ['default', 'filtered', 'no-results', 'loading'], description: 'The list, or the no-results / loading message' },
    query:           { control: 'text', description: 'Typed text, quoted in the no-results copy' },
    noResultsTitle:  { control: 'text', description: 'No-results title; `{query}` is replaced with the typed text' },
    noResultsHint:   { control: 'text', description: 'No-results hint line' },
    loadingTitle:    { control: 'text', description: 'Loading title' },
    loadingHint:     { control: 'text', description: 'Loading hint line' },
    showSelectAll:   { control: 'boolean', description: 'Multi: Select All / Clear above the list' },
    showFooter:      { control: 'boolean', description: 'Multi: Cancel / Apply; the selection only takes effect on Apply' },
    ariaLabel:       { control: 'text', description: 'Accessible name of the listbox' },
    focusable:       { control: 'boolean', description: 'false when a combobox (Dropdown) owns focus and drives the list' },
    listboxId:       { control: 'text', description: 'id for the listbox element (aria-controls target)' },
    idPrefix:        { control: 'text', description: 'Prefix for option ids (`<prefix>-opt-<i>`), for aria-activedescendant' },
    selectedIndexChange: { control: false, description: 'Single: emits the committed index' },
    activeIndexChange:   { control: false, description: 'Emits the keyboard-active index as it moves' },
    optionSelected:      { action: 'optionSelected', description: 'Single: emits `{ index, option }` on click, Enter or Space' },
    selectionChange:     { action: 'selectionChange', description: 'Multi: emits the checked labels on every change' },
    apply:               { action: 'apply', description: 'Multi with footer: emits the checked labels on Apply' },
    cancel:              { action: 'cancel', description: 'Multi with footer: emits on Cancel or Escape' },
    closed:              { action: 'closed', description: 'Emits on Escape' },
  },
};

export default meta;
type Story = StoryObj<RaisDropdownMenuComponent>;

/** Single select: the committed row is blue on `bg-selected`. Long names wrap. */
export const SingleDefault: Story = {
  args: { options: OPTIONS, selection: 'single', selectedIndex: 1 },
};

/** The arrow keys move a focus ring that is separate from the committed row. */
export const SingleKeyboardActive: Story = {
  args: { options: OPTIONS, selection: 'single', selectedIndex: 1, activeIndex: 2 },
};

/** Twelve options: the panel stops at 8 rows (302px) and scrolls inside. */
export const SingleScrolled: Story = {
  args: { options: CARRIERS, selection: 'single', selectedIndex: 4, activeIndex: 6 },
};

/** Rows matching the text typed in the Dropdown field; the first match is keyboard-active so Enter commits it. */
export const SingleFiltered: Story = {
  args: { options: AGENCIES, selection: 'single', resultsState: 'filtered', query: 'plum', activeIndex: 0 },
};

export const NoResults: Story = {
  args: { options: [], resultsState: 'no-results', query: 'plum' },
};

export const Loading: Story = {
  args: {
    options: [],
    resultsState: 'loading',
    loadingHint: 'Results update as you type. Showing the first 50 matches; keep typing to narrow the list.',
  },
};

/** Multi select: checked rows keep the default background. Each check emits `selectionChange`. */
export const MultiDefault: Story = {
  args: {
    options: OPTIONS,
    selection: 'multi',
    selectedOptions: ['Option 1', "Builders & Tradesmen's Insurance Services, Inc."],
  },
};

export const MultiScrolled: Story = {
  args: { options: CARRIERS, selection: 'multi', selectedOptions: ['The Hartford'], activeIndex: 2 },
};

export const MultiFiltered: Story = {
  args: { options: AGENCIES, selection: 'multi', resultsState: 'filtered', query: 'plum', activeIndex: 0 },
};

/** Select All checks every row in the list; Clear unchecks everything. */
export const MultiWithSelectAll: Story = {
  args: { options: OPTIONS, selection: 'multi', showSelectAll: true, selectedOptions: ['Option 1'] },
};

/** Nothing is committed until Apply. Cancel or Escape drops the pending checks. */
export const MultiWithFooter: Story = {
  args: {
    options: OPTIONS,
    selection: 'multi',
    showSelectAll: true,
    showFooter: true,
    selectedOptions: ['Option 1', "Builders & Tradesmen's Insurance Services, Inc."],
  },
};

/** `detail` adds a second line under the label. */
export const WithDetails: Story = {
  args: { options: AGENCIES, selection: 'single', selectedIndex: 1 },
};

/** Disabled rows are skipped by the arrow keys and cannot be chosen. */
export const DisabledOptions: Story = {
  args: {
    options: ['Option 1', { label: 'Option 2', disabled: true }, 'Option 3', { label: 'Option 4', disabled: true }],
    selection: 'multi',
    selectedOptions: ['Option 1'],
  },
};

/** Every `Dropdown Menu / Option` row state for both selection modes. */
export const OptionStates: Story = {
  decorators: [componentWrapperDecorator((story) => `<div style="width:auto">${story}</div>`)],
  render: () => ({
    template: `
      <div style="display:flex;gap:24px;padding:24px;background:#F0F2F5;border-radius:8px;align-items:flex-start;">
        <div style="width:350px;display:flex;flex-direction:column;gap:8px;">
          <span style="font-size:12px;color:#606060;">Single: default, keyboard active, selected, keyboard active + selected, disabled</span>
          <rais-dropdown-menu [options]="single" selection="single" [selectedIndex]="2" [activeIndex]="1"></rais-dropdown-menu>
          <rais-dropdown-menu [options]="['Keyboard active + selected']" selection="single" [selectedIndex]="0" [activeIndex]="0"></rais-dropdown-menu>
        </div>
        <div style="width:350px;display:flex;flex-direction:column;gap:8px;">
          <span style="font-size:12px;color:#606060;">Multi: default, keyboard active, selected, keyboard active + selected, disabled</span>
          <rais-dropdown-menu [options]="multi" selection="multi" [selectedOptions]="['Selected']" [activeIndex]="1"></rais-dropdown-menu>
          <rais-dropdown-menu [options]="['Keyboard active + selected']" selection="multi" [selectedOptions]="['Keyboard active + selected']" [activeIndex]="0"></rais-dropdown-menu>
        </div>
      </div>
    `,
    props: {
      single: ['Default', 'Keyboard active', 'Selected', { label: 'Disabled', disabled: true }],
      multi: ['Default', 'Keyboard active', 'Selected', { label: 'Disabled', disabled: true }],
    },
  }),
};

/** Every menu state from the Figma set, side by side. */
export const AllVariants: Story = {
  decorators: [componentWrapperDecorator((story) => `<div style="width:auto">${story}</div>`)],
  render: () => ({
    template: `
      <div style="display:grid;grid-template-columns:repeat(3,350px);gap:24px;padding:24px;background:#F0F2F5;border-radius:8px;align-items:start;">
        <rais-dropdown-menu [options]="options" selection="single" [selectedIndex]="1"></rais-dropdown-menu>
        <rais-dropdown-menu [options]="carriers" selection="single" [selectedIndex]="4" [activeIndex]="2"></rais-dropdown-menu>
        <rais-dropdown-menu [options]="agencies" selection="single" resultsState="filtered" query="plum" [activeIndex]="0"></rais-dropdown-menu>
        <rais-dropdown-menu [options]="options" selection="multi" [selectedOptions]="checked"></rais-dropdown-menu>
        <rais-dropdown-menu [options]="carriers" selection="multi" [selectedOptions]="['The Hartford']" [activeIndex]="2"></rais-dropdown-menu>
        <rais-dropdown-menu [options]="agencies" selection="multi" resultsState="filtered" query="plum" [activeIndex]="0"></rais-dropdown-menu>
        <rais-dropdown-menu [options]="options" selection="multi" [showSelectAll]="true" [showFooter]="true" [selectedOptions]="checked"></rais-dropdown-menu>
        <rais-dropdown-menu [options]="[]" resultsState="no-results" query="plum"></rais-dropdown-menu>
        <rais-dropdown-menu [options]="[]" resultsState="loading"></rais-dropdown-menu>
      </div>
    `,
    props: {
      options: OPTIONS,
      carriers: CARRIERS,
      agencies: AGENCIES,
      checked: ['Option 1', "Builders & Tradesmen's Insurance Services, Inc."],
    },
  }),
};
