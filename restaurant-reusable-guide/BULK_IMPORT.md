# Bulk Import — Integration Guide

Complete guide for adding bulk contact/reservation import to your restaurant app.  
Supports **two modes**: regular user (group-scoped) and admin (application-wide).

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│  Frontend (React + TypeScript)                                  │
│                                                                 │
│  components/BulkImportModal.tsx                                 │
│    ├── BulkImportModal        — Regular user import modal       │
│    └── AdminBulkImportModal   — Admin-wide import modal         │
│                                                                 │
│  services/importAPI.ts                                          │
│    ├── importAPI.downloadTemplate()                             │
│    ├── importAPI.uploadContacts(file)                           │
│    ├── importAPI.downloadAdminTemplate()                        │
│    ├── importAPI.adminUploadContacts(file)                      │
│    └── downloadRejectedCSV(rows, prefix)                        │
├─────────────────────────────────────────────────────────────────┤
│  Backend (Flask / Python)                                       │
│                                                                 │
│  backend/import_routes.py                                       │
│    GET  /api/import/template        — Download .xlsx template   │
│    POST /api/import/contacts        — Upload & import           │
│    GET  /api/import/admin/template  — Download admin template   │
│    POST /api/import/admin/contacts  — Admin upload & import     │
│                                                                 │
│  backend/import_service.py                                      │
│    ├── ImportService.import_contacts_from_file()                │
│    ├── ImportService.admin_import_contacts_from_file()          │
│    ├── ImportService.generate_template()                        │
│    └── ImportService.generate_admin_template()                  │
│                                                                 │
│  backend/phone_utils.py                                         │
│    ├── clean_phone()       — Normalize raw phone to digits      │
│    ├── validate_phone()    — Validate cleaned phone             │
│    └── normalize_and_validate()  — Combined clean + validate    │
└─────────────────────────────────────────────────────────────────┘
```

---

## Dependencies

### Backend (Python)
```bash
pip install flask flask-login pandas openpyxl werkzeug sqlalchemy
```

### Frontend (npm)
```bash
npm install axios lucide-react react-hot-toast
```

---

## Step-by-Step Integration

### 1. Backend Setup

#### a) Copy files into your Flask app:
```
your-app/
├── app/
│   ├── routes/
│   │   └── import_routes.py    ← from backend/import_routes.py
│   ├── services/
│   │   └── import_service.py   ← from backend/import_service.py
│   └── utils/
│       └── phone.py            ← from backend/phone_utils.py
```

#### b) Register the blueprint in your Flask app factory:
```python
# app/__init__.py
from app.routes.import_routes import import_bp
app.register_blueprint(import_bp)
```

#### c) Adapt the models:
Replace model imports in `import_service.py` with your own:

| Original Model     | Replace With (example)      |
|--------------------|-----------------------------|
| `Invitee`          | `Guest` or `Reservation`    |
| `User`             | Your user model             |
| `Inviter`          | `Staff` or `Server`         |
| `InviterGroup`     | `Branch` or `Department`    |
| `Category`         | `GuestCategory` or `VIPLevel` |
| `AuditLog`         | Your audit/logging model    |

#### d) Adapt required columns:
In `import_service.py`, change the `required_columns` list:
```python
# Original (invitees app):
required_columns = ['name', 'phone', 'inviter']

# Restaurant example:
required_columns = ['guest_name', 'phone', 'party_size']
```

#### e) Adapt phone normalization:
In `phone_utils.py`, update the local→international conversion for your country:
```python
# Current: Egyptian local → international
if cleaned.startswith('0') and len(cleaned) == 11 and cleaned[1] == '1':
    cleaned = '2' + cleaned  # Egypt country code

# Saudi Arabia example:
if cleaned.startswith('0') and len(cleaned) == 10:
    cleaned = '966' + cleaned[1:]  # Saudi country code
```

---

### 2. Frontend Setup

#### a) Copy files:
```
src/
├── services/
│   └── importAPI.ts              ← from services/importAPI.ts
├── components/
│   └── BulkImportModal.tsx       ← from components/BulkImportModal.tsx
```

#### b) Update the API base import:
In `importAPI.ts`, replace the axios import with your own:
```typescript
// Replace this:
import api from './api';

// With your own axios instance:
import api from '@/lib/axios';
// or: import axios from 'axios'; const api = axios.create({ baseURL: '/api' });
```

#### c) Add the ImportResult type (if not using importAPI.ts):
```typescript
export interface ImportResult {
  message: string;
  total_rows: number;
  successful: number;
  skipped: number;
  failed: number;
  errors: string[];
  rejected_rows?: Record<string, string>[];
}
```

---

### 3. Using the Components

#### Regular user import button + modal:
```tsx
import { useState } from 'react';
import { Upload } from 'lucide-react';
import { BulkImportModal } from '@/components/BulkImportModal';

function ContactsPage() {
  const [showImport, setShowImport] = useState(false);

  return (
    <>
      <button onClick={() => setShowImport(true)}>
        <Upload className="w-4 h-4" /> Import Contacts
      </button>

      {showImport && (
        <BulkImportModal
          onClose={() => setShowImport(false)}
          onSuccess={() => {
            setShowImport(false);
            fetchContacts(); // refresh your data
          }}
        />
      )}
    </>
  );
}
```

#### Admin import (conditional on role):
```tsx
import { AdminBulkImportModal } from '@/components/BulkImportModal';

// Only show for admin users:
{user.role === 'admin' && (
  <button onClick={() => setShowAdminImport(true)}>
    Admin Import
  </button>
)}

{showAdminImport && (
  <AdminBulkImportModal
    onClose={() => setShowAdminImport(false)}
    onSuccess={() => {
      setShowAdminImport(false);
      fetchContacts();
    }}
  />
)}
```

---

## How It Works

### User Flow
1. User clicks **"Import Contacts"** button
2. Modal opens with two steps:
   - **Step 1**: Download .xlsx template (styled with instructions + sample data)
   - **Step 2**: Upload filled file (drag & drop or click to browse)
3. User clicks **"Import Contacts"** button in modal
4. Backend processes each row:
   - Validates required fields (name, phone, etc.)
   - Cleans & validates phone numbers
   - Deduplicates by phone within group
   - Creates new contacts or updates existing ones
   - Auto-creates new inviters/staff if not found
5. Frontend shows categorized toast messages:
   - ✅ `45 contact(s) imported successfully`
   - ✅ `3 existing contact(s) updated`
   - ℹ️ `2 contact(s) already exist (no changes)`
   - ❌ `1 skipped: Invalid phone format`
6. If any rows were rejected, a CSV is auto-downloaded with rejection reasons

### Admin Flow
Same as above, but:
- Template includes an extra **Inviter_Group** column
- Each row specifies which group the contact belongs to
- Groups must already exist; inviters are auto-created within the group
- Contacts from different groups can be mixed in one file

---

## Template Structure

### Regular Template
| Name | Email | Phone | Secondary_Phone | Inviter | Category | Allowed_Guests | Position | Company | Unit_Number |
|------|-------|-------|-----------------|---------|----------|----------------|----------|---------|-------------|
| Ahmed | ahmed@ex.com | 201012345678 | | Ali Hassan | VIP | 2 | CEO | Tech Co | 100B |

### Admin Template
| Inviter_Group | Name | Email | Phone | Secondary_Phone | Inviter | Category | Allowed_Guests | Position | Company | Unit_Number |
|---------------|------|-------|-------|-----------------|---------|----------|----------------|----------|---------|-------------|
| Marketing | Ahmed | ahmed@ex.com | 201012345678 | | Ali | VIP | 2 | CEO | Tech Co | 100B |

---

## Error Handling

The backend returns per-row errors categorized by type:

| Error Type | Example Message |
|------------|-----------------|
| Missing fields | `Row 5: Missing required field (name, phone, or inviter)` |
| Invalid phone | `Row 8: Invalid phone format: Phone must be 7-15 digits, got 3` |
| Duplicate (no change) | `Row 12: Contact with phone '201012345678' already exists (no changes)` |
| Updated existing | `Row 15: Updated existing contact '201012345678' (name, email)` |
| Group not found (admin) | `Row 3: Group 'Marketing' not found. Please create it first.` |
| Category not found | `Row 7: Category 'Gold' not found, imported without category.` |

Rejected rows are collected and auto-downloaded as a CSV file with a `Rejection Reason` column.

---

## Phone Validation

The `phone_utils.py` module handles:
- **Excel quirks**: scientific notation (`2.01E+11`), float suffix (`.0`)
- **International prefixes**: strips `+` and leading `00`
- **Local format conversion**: Egyptian `01XXXXXXXXX` → `201XXXXXXXXX`
- **Validation**: 7-15 digits, starts with 1-9 (valid country code)

---

## Checklist

- [ ] Backend: Copy `import_routes.py`, `import_service.py`, `phone_utils.py`
- [ ] Backend: Register `import_bp` blueprint
- [ ] Backend: Adapt model imports to your schema
- [ ] Backend: Adjust `required_columns` for your domain
- [ ] Backend: Update phone local→international format for your country
- [ ] Frontend: Copy `importAPI.ts`, `BulkImportModal.tsx`
- [ ] Frontend: Update API base import in `importAPI.ts`
- [ ] Frontend: Add import buttons to your contacts/reservations page
- [ ] Frontend: Wire `onSuccess` callback to refresh data after import
- [ ] Test: Download template, fill with sample data, upload and verify
- [ ] Test: Verify duplicate detection (same phone → update or skip)
- [ ] Test: Verify rejected rows CSV download
- [ ] Test: Verify admin import with multiple groups
