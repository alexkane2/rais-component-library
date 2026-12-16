import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { RaisTableComponent } from './rais-table.component';
import { RaisTableColumnComponent } from '../table-column/rais-table-column.component';
import { RaisTableHeaderComponent } from '../table-header/rais-table-header.component';
import { RaisTableCellComponent } from '../table-cell/rais-table-cell.component';
import { RaisTableCellDefDirective, RaisTableEmptyDefDirective } from './rais-table-templates.directive';
import { RaisTableColumnDef } from './rais-table.types';

// ─── Sample data for the data-mode stories ─────────────────────────
interface ReportRow {
  id: number;
  fileName: string;
  carrier: string;
  period: string;
  writtenPremium: number;
  earnedPremium: number;
  incurredLosses: number;
  status: string;
  note: string;
}

const CARRIERS = ['Alder Mutual', 'Birch & Company', 'Cedar Casualty', 'Dogwood Insurance Group', 'Elm National'];
const STATUSES = ['Uploaded', 'Ready for QA', 'Validated'];

const REPORTS: ReportRow[] = Array.from({ length: 60 }, (_, i) => ({
  id: i + 1,
  fileName: `${CARRIERS[i % 5].split(' ')[0]}_Q${(i % 4) + 1}_2026_${String(i + 1).padStart(2, '0')}.csv`,
  carrier: CARRIERS[i % 5],
  period: `Q${(i % 4) + 1} 2026`,
  writtenPremium: ((i * 7919) % 900000) + 12500,
  earnedPremium: ((i * 6151) % 800000) + 9800,
  incurredLosses: ((i * 3571) % 400000) + 2100,
  status: STATUSES[i % 3],
  note: '',
}));

const money = (value: number): string => '$' + value.toLocaleString('en-US');

const REPORT_COLUMNS: RaisTableColumnDef<ReportRow>[] = [
  { key: 'select', header: 'Select All Rows', variant: 'checkbox', sticky: 'start' },
  { key: 'fileName', header: 'File Name', width: 260, sticky: 'start' },
  { key: 'carrier', header: 'Carrier', width: 180 },
  { key: 'period', header: 'Period', width: 130 },
  { key: 'writtenPremium', header: 'Written Premium', width: 170, align: 'end', value: (r) => money(r.writtenPremium), sortValue: (r) => r.writtenPremium },
  { key: 'earnedPremium', header: 'Earned Premium', width: 170, align: 'end', value: (r) => money(r.earnedPremium), sortValue: (r) => r.earnedPremium },
  { key: 'incurredLosses', header: 'Incurred Losses', width: 170, align: 'end', value: (r) => money(r.incurredLosses), sortValue: (r) => r.incurredLosses },
  { key: 'note', header: 'Note', width: 220, sortable: false },
  { key: 'status', header: 'Status', width: 150 },
  { key: 'actions', header: 'Actions', width: 96, sticky: 'end', sortable: false, resizable: false },
];

const DATA_TABLE_TEMPLATES = `
  <ng-template raisTableCell="fileName" let-value="value">
    <a href="javascript:void(0)" style="color:#007CBD;font-weight:600;text-decoration:none;">{{ value }}</a>
  </ng-template>
  <ng-template raisTableCell="actions" let-row>
    <button type="button" style="font:inherit;color:#007CBD;background:none;border:0;padding:0;cursor:pointer;">Open</button>
  </ng-template>
`;

const meta: Meta<RaisTableComponent> = {
  title: 'RAIS/Tables/Table',
  component: RaisTableComponent,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [
        RaisTableComponent,
        RaisTableColumnComponent,
        RaisTableHeaderComponent,
        RaisTableCellComponent,
        RaisTableCellDefDirective,
        RaisTableEmptyDefDirective,
      ],
    }),
  ],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'loading', 'pagination-footer'],
      description: 'Table variant',
    },
    columnCount: { control: 'number', description: 'Number of columns to render' },
    rowCount: { control: 'number', description: 'Number of data rows to render' },
    columnNames: { control: 'object', description: 'Optional explicit column header labels' },
    currentPage: { control: 'number', description: 'Current page (pagination-footer variant)' },
    totalPages: { control: 'number', description: 'Total pages (pagination-footer variant)' },
    columns: { control: false, description: 'Column definitions. Giving any switches the table to data mode' },
    rows: { control: false, description: 'Row objects (data mode)' },
  },
};

export default meta;
type Story = StoryObj<RaisTableComponent>;

export const Default: Story = {
  args: { variant: 'default', columnCount: 10, rowCount: 20 },
};

export const Loading: Story = {
  args: { variant: 'loading', columnCount: 10, rowCount: 20 },
};

export const WithPaginationFooter: Story = {
  name: 'With Pagination Footer',
  args: {
    variant: 'pagination-footer',
    columnCount: 10,
    rowCount: 20,
    currentPage: 1,
    totalPages: 10,
  },
};

export const AllVariants: Story = {
  render: () => ({
    template: `
      <div style="display:flex;flex-direction:column;gap:32px;padding:32px;background:#F0F2F5;font-family:'Figtree',sans-serif;">
        <section>
          <h3 style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#8D9091;margin:0 0 12px;">Default</h3>
          <rais-table variant="default" [columnCount]="6" [rowCount]="8"></rais-table>
        </section>
        <section>
          <h3 style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#8D9091;margin:0 0 12px;">Loading</h3>
          <rais-table variant="loading" [columnCount]="6" [rowCount]="8"></rais-table>
        </section>
        <section>
          <h3 style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#8D9091;margin:0 0 12px;">With Pagination Footer</h3>
          <rais-table variant="pagination-footer" [columnCount]="6" [rowCount]="8" [currentPage]="1" [totalPages]="10"></rais-table>
        </section>
      </div>
    `,
  }),
};

// ─── Data mode ─────────────────────────────────────────────────────
// Real rows and columns: sorting, resizable and sticky columns, a pinned
// horizontal scrollbar, pagination, selection and custom cell templates.

export const DataTable: Story = {
  name: 'Data Table',
  render: () => ({
    props: { columns: REPORT_COLUMNS, rows: REPORTS, widths: {}, selectedRows: [] },
    template: `
      <div style="padding:32px;background:#F0F2F5;">
        <rais-table
          ariaLabel="Production reports"
          [columns]="columns"
          [rows]="rows"
          rowKey="id"
          [paginated]="true"
          [pageSize]="25"
          [(columnWidths)]="widths"
          [(selectedKeys)]="selectedRows"
        >${DATA_TABLE_TEMPLATES}</rais-table>
        <p style="font:14px/1.4 'Figtree',sans-serif;color:#606060;margin:16px 0 0;">
          Drag a column edge to resize it, or double-click the edge to fit the column.
          Saved widths: {{ widths | json }} · Selected rows: {{ selectedRows.length }}
        </p>
      </div>
    `,
  }),
};

export const EditableCells: Story = {
  name: 'Editable Cells',
  render: () => ({
    props: { columns: REPORT_COLUMNS, rows: REPORTS.slice(0, 8) },
    template: `
      <div style="padding:32px;background:#F0F2F5;">
        <rais-table ariaLabel="Production reports" [columns]="columns" [rows]="rows" rowKey="id">
          ${DATA_TABLE_TEMPLATES}
          <ng-template raisTableCell="note" let-row>
            <input
              type="text"
              aria-label="Note"
              [value]="row.note"
              (input)="row.note = $any($event.target).value"
              style="box-sizing:border-box;width:100%;height:32px;padding:0 8px;border:1px solid #8D9091;border-radius:4px;font:14px 'Figtree',sans-serif;color:#454545;"
            />
          </ng-template>
        </rais-table>
      </div>
    `,
  }),
};

export const RememberedColumnWidths: Story = {
  name: 'Remembered Column Widths',
  render: () => ({
    props: { columns: REPORT_COLUMNS, rows: REPORTS.slice(0, 8) },
    template: `
      <div style="padding:32px;background:#F0F2F5;">
        <p style="font:14px/1.4 'Figtree',sans-serif;color:#606060;margin:0 0 16px;">
          Resize a column, then reload the page: the widths come back from the browser's storage.
        </p>
        <rais-table
          ariaLabel="Production reports"
          [columns]="columns"
          [rows]="rows"
          rowKey="id"
          persistWidthsKey="storybook-production-reports"
        >${DATA_TABLE_TEMPLATES}</rais-table>
      </div>
    `,
  }),
};

export const ScrollInsideTable: Story = {
  name: 'Scroll Inside Table',
  render: () => ({
    props: { columns: REPORT_COLUMNS, rows: REPORTS },
    template: `
      <div style="padding:32px;background:#F0F2F5;">
        <rais-table ariaLabel="Production reports" [columns]="columns" [rows]="rows" rowKey="id" [maxHeight]="420">
          ${DATA_TABLE_TEMPLATES}
        </rais-table>
      </div>
    `,
  }),
};

export const DataLoading: Story = {
  name: 'Data Loading',
  render: () => ({
    props: { columns: REPORT_COLUMNS },
    template: `
      <div style="padding:32px;background:#F0F2F5;">
        <rais-table ariaLabel="Production reports" [columns]="columns" [rows]="[]" [loading]="true" [skeletonRowCount]="6"></rais-table>
      </div>
    `,
  }),
};

export const DataEmpty: Story = {
  name: 'Data Empty',
  render: () => ({
    props: { columns: REPORT_COLUMNS },
    template: `
      <div style="padding:32px;background:#F0F2F5;">
        <rais-table
          ariaLabel="Production reports"
          [columns]="columns"
          [rows]="[]"
          emptyTitle="No Reports"
          emptyMessage="Upload a production report to see it here."
        ></rais-table>
      </div>
    `,
  }),
};
