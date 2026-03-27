# Reusable Features Guide — Restaurant Reservation App

This folder contains production-tested, reusable utilities extracted from the Invitees system.
Each file is self-contained and ready to drop into a React + TypeScript + TailwindCSS project.

## What's Included

| # | Feature | File(s) | Dependencies |
|---|---------|---------|--------------|
| 1 | **Excel Export** with logos, styling, auto-fit columns | `utils/exportHelpers.ts` | `exceljs`, `papaparse`, `date-fns` |
| 2 | **PDF Export** with Arabic/RTL, Unicode, logos on every page | `utils/exportUtils.ts` | `jspdf`, `jspdf-autotable`, `arabic-reshaper` |
| 3 | **CSV Export** with proper Unicode BOM | `utils/exportHelpers.ts` | `papaparse`, `date-fns` |
| 4 | **Phone Input** with country codes, validation, per-country patterns | `components/PhoneInput.tsx` | `lucide-react` |
| 5 | **Phone & Form Validators** (email, phone, password, date range) | `utils/validators.ts` | — |
| 6 | **Table Pagination** with page size selector, mobile-friendly | `components/TablePagination.tsx` | `lucide-react` |
| 7 | **Sortable Column Headers** with toggle + generic sort utility | `components/SortableColumnHeader.tsx` | `lucide-react` |
| 8 | **Date/Time Formatters** with timezone support, configurable 12/24h | `utils/formatters.ts` | `date-fns` |
| 9 | **Clipboard Copy & Print** utilities | `utils/exportHelpers.ts` | — |
| 10 | **Arabic Font Setup** for PDF (Amiri + Noto Sans) | `fonts/` folder | — |
| 11 | **Bulk Import** — Upload Excel/CSV to import contacts in bulk | `components/BulkImportModal.tsx`, `services/importAPI.ts` | `lucide-react`, `react-hot-toast`, `axios` |
| 12 | **Bulk Import Backend** — Flask routes + service + phone utils | `backend/import_routes.py`, `backend/import_service.py`, `backend/phone_utils.py` | `flask`, `pandas`, `openpyxl` |

## Quick Start

```bash
# Install all needed dependencies (frontend)
npm install exceljs papaparse jspdf jspdf-autotable arabic-reshaper date-fns lucide-react react-hot-toast axios
npm install -D @types/papaparse

# Backend dependencies (Python)
pip install flask flask-login pandas openpyxl werkzeug sqlalchemy
```

Then copy the files you need from this guide folder into your project's `src/` directory.

## File Structure (recommended)

```
src/
├── components/
│   ├── common/
│   │   ├── PhoneInput.tsx
│   │   ├── TablePagination.tsx
│   │   └── SortableColumnHeader.tsx
│   └── BulkImportModal.tsx       # Bulk import modals (user + admin)
├── services/
│   └── importAPI.ts              # Import API calls + downloadRejectedCSV
├── utils/
│   ├── exportHelpers.ts          # Excel + CSV + clipboard + print
│   ├── exportUtils.ts            # PDF with Unicode/Arabic support
│   ├── validators.ts             # Email, phone, password validators
│   ├── formatters.ts             # Date/time formatting
│   └── logoData.ts               # Your base64-encoded logo
├── fonts/
│   ├── index.ts                  # Font barrel exports
│   ├── AmiriRegular.ts           # Arabic font (base64)
│   └── NotoSansRegular.ts        # Unicode font (base64)

# Backend (Flask / Python):
app/
├── routes/
│   └── import_routes.py          # Blueprint with 4 endpoints
├── services/
│   └── import_service.py         # Import logic + template generation
└── utils/
    └── phone.py                  # Phone cleaning & validation
```

## Integration Examples

See `INTEGRATION_EXAMPLES.md` for full working examples of:
- Export button bar with CSV/Excel/PDF
- Sortable + paginated reservation table
- Phone input in a reservation form
- Grouped export (reservations by date with totals)

## Bulk Import Guide

See `BULK_IMPORT.md` for the complete bulk import integration guide:
- Backend: Flask routes, import service, phone utils
- Frontend: Import API service, drag & drop modal components
- Two modes: regular user (group-scoped) and admin (application-wide)
- Template generation, phone validation, deduplication, error handling
- Auto-download of rejected rows as CSV
