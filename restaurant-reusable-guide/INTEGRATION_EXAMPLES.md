# Integration Examples — Restaurant Reservation App

Complete working examples showing how to wire all the reusable utilities together.

---

## 1. Export Button Bar (CSV / Excel / PDF / Copy / Print)

Drop this into any page that has tabular data to export.

```tsx
// components/ExportBar.tsx
import { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Copy, Printer } from 'lucide-react';
import { exportToCSV, exportToExcel, exportToPDF, copyToClipboard, printTable } from '../utils/exportHelpers';
import { logoBase64 } from '../utils/logoData';
import toast from 'react-hot-toast';

interface ExportBarProps {
  data: Record<string, any>[];
  filenamePrefix: string;   // e.g. 'Reservations'
  title: string;             // PDF title
}

export default function ExportBar({ data, filenamePrefix, title }: ExportBarProps) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async (format: 'csv' | 'excel' | 'pdf' | 'copy' | 'print') => {
    if (data.length === 0) {
      toast.error('No data to export');
      return;
    }
    setExporting(true);
    try {
      switch (format) {
        case 'csv':
          exportToCSV(data, filenamePrefix);
          toast.success('CSV downloaded');
          break;
        case 'excel':
          await exportToExcel(data, filenamePrefix, title, '', {
            logoLeft: logoBase64 || null,
          });
          toast.success('Excel downloaded');
          break;
        case 'pdf':
          exportToPDF(data, filenamePrefix, title, 'landscape', {
            logoLeft: logoBase64 || null,
          });
          toast.success('PDF downloaded');
          break;
        case 'copy':
          copyToClipboard(data);
          toast.success('Copied to clipboard');
          break;
        case 'print':
          printTable();
          break;
      }
    } catch (err: any) {
      toast.error(err.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button onClick={() => handleExport('csv')} disabled={exporting}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
        <FileText className="w-4 h-4" /> CSV
      </button>
      <button onClick={() => handleExport('excel')} disabled={exporting}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
        <FileSpreadsheet className="w-4 h-4" /> Excel
      </button>
      <button onClick={() => handleExport('pdf')} disabled={exporting}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50">
        <Download className="w-4 h-4" /> PDF
      </button>
      <button onClick={() => handleExport('copy')} disabled={exporting}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50">
        <Copy className="w-4 h-4" /> Copy
      </button>
      <button onClick={() => handleExport('print')}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-gray-600 text-white rounded-lg hover:bg-gray-700">
        <Printer className="w-4 h-4" /> Print
      </button>
    </div>
  );
}
```

---

## 2. Sortable + Paginated Reservation Table

Full example of a reservation list with column sorting, pagination, and export.

```tsx
// pages/Reservations.tsx
import { useState, useMemo } from 'react';
import SortableColumnHeader, {
  applySorting, handleSortToggle, SortDirection
} from '../components/common/SortableColumnHeader';
import TablePagination from '../components/common/TablePagination';
import ExportBar from '../components/ExportBar';
import { formatDateTimeLocal, getStatusColor, formatStatus } from '../utils/formatters';

interface Reservation {
  id: number;
  guest_name: string;
  phone: string;
  party_size: number;
  reservation_date: string;
  status: string;
  table_number: string;
  notes: string;
}

export default function ReservationsPage() {
  // Data state (replace with your API fetch)
  const [reservations, setReservations] = useState<Reservation[]>([]);

  // Sort state
  const [sortField, setSortField] = useState<string | null>('reservation_date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  // Sort handler
  const onSort = (field: string) => {
    handleSortToggle(field, sortField, sortDirection, setSortField, setSortDirection);
    setCurrentPage(1); // Reset to first page on sort change
  };

  // Sorted + paginated data
  const sorted = useMemo(
    () => applySorting(reservations, sortField, sortDirection),
    [reservations, sortField, sortDirection]
  );
  const paginated = useMemo(
    () => sorted.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [sorted, currentPage, itemsPerPage]
  );

  // Export data (formatted for export files)
  const exportData = sorted.map(r => ({
    'Guest Name': r.guest_name,
    'Phone': r.phone,
    'Party Size': r.party_size,
    'Date & Time': formatDateTimeLocal(r.reservation_date),
    'Table': r.table_number,
    'Status': formatStatus(r.status),
    'Notes': r.notes || '',
  }));

  return (
    <div className="space-y-4">
      {/* Header + Export */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Reservations</h1>
        <ExportBar data={exportData} filenamePrefix="Reservations" title="Restaurant Reservations" />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-100 dark:bg-gray-800">
            <tr>
              <SortableColumnHeader field="guest_name" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>
                Guest
              </SortableColumnHeader>
              <SortableColumnHeader field="phone" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>
                Phone
              </SortableColumnHeader>
              <SortableColumnHeader field="party_size" sortField={sortField} sortDirection={sortDirection} onSort={onSort} align="center">
                Party Size
              </SortableColumnHeader>
              <SortableColumnHeader field="reservation_date" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>
                Date & Time
              </SortableColumnHeader>
              <SortableColumnHeader field="table_number" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>
                Table
              </SortableColumnHeader>
              <SortableColumnHeader field="status" sortField={sortField} sortDirection={sortDirection} onSort={onSort}>
                Status
              </SortableColumnHeader>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
            {paginated.map((r) => (
              <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                <td className="px-4 py-3 text-sm font-medium">{r.guest_name}</td>
                <td className="px-4 py-3 text-sm">{r.phone}</td>
                <td className="px-4 py-3 text-sm text-center">{r.party_size}</td>
                <td className="px-4 py-3 text-sm">{formatDateTimeLocal(r.reservation_date)}</td>
                <td className="px-4 py-3 text-sm">{r.table_number}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(r.status)}`}>
                    {formatStatus(r.status)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        <TablePagination
          currentPage={currentPage}
          totalItems={sorted.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={(n) => { setItemsPerPage(n); setCurrentPage(1); }}
        />
      </div>
    </div>
  );
}
```

---

## 3. Reservation Form with Phone Input + Validation

```tsx
// components/ReservationForm.tsx
import { useState } from 'react';
import PhoneInput from '../components/common/PhoneInput';
import { validatePhoneNumber, isValidEmail, isValidReservationDate, isValidGuestCount } from '../utils/validators';
import toast from 'react-hot-toast';

interface ReservationFormData {
  guest_name: string;
  email: string;
  phone: string;
  party_size: number;
  reservation_date: string;
  reservation_time: string;
  special_requests: string;
}

export default function ReservationForm({ onSubmit }: { onSubmit: (data: ReservationFormData) => void }) {
  const [formData, setFormData] = useState<ReservationFormData>({
    guest_name: '', email: '', phone: '', party_size: 2,
    reservation_date: '', reservation_time: '', special_requests: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!formData.guest_name.trim()) errs.guest_name = 'Guest name is required';
    if (formData.email && !isValidEmail(formData.email)) errs.email = 'Invalid email format';

    if (!formData.phone) {
      errs.phone = 'Phone is required';
    } else {
      const phoneResult = validatePhoneNumber(formData.phone);
      if (!phoneResult.valid) errs.phone = phoneResult.message || 'Invalid phone';
    }

    if (!isValidGuestCount(formData.party_size, 20)) {
      errs.party_size = 'Party size must be 1-20';
    }

    if (!formData.reservation_date) {
      errs.reservation_date = 'Date is required';
    } else {
      const dateResult = isValidReservationDate(formData.reservation_date);
      if (!dateResult.valid) errs.reservation_date = dateResult.message!;
    }

    if (!formData.reservation_time) errs.reservation_time = 'Time is required';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(formData);
    toast.success('Reservation created!');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
      {/* Guest Name */}
      <div>
        <label className="block text-sm font-medium mb-1">Guest Name *</label>
        <input
          type="text"
          value={formData.guest_name}
          onChange={(e) => setFormData({ ...formData, guest_name: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg dark:bg-gray-800 dark:border-gray-600"
        />
        {errors.guest_name && <p className="mt-1 text-sm text-red-500">{errors.guest_name}</p>}
      </div>

      {/* Email (optional) */}
      <div>
        <label className="block text-sm font-medium mb-1">Email</label>
        <input
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg dark:bg-gray-800 dark:border-gray-600"
        />
        {errors.email && <p className="mt-1 text-sm text-red-500">{errors.email}</p>}
      </div>

      {/* Phone (with country code picker) */}
      <div>
        <label className="block text-sm font-medium mb-1">Phone *</label>
        <PhoneInput
          value={formData.phone}
          onChange={(val) => setFormData({ ...formData, phone: val })}
          error={errors.phone}
          required
        />
      </div>

      {/* Party Size */}
      <div>
        <label className="block text-sm font-medium mb-1">Party Size *</label>
        <input
          type="number"
          min={1} max={20}
          value={formData.party_size}
          onChange={(e) => setFormData({ ...formData, party_size: parseInt(e.target.value) || 1 })}
          className="w-full px-3 py-2 border rounded-lg dark:bg-gray-800 dark:border-gray-600"
        />
        {errors.party_size && <p className="mt-1 text-sm text-red-500">{errors.party_size}</p>}
      </div>

      {/* Date + Time */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Date *</label>
          <input
            type="date"
            value={formData.reservation_date}
            onChange={(e) => setFormData({ ...formData, reservation_date: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg dark:bg-gray-800 dark:border-gray-600"
          />
          {errors.reservation_date && <p className="mt-1 text-sm text-red-500">{errors.reservation_date}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Time *</label>
          <input
            type="time"
            value={formData.reservation_time}
            onChange={(e) => setFormData({ ...formData, reservation_time: e.target.value })}
            className="w-full px-3 py-2 border rounded-lg dark:bg-gray-800 dark:border-gray-600"
          />
          {errors.reservation_time && <p className="mt-1 text-sm text-red-500">{errors.reservation_time}</p>}
        </div>
      </div>

      {/* Special Requests */}
      <div>
        <label className="block text-sm font-medium mb-1">Special Requests</label>
        <textarea
          value={formData.special_requests}
          onChange={(e) => setFormData({ ...formData, special_requests: e.target.value })}
          className="w-full px-3 py-2 border rounded-lg dark:bg-gray-800 dark:border-gray-600"
          rows={3}
        />
      </div>

      <button type="submit"
        className="w-full py-2.5 bg-primary text-white font-medium rounded-lg hover:bg-primary/90">
        Create Reservation
      </button>
    </form>
  );
}
```

---

## 4. Grouped Export — Reservations by Date with Totals

When exporting summary reports, group rows by date with event headers and totals (matching your UI grouping).

```tsx
// Example: getGroupedExportData()
interface ReservationSummary {
  date: string;
  items: { table_name: string; status: string; party_size: number }[];
  totals: { confirmed: number; pending: number; cancelled: number; total_guests: number };
}

function getGroupedExportData(grouped: Record<string, ReservationSummary>): Record<string, any>[] {
  const rows: Record<string, any>[] = [];
  const dates = Object.keys(grouped);

  dates.forEach((date, idx) => {
    const group = grouped[date];

    // Date header row (bold in Excel export)
    rows.push({
      'Date': group.date,
      'Table': '',
      'Status': `${group.totals.confirmed} Confirmed, ${group.totals.pending} Pending, ${group.totals.cancelled} Cancelled`,
      'Guests': group.totals.total_guests,
    });

    // Detail rows
    group.items.forEach(item => {
      rows.push({
        'Date': '',
        'Table': item.table_name,
        'Status': item.status === 'confirmed' ? 'Confirmed' :
                  item.status === 'pending' ? 'Pending' : 'Cancelled',
        'Guests': item.party_size,
      });
    });

    // Separator between date groups
    if (idx < dates.length - 1) {
      rows.push({ 'Date': '', 'Table': '', 'Status': '', 'Guests': '' });
    }
  });

  return rows;
}

// Then export:
// const data = getGroupedExportData(groupedReservations);
// exportToExcel(data, 'Daily_Summary', 'Reservations by Date');
// exportToPDF(data, 'Daily_Summary', 'Reservations by Date');
```

---

## 5. Arabic / RTL Content in Exports

No extra code needed — the PDF export utility handles this **automatically**:

1. **Detection**: `detectScripts()` scans all cell values for Arabic Unicode ranges
2. **Font selection**: Automatically switches to Amiri font for Arabic content
3. **Reshaping**: Uses `arabic-reshaper` to fix ligature forms (e.g., لا → ﻻ)
4. **Alignment**: Arabic cells are right-aligned automatically via `didParseCell` hook

### Example with Arabic guest names:

```tsx
const reservations = [
  { 'Guest': 'محمد أحمد', 'Phone': '201012345678', 'Party': 4, 'Status': 'Confirmed' },
  { 'Guest': 'John Smith', 'Phone': '15551234567', 'Party': 2, 'Status': 'Pending' },
  { 'Guest': 'فاطمة علي', 'Phone': '966501234567', 'Party': 6, 'Status': 'Confirmed' },
];

// This "just works" — Arabic names will render correctly with proper font and alignment
exportToPDF(reservations, 'Reservations', 'Daily Reservations');
```

---

## 6. Dependencies Summary

```json
{
  "dependencies": {
    "arabic-reshaper": "^1.1.0",
    "date-fns": "^3.0.6",
    "exceljs": "^4.4.0",
    "jspdf": "^2.5.1",
    "jspdf-autotable": "^3.8.2",
    "lucide-react": "^0.303.0",
    "papaparse": "^5.4.1",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-hot-toast": "^2.4.1",
    "react-router-dom": "^6.21.0",
    "tailwindcss": "3.3.6"
  },
  "devDependencies": {
    "@types/papaparse": "^5.3.14",
    "@types/react": "^18.2.43",
    "@types/react-dom": "^18.2.17",
    "typescript": "^5.2.2"
  }
}
```

---

## 7. Checklist for Integration

- [ ] Install dependencies (`npm install ...`)
- [ ] Copy `utils/` files into your `src/utils/`
- [ ] Copy `components/` files into your `src/components/common/`
- [ ] Copy font files from `frontend/src/fonts/` into your `src/fonts/`
- [ ] Generate your restaurant's logo as base64 and paste into `utils/logoData.ts`
- [ ] Update `RESTAURANT_TIMEZONE` in `utils/formatters.ts` to your timezone
- [ ] Import and use components in your pages (see examples above)
- [ ] Test Arabic export with sample Arabic text
- [ ] Test Excel export has logo in top row
- [ ] Test PDF export has logo on every page
