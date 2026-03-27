"""
Import Service — Core logic for bulk importing contacts from Excel/CSV files.

═══════════════════════════════════════════════════════════════════════════
DEPENDENCIES (Python / pip):
  pip install pandas openpyxl flask sqlalchemy

═══════════════════════════════════════════════════════════════════════════
FEATURES:
  - Reads .xlsx, .xls, and .csv files via pandas
  - Normalizes column headers (strip, lowercase, underscores)
  - Validates required fields per row (name, phone, etc.)
  - Cleans & validates phone numbers (digits-only, international format)
  - Deduplicates by phone within a group (updates existing, skips unchanged)
  - Auto-creates new "inviters" / staff if not found in the group
  - Returns detailed per-row error messages + rejected_rows for CSV download
  - Uses DB savepoints so one bad row doesn't rollback the whole batch
  - Generates styled .xlsx templates with Instructions + Template sheets

═══════════════════════════════════════════════════════════════════════════
EXPORTS (class methods):
  - ImportService.import_contacts_from_file(filepath, user_id)      → dict
  - ImportService.admin_import_contacts_from_file(filepath, user_id) → dict
  - ImportService.generate_template()                                → str (file path)
  - ImportService.generate_admin_template()                          → str (file path)

═══════════════════════════════════════════════════════════════════════════
ADAPTATION FOR RESTAURANT APP:
  1. Replace model imports (Invitee, User, Inviter, InviterGroup, Category,
     AuditLog, EventInvitee) with your own models (Reservation, Guest,
     Staff, Branch, etc.)
  2. Adjust required_columns for your domain:
     Original: ['name', 'email', 'phone', 'inviter']
     Restaurant example: ['guest_name', 'phone', 'party_size', 'reservation_date']
  3. Replace phone validation import with your own (see phone_utils.py)
  4. Adjust template headers & sample data to match your schema
  5. Replace `inviter_group_id` logic with your equivalent (e.g., branch_id)

═══════════════════════════════════════════════════════════════════════════
"""
import pandas as pd
import re
from flask import request
from app import db
from app.models.invitee import Invitee
from app.models.user import User
from app.models.audit_log import AuditLog
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
import os


class ImportService:
    """Service for bulk importing contacts"""

    # ─────────────────────────────────────────────────────────
    # Validators
    # ─────────────────────────────────────────────────────────
    @staticmethod
    def validate_email(email):
        """Validate email format"""
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        return re.match(pattern, str(email)) is not None

    @staticmethod
    def validate_phone(phone):
        """Validate phone format. Delegates to shared phone utility."""
        from app.utils.phone import validate_phone
        is_valid, _ = validate_phone(str(phone))
        return is_valid

    # ─────────────────────────────────────────────────────────
    # Regular user import (scoped to user's group)
    # ─────────────────────────────────────────────────────────
    @staticmethod
    def import_contacts_from_file(filepath, user_id):
        """
        Import contacts from Excel or CSV file.
        Contacts are scoped to the importing user's group.

        Required columns: name, phone, inviter  (+ email if email_required=true)
        Optional columns: secondary_phone, category, allowed_guests, position,
                          company, unit_number

        Returns:
          {
            'total_rows': int,
            'successful': int,
            'skipped': int,
            'failed': int,
            'errors': list[str],
            'rejected_rows': list[dict]
          }
        """
        # Read file
        if filepath.endswith('.csv'):
            df = pd.read_csv(filepath)
        else:
            df = pd.read_excel(filepath)

        # Normalize column names
        df.columns = df.columns.str.strip().str.lower().str.replace(' ', '_')

        # ── Check if email is required (configurable setting) ──
        # Adapt this to your settings model or hardcode True/False
        from app.models.export_setting import ExportSetting
        email_req_setting = ExportSetting.get_setting('email_required')
        email_is_required = (email_req_setting.setting_value if email_req_setting else 'true') == 'true'

        # Validate required columns
        required_columns = ['name', 'phone', 'inviter']
        if email_is_required:
            required_columns.insert(1, 'email')
        missing_columns = [col for col in required_columns if col not in df.columns]

        # Try alternative column name patterns
        if missing_columns:
            for col in list(missing_columns):
                if col == 'inviter' and 'inviter_name' in df.columns:
                    df.rename(columns={'inviter_name': 'inviter'}, inplace=True)
                    missing_columns.remove(col)
            missing_columns = [col for col in required_columns if col not in df.columns]

        if missing_columns:
            headers_hint = 'Name, Email, Phone, Inviter' if email_is_required else 'Name, Phone, Inviter'
            raise ValueError(
                f"Missing required columns: {', '.join(missing_columns)}. "
                f"Please make sure the first row contains headers: {headers_hint}."
            )

        user = User.query.get(user_id)
        if not user:
            raise ValueError("User not found")

        # Process rows
        total_rows = len(df)
        successful = 0
        skipped = 0
        failed = 0
        errors = []
        rejected_rows = []

        from app.models.inviter import Inviter
        for index, row in df.iterrows():
            sp = db.session.begin_nested()  # savepoint per row
            try:
                # Extract fields
                name = str(row['name']).strip() if pd.notna(row['name']) else None
                email = str(row['email']).strip().lower() if 'email' in row and pd.notna(row.get('email')) else None
                from app.utils.phone import clean_phone
                raw_phone = str(row['phone']).strip() if pd.notna(row['phone']) else None
                phone = clean_phone(raw_phone)
                inviter_name = str(row['inviter']).strip() if pd.notna(row['inviter']) else None
                raw_secondary_phone = str(row['secondary_phone']).strip() if 'secondary_phone' in row and pd.notna(row.get('secondary_phone')) else None
                secondary_phone = clean_phone(raw_secondary_phone) if raw_secondary_phone else None
                category_name = str(row['category']).strip() if 'category' in row and pd.notna(row['category']) else None
                category_id = None
                from app.models.category import Category
                if category_name:
                    category_obj = Category.query.filter_by(name=category_name).first()
                    if category_obj:
                        category_id = category_obj.id
                    else:
                        errors.append(f"Row {index + 2}: Category '{category_name}' not found, imported without category.")
                allowed_guests = int(row['allowed_guests']) if 'allowed_guests' in row and pd.notna(row['allowed_guests']) else None
                position = str(row['position']).strip() if 'position' in row and pd.notna(row['position']) else None
                company = str(row['company']).strip() if 'company' in row and pd.notna(row['company']) else None
                unit_number = str(row['unit_number']).strip() if 'unit_number' in row and pd.notna(row.get('unit_number')) else None

                # Validate mandatory fields
                mandatory_missing = not name or not phone or not inviter_name
                if email_is_required and not email:
                    mandatory_missing = True
                if mandatory_missing:
                    reason = "Missing required field (name, email, phone, or inviter)" if email_is_required else "Missing required field (name, phone, or inviter)"
                    skipped += 1
                    errors.append(f"Row {index + 2}: {reason}")
                    rejected_rows.append({**{col: (str(row[col]) if pd.notna(row[col]) else '') for col in df.columns}, 'reason': reason})
                    continue

                # Generate placeholder email if not provided and not required
                if not email:
                    email = f'noemail.{phone}@placeholder.local'

                # Validate phone format
                from app.utils.phone import validate_phone as _validate_phone
                phone_valid, phone_error = _validate_phone(phone)
                if not phone_valid:
                    skipped += 1
                    reason = f"Invalid phone format: {phone_error}"
                    errors.append(f"Row {index + 2}: {reason}")
                    rejected_rows.append({**{col: (str(row[col]) if pd.notna(row[col]) else '') for col in df.columns}, 'reason': reason})
                    continue

                # Find inviter by name in user's group, create if not found
                inviter_obj = Inviter.query.filter_by(
                    name=inviter_name,
                    inviter_group_id=user.inviter_group_id
                ).first()
                if not inviter_obj:
                    inviter_obj = Inviter(
                        name=inviter_name,
                        inviter_group_id=user.inviter_group_id,
                        is_active=True
                    )
                    db.session.add(inviter_obj)
                    db.session.flush()

                inviter_id = inviter_obj.id

                # Check if contact already exists by phone within this group
                existing = Invitee.find_by_phone_in_group(phone, user.inviter_group_id)

                if existing:
                    # Update existing contact with new data
                    updated_fields = []
                    if name and existing.name != name:
                        existing.name = name; updated_fields.append('name')
                    if email and existing.email != email:
                        existing.email = email; updated_fields.append('email')
                    if position and existing.position != position:
                        existing.position = position; updated_fields.append('position')
                    if company and existing.company != company:
                        existing.company = company; updated_fields.append('company')
                    if category_id and existing.category_id != category_id:
                        existing.category_id = category_id; updated_fields.append('category')
                    if allowed_guests is not None and existing.plus_one != allowed_guests:
                        existing.plus_one = allowed_guests; updated_fields.append('plus_one')
                    if inviter_id and existing.inviter_id != inviter_id:
                        existing.inviter_id = inviter_id; updated_fields.append('inviter')
                    if secondary_phone and existing.secondary_phone != secondary_phone:
                        existing.secondary_phone = secondary_phone; updated_fields.append('secondary_phone')
                    if unit_number is not None and existing.unit_number != unit_number:
                        existing.unit_number = unit_number; updated_fields.append('unit_number')

                    if updated_fields:
                        sp.commit()
                        successful += 1
                        errors.append(f"Row {index + 2}: Updated existing contact '{phone}' ({', '.join(updated_fields)})")
                    else:
                        sp.commit()
                        skipped += 1
                        reason = f"Contact with phone '{phone}' already exists (no changes)"
                        errors.append(f"Row {index + 2}: {reason}")
                        rejected_rows.append({**{col: (str(row[col]) if pd.notna(row[col]) else '') for col in df.columns}, 'reason': reason})
                    continue

                # Create new contact
                invitee = Invitee(
                    name=name, email=email, phone=phone,
                    secondary_phone=secondary_phone,
                    position=position, company=company,
                    unit_number=unit_number,
                    category_id=category_id,
                    plus_one=allowed_guests,
                    inviter_group_id=user.inviter_group_id,
                    inviter_id=inviter_id
                )
                db.session.add(invitee)
                sp.commit()
                successful += 1

            except Exception as e:
                sp.rollback()
                failed += 1
                reason = str(e)
                errors.append(f"Row {index + 2}: {reason}")
                try:
                    rejected_rows.append({**{col: (str(row[col]) if pd.notna(row[col]) else '') for col in df.columns}, 'reason': reason})
                except:
                    pass

        # Commit all
        try:
            db.session.commit()
            AuditLog.log(
                user_id=user_id,
                action='bulk_import_contacts',
                table_name='invitees',
                new_value=f'Imported {successful} contacts, {skipped} skipped, {failed} failed',
                ip_address=request.remote_addr if request else None
            )
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            raise Exception(f"Database error during import: {str(e)}")

        return {
            'total_rows': total_rows,
            'successful': successful,
            'skipped': skipped,
            'failed': failed,
            'errors': errors,
            'rejected_rows': rejected_rows
        }

    # ─────────────────────────────────────────────────────────
    # Admin import (application-wide, each row specifies group)
    # ─────────────────────────────────────────────────────────
    @staticmethod
    def admin_import_contacts_from_file(filepath, user_id):
        """
        Admin bulk import: application-wide.
        Same logic as group-scoped import but each row specifies its group.
        Groups must already exist. Inviters auto-created within the group.

        Additional required column: inviter_group
        """
        if filepath.endswith('.csv'):
            df = pd.read_csv(filepath)
        else:
            df = pd.read_excel(filepath)

        df.columns = df.columns.str.strip().str.lower().str.replace(' ', '_')

        from app.models.export_setting import ExportSetting
        email_req_setting = ExportSetting.get_setting('email_required')
        email_is_required = (email_req_setting.setting_value if email_req_setting else 'true') == 'true'

        required_columns = ['inviter_group', 'name', 'phone', 'inviter']
        if email_is_required:
            required_columns.insert(2, 'email')
        missing_columns = [col for col in required_columns if col not in df.columns]

        if missing_columns:
            for col in list(missing_columns):
                if col == 'inviter_group':
                    for alt in ['inviter_group_name', 'group', 'group_name']:
                        if alt in df.columns:
                            df.rename(columns={alt: 'inviter_group'}, inplace=True)
                            missing_columns.remove(col)
                            break
                elif col == 'inviter' and 'inviter_name' in df.columns:
                    df.rename(columns={'inviter_name': 'inviter'}, inplace=True)
                    missing_columns.remove(col)
            missing_columns = [col for col in required_columns if col not in df.columns]

        if missing_columns:
            headers_hint = 'Inviter_Group, Name, Email, Phone, Inviter' if email_is_required else 'Inviter_Group, Name, Phone, Inviter'
            raise ValueError(
                f"Missing required columns: {', '.join(missing_columns)}. "
                f"Required headers: {headers_hint}."
            )

        user = User.query.get(user_id)
        if not user:
            raise ValueError("User not found")

        from app.models.inviter import Inviter
        from app.models.inviter_group import InviterGroup
        from app.models.category import Category

        total_rows = len(df)
        successful = 0
        skipped = 0
        failed = 0
        errors = []
        rejected_rows = []
        group_cache = {}
        inviter_cache = {}

        for index, row in df.iterrows():
            sp = db.session.begin_nested()
            try:
                group_name = str(row['inviter_group']).strip().strip('\u200b\ufeff\xa0') if pd.notna(row['inviter_group']) else None
                name = str(row['name']).strip() if pd.notna(row['name']) else None
                email = str(row['email']).strip().lower() if 'email' in row and pd.notna(row.get('email')) else None
                from app.utils.phone import clean_phone
                raw_phone = str(row['phone']).strip() if pd.notna(row['phone']) else None
                phone = clean_phone(raw_phone)
                inviter_name = str(row['inviter']).strip() if pd.notna(row['inviter']) else None
                raw_secondary_phone = str(row['secondary_phone']).strip() if 'secondary_phone' in row and pd.notna(row.get('secondary_phone')) else None
                secondary_phone = clean_phone(raw_secondary_phone) if raw_secondary_phone else None
                category_name = str(row['category']).strip() if 'category' in row and pd.notna(row['category']) else None
                category_id = None
                if category_name:
                    category_obj = Category.query.filter_by(name=category_name).first()
                    if category_obj:
                        category_id = category_obj.id
                    else:
                        errors.append(f"Row {index + 2}: Category '{category_name}' not found, imported without category.")
                allowed_guests = int(row['allowed_guests']) if 'allowed_guests' in row and pd.notna(row['allowed_guests']) else None
                position = str(row['position']).strip() if 'position' in row and pd.notna(row['position']) else None
                company = str(row['company']).strip() if 'company' in row and pd.notna(row['company']) else None
                unit_number = str(row['unit_number']).strip() if 'unit_number' in row and pd.notna(row.get('unit_number')) else None

                mandatory_missing = not group_name or not name or not phone or not inviter_name
                if email_is_required and not email:
                    mandatory_missing = True
                if mandatory_missing:
                    reason = "Missing required field" 
                    skipped += 1
                    errors.append(f"Row {index + 2}: {reason}")
                    rejected_rows.append({**{col: (str(row[col]) if pd.notna(row[col]) else '') for col in df.columns}, 'reason': reason})
                    continue

                if not email:
                    email = f'noemail.{phone}@placeholder.local'

                from app.utils.phone import validate_phone as _validate_phone
                phone_valid, phone_error = _validate_phone(phone)
                if not phone_valid:
                    skipped += 1
                    reason = f"Invalid phone format: {phone_error}"
                    errors.append(f"Row {index + 2}: {reason}")
                    rejected_rows.append({**{col: (str(row[col]) if pd.notna(row[col]) else '') for col in df.columns}, 'reason': reason})
                    continue

                # Lookup group (must already exist)
                if group_name not in group_cache:
                    group_cache[group_name] = InviterGroup.get_by_name(group_name)
                group_obj = group_cache[group_name]

                if not group_obj:
                    skipped += 1
                    reason = f"Group '{group_name}' not found. Please create it first."
                    errors.append(f"Row {index + 2}: {reason}")
                    rejected_rows.append({**{col: (str(row[col]) if pd.notna(row[col]) else '') for col in df.columns}, 'reason': reason})
                    continue

                group_id = group_obj.id

                # Find or create inviter within the group
                cache_key = (group_id, inviter_name)
                if cache_key not in inviter_cache:
                    inviter_obj = Inviter.query.filter_by(name=inviter_name, inviter_group_id=group_id).first()
                    if not inviter_obj:
                        inviter_obj = Inviter(name=inviter_name, inviter_group_id=group_id, is_active=True)
                        db.session.add(inviter_obj)
                        db.session.flush()
                    inviter_cache[cache_key] = inviter_obj
                inviter_obj = inviter_cache[cache_key]
                inviter_id = inviter_obj.id

                # Deduplicate by phone within group
                existing = Invitee.find_by_phone_in_group(phone, group_id)

                if existing:
                    updated_fields = []
                    if name and existing.name != name:
                        existing.name = name; updated_fields.append('name')
                    if email and existing.email != email:
                        existing.email = email; updated_fields.append('email')
                    if position and existing.position != position:
                        existing.position = position; updated_fields.append('position')
                    if company and existing.company != company:
                        existing.company = company; updated_fields.append('company')
                    if category_id and existing.category_id != category_id:
                        existing.category_id = category_id; updated_fields.append('category')
                    if allowed_guests is not None and existing.plus_one != allowed_guests:
                        existing.plus_one = allowed_guests; updated_fields.append('plus_one')
                    if inviter_id and existing.inviter_id != inviter_id:
                        existing.inviter_id = inviter_id; updated_fields.append('inviter')
                    if secondary_phone and existing.secondary_phone != secondary_phone:
                        existing.secondary_phone = secondary_phone; updated_fields.append('secondary_phone')
                    if unit_number is not None and existing.unit_number != unit_number:
                        existing.unit_number = unit_number; updated_fields.append('unit_number')

                    if updated_fields:
                        sp.commit()
                        successful += 1
                        errors.append(f"Row {index + 2}: Updated existing contact '{phone}' ({', '.join(updated_fields)})")
                    else:
                        sp.commit()
                        skipped += 1
                        reason = f"Contact with phone '{phone}' already exists (no changes)"
                        errors.append(f"Row {index + 2}: {reason}")
                        rejected_rows.append({**{col: (str(row[col]) if pd.notna(row[col]) else '') for col in df.columns}, 'reason': reason})
                    continue

                invitee = Invitee(
                    name=name, email=email, phone=phone,
                    secondary_phone=secondary_phone,
                    position=position, company=company,
                    unit_number=unit_number,
                    category_id=category_id,
                    plus_one=allowed_guests,
                    inviter_group_id=group_id,
                    inviter_id=inviter_id
                )
                db.session.add(invitee)
                sp.commit()
                successful += 1

            except Exception as e:
                sp.rollback()
                failed += 1
                reason = str(e)
                errors.append(f"Row {index + 2}: {reason}")
                try:
                    rejected_rows.append({**{col: (str(row[col]) if pd.notna(row[col]) else '') for col in df.columns}, 'reason': reason})
                except:
                    pass

        try:
            db.session.commit()
            AuditLog.log(
                user_id=user_id,
                action='bulk_import_contacts',
                table_name='invitees',
                new_value=f'Admin import: {successful} contacts, {skipped} skipped, {failed} failed',
                ip_address=request.remote_addr if request else None
            )
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            raise Exception(f"Database error during import: {str(e)}")

        return {
            'total_rows': total_rows,
            'successful': successful,
            'skipped': skipped,
            'failed': failed,
            'errors': errors,
            'rejected_rows': rejected_rows
        }

    # ─────────────────────────────────────────────────────────
    # Template generation: regular user
    # ─────────────────────────────────────────────────────────
    @staticmethod
    def generate_template():
        """Generate styled Excel template for contact import."""
        from app.models.export_setting import ExportSetting
        email_req_setting = ExportSetting.get_setting('email_required')
        email_is_required = (email_req_setting.setting_value if email_req_setting else 'true') == 'true'

        wb = Workbook()
        wb.remove(wb.active)

        # ── Instructions sheet ──
        ws = wb.create_sheet("Instructions", 0)
        ws['A1'] = "BULK IMPORT INSTRUCTIONS"
        ws['A1'].font = Font(bold=True, size=16, color="FFFFFF")
        ws['A1'].fill = PatternFill(start_color="3B82F6", end_color="3B82F6", fill_type="solid")
        ws['A1'].alignment = Alignment(horizontal="center")
        ws.merge_cells('A1:J1')

        instructions = [
            [],
            ["REQUIRED COLUMNS", "", "", "", "", "", "", "", "", ""],
            ["Column Name", "Required?", "Description", "Example"],
            ["Name", "YES", "Full name of the contact", "John Smith"],
            ["Email", "YES" if email_is_required else "NO",
             "Valid email address" if email_is_required else "Email (optional)", "john@example.com"],
            ["Phone", "YES", "Digits only, country code + number (7-15 digits)", "201012345678"],
            ["Inviter", "YES", "Name of inviter / staff member", "Ali Hassan"],
            [],
            ["OPTIONAL COLUMNS"],
            ["Column Name", "Required?", "Description", "Example"],
            ["Secondary_Phone", "NO", "Second phone number", "201198765432"],
            ["Category", "NO", "Contact category", "VIP"],
            ["Allowed_Guests", "NO", "Number of allowed guests", "2"],
            ["Position", "NO", "Job title", "Manager"],
            ["Company", "NO", "Company name", "ABC Corp"],
            ["Unit_Number", "NO", "Unit / apartment number", "100B"],
            [],
            ["IMPORTANT NOTES"],
            ["1. Do not change the column headers in the template"],
            ["2. Phone: digits only, no '+'. Country code + local number. 7-15 digits"],
            ["3. If a contact with the same phone exists, it will be updated"],
            ["4. Extra columns are safely ignored"],
            [],
            ["Go to the 'Template' sheet to start importing →"],
        ]

        for i, row_data in enumerate(instructions, start=1):
            for j, cell_value in enumerate(row_data, start=1):
                cell = ws.cell(row=i, column=j, value=cell_value)
                if i in (2, 9):
                    cell.font = Font(bold=True, color="FFFFFF")
                    cell.fill = PatternFill(start_color="10B981", end_color="10B981", fill_type="solid")
                elif i in (3, 10):
                    cell.font = Font(bold=True)
                    cell.fill = PatternFill(start_color="E5E7EB", end_color="E5E7EB", fill_type="solid")
                elif i == 18:
                    cell.font = Font(bold=True, color="FFFFFF")
                    cell.fill = PatternFill(start_color="EF4444", end_color="EF4444", fill_type="solid")

        for col in 'ABCDEFGHIJ':
            ws.column_dimensions[col].width = 20

        # ── Template sheet ──
        tpl = wb.create_sheet("Template", 1)
        headers = ["Name", "Email", "Phone", "Secondary_Phone", "Inviter",
                    "Category", "Allowed_Guests", "Position", "Company", "Unit_Number"]
        for col, header in enumerate(headers, start=1):
            cell = tpl.cell(row=1, column=col, value=header)
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(start_color="3B82F6", end_color="3B82F6", fill_type="solid")
            cell.alignment = Alignment(horizontal="center")

        sample_data = [
            ["Ahmed Hassan", "ahmed@example.com", "201012345678", "201198765432",
             "Ali Hassan", "VIP", 2, "CEO", "Tech Solutions", "100B"],
            ["Sarah Mohamed", "sarah@example.com", "201123456789", "",
             "Fatma Ali", "Regular", 1, "Director", "Creative Agency", ""],
        ]
        for row_idx, row_data in enumerate(sample_data, start=2):
            for col_idx, value in enumerate(row_data, start=1):
                tpl.cell(row=row_idx, column=col_idx, value=value)

        for col in 'ABCDEFGHIJ':
            tpl.column_dimensions[col].width = 20

        import tempfile
        template_path = os.path.join(tempfile.gettempdir(), 'contacts_import_template.xlsx')
        wb.save(template_path)
        return template_path

    # ─────────────────────────────────────────────────────────
    # Template generation: admin
    # ─────────────────────────────────────────────────────────
    @staticmethod
    def generate_admin_template():
        """Generate styled Excel template for admin-wide contact import.
        Includes Inviter_Group as a required column."""
        wb = Workbook()
        wb.remove(wb.active)

        ws = wb.create_sheet("Instructions", 0)
        ws['A1'] = "ADMIN BULK IMPORT INSTRUCTIONS"
        ws['A1'].font = Font(bold=True, size=16, color="FFFFFF")
        ws['A1'].fill = PatternFill(start_color="7C3AED", end_color="7C3AED", fill_type="solid")
        ws['A1'].alignment = Alignment(horizontal="center")
        ws.merge_cells('A1:K1')

        instructions = [
            [],
            ["REQUIRED COLUMNS"],
            ["Column Name", "Required?", "Description", "Example"],
            ["Inviter_Group", "YES", "Group name (must already exist)", "Marketing Team"],
            ["Name", "YES", "Full name", "John Smith"],
            ["Email", "YES", "Valid email", "john@example.com"],
            ["Phone", "YES", "Digits only, 7-15 digits", "201012345678"],
            ["Inviter", "YES", "Inviter name (auto-created if new)", "Ali Hassan"],
            [],
            ["OPTIONAL COLUMNS"],
            ["Column Name", "Required?", "Description", "Example"],
            ["Secondary_Phone", "NO", "Second phone number", "201198765432"],
            ["Category", "NO", "Category", "VIP"],
            ["Allowed_Guests", "NO", "Guests allowed", "2"],
            ["Position", "NO", "Job title", "Manager"],
            ["Company", "NO", "Company name", "ABC Corp"],
            ["Unit_Number", "NO", "Unit number", "100B"],
            [],
            ["IMPORTANT NOTES"],
            ["1. Groups must exist before import — create them first"],
            ["2. Inviters are auto-created within the specified group"],
            ["3. You can mix contacts from different groups in one file"],
            ["4. Contacts with the same phone in the same group will be updated"],
            [],
            ["Go to the 'Template' sheet to start importing →"],
        ]

        for i, row_data in enumerate(instructions, start=1):
            for j, cell_value in enumerate(row_data, start=1):
                cell = ws.cell(row=i, column=j, value=cell_value)
                if i in (2, 10):
                    cell.font = Font(bold=True, color="FFFFFF")
                    cell.fill = PatternFill(start_color="10B981", end_color="10B981", fill_type="solid")
                elif i in (3, 11):
                    cell.font = Font(bold=True)
                    cell.fill = PatternFill(start_color="E5E7EB", end_color="E5E7EB", fill_type="solid")
                elif i == 19:
                    cell.font = Font(bold=True, color="FFFFFF")
                    cell.fill = PatternFill(start_color="EF4444", end_color="EF4444", fill_type="solid")

        for col in 'ABCDEFGHIJK':
            ws.column_dimensions[col].width = 22

        tpl = wb.create_sheet("Template", 1)
        headers = ["Inviter_Group", "Name", "Email", "Phone", "Secondary_Phone",
                    "Inviter", "Category", "Allowed_Guests", "Position", "Company", "Unit_Number"]
        for col, header in enumerate(headers, start=1):
            cell = tpl.cell(row=1, column=col, value=header)
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(start_color="7C3AED", end_color="7C3AED", fill_type="solid")
            cell.alignment = Alignment(horizontal="center")

        sample_data = [
            ["Marketing Team", "Ahmed Hassan", "ahmed@example.com", "201012345678", "201198765432",
             "Ali Hassan", "VIP", 2, "CEO", "Tech Solutions", "100B"],
            ["Sales Division", "Mohamed Ali", "mohamed@example.com", "971501234567", "",
             "Omar Said", "Regular", 0, "Manager", "Sales Corp", ""],
        ]
        for row_idx, row_data in enumerate(sample_data, start=2):
            for col_idx, value in enumerate(row_data, start=1):
                tpl.cell(row=row_idx, column=col_idx, value=value)

        for col in 'ABCDEFGHIJK':
            tpl.column_dimensions[col].width = 22

        import tempfile
        template_path = os.path.join(tempfile.gettempdir(), 'admin_contacts_import_template.xlsx')
        wb.save(template_path)
        return template_path
