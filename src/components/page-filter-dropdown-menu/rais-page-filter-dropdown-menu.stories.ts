import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { RaisPageFilterDropdownMenuComponent } from './rais-page-filter-dropdown-menu.component';
import { RaisPageFilterDropdownComponent } from '../page-filter-dropdown/rais-page-filter-dropdown.component';

const OPTIONS = [
  'Option 1', "Builders & Tradesmen's Insurance Services, Inc.", 'Option 3', 'Option 4', 'Option 5',
  'Option 6', 'Option 7', 'Option 8', 'Option 9', 'Option 10', 'Option 11', 'Option 12',
];

const AGENCIES = [
  '128 Plumbing Heating Inc', '3D Plumbing Heating Inc', 'A Plus Plumbing LLC', 'Coastal Shield Insurance',
  'Hudson Valley Insurance', 'Keystone Coverage LLC', 'Plumb Perfect LLC', 'Plumbers Supply Co',
  'Ridgeview Agency Group', 'Summit Point Insurance', 'Tri-County Insurance Agency', 'Westbrook Insurance Group',
];

const meta: Meta<RaisPageFilterDropdownMenuComponent> = {
  title: 'RAIS/Filters/PageFilter Dropdown Menu',
  component: RaisPageFilterDropdownMenuComponent,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'The menu panel under **PageFilter Dropdown** (the pill-shaped page filter). Mirrors the Figma ' +
          '`PageFilter Dropdown Menu` set. Unlike **Dropdown Menu**, this panel has its own search field: the pill ' +
          'is too narrow to type in, so the user types in the Search field at the top of the open menu.\n\n' +
          '- `selection="multi"` — Select All / Clear, Search, checkbox rows, Cancel / Apply.\n' +
          '- `selection="single"` — Search, plain rows, Cancel / Apply.\n' +
          '- **Default** — the menu just opened: cursor in Search, the full list, scrolling after `maxVisibleRows` (8) rows.\n' +
          '- **Typing** — only the options containing `query`; the first match is keyboard-active so Enter commits ' +
          '(single) or toggles (multi) it. The X clears the text.\n' +
          '- **No results** — empty-state copy quoting `query`.\n\n' +
          '`showSelectAll` (multi) and `showFooter` can be turned off. With the footer, choices take effect on Apply ' +
          '(`applied`); without it, every click emits `applied`. Indices always refer to `options`, not the filtered list.\n\n' +
          'Place the panel 4px below the pill, left edges aligned. Use it only with page filters; form fields keep ' +
          '**Dropdown** (`searchable`) with **Dropdown Menu**.',
      },
    },
  },
  decorators: [moduleMetadata({ imports: [RaisPageFilterDropdownMenuComponent, RaisPageFilterDropdownComponent] })],
  argTypes: {
    options:           { control: 'object', description: 'Options to list' },
    selection:         { control: 'select', options: ['single', 'multi'], description: 'single = plain rows | multi = checkbox rows' },
    selectedIndex:     { control: 'number', description: 'Single: committed option (-1 for none)' },
    selectedIndices:   { control: 'object', description: 'Multi: committed options' },
    query:             { control: 'text', description: 'Search text; the list shows only the options containing it' },
    searchPlaceholder: { control: 'text', description: 'Search field placeholder' },
    showSelectAll:     { control: 'boolean', description: 'Multi: Select All / Clear above the search' },
    showFooter:        { control: 'boolean', description: 'Cancel / Apply. Off: every click applies straight away' },
    focusSearch:       { control: 'boolean', description: 'Put the cursor in Search when the menu opens' },
    maxVisibleRows:    { control: 'number', description: 'Rows shown before the list scrolls (8)' },
    noResultsTitle:    { control: 'text', description: 'No-results title; `{query}` is replaced' },
    noResultsHint:     { control: 'text', description: 'No-results hint line' },
    applied:           { control: false, description: 'Emits `{ indices, options }` on Apply (or on every click without a footer)' },
    cancelled:         { control: false, description: 'Emits on Cancel' },
    closed:            { control: false, description: 'Emits on Escape' },
  },
  args: { focusSearch: false },
};

export default meta;
type Story = StoryObj<RaisPageFilterDropdownMenuComponent>;

/** Multi-select on open: twelve options stop at eight rows and scroll. */
export const MultiDefault: Story = {
  args: { options: OPTIONS, selection: 'multi', selectedIndices: [4], query: '' },
};

/** Typing "plum" narrows the list; the first match is keyboard-active. */
export const MultiTyping: Story = {
  args: { options: AGENCIES, selection: 'multi', selectedIndices: [], query: 'plum' },
};

export const MultiNoResults: Story = {
  args: { options: AGENCIES, selection: 'multi', selectedIndices: [], query: 'plumz' },
};

export const SingleDefault: Story = {
  args: { options: OPTIONS, selection: 'single', selectedIndex: 4, query: '' },
};

export const SingleTyping: Story = {
  args: { options: AGENCIES, selection: 'single', selectedIndex: -1, query: 'plum' },
};

export const SingleNoResults: Story = {
  args: { options: AGENCIES, selection: 'single', selectedIndex: -1, query: 'plumz' },
};

/** No Select All and no footer: each click applies straight away. */
export const WithoutFooter: Story = {
  args: { options: AGENCIES, selection: 'multi', selectedIndices: [1], showSelectAll: false, showFooter: false },
};

/** The menu open under its pill, 4px below, left edges aligned. */
export const UnderPageFilter: Story = {
  args: { options: AGENCIES, selection: 'single', selectedIndex: -1, query: '' },
  render: (args) => ({
    props: args,
    template: `
      <div style="display:flex;flex-direction:column;gap:4px;width:350px">
        <rais-page-filter-dropdown label="Agency" value="All" labelPlacement="vertical" [width]="350"></rais-page-filter-dropdown>
        <rais-page-filter-dropdown-menu
          [options]="options" [selection]="selection" [selectedIndex]="selectedIndex" [query]="query"
          [showFooter]="showFooter" [focusSearch]="focusSearch"></rais-page-filter-dropdown-menu>
      </div>`,
  }),
};
