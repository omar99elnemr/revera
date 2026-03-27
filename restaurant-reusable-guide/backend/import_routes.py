"""
Import Routes — Bulk importing reservations/contacts from Excel/CSV

═══════════════════════════════════════════════════════════════════════════
DEPENDENCIES (Python / pip):
  pip install flask flask-login werkzeug

═══════════════════════════════════════════════════════════════════════════
ENDPOINTS:
  GET  /api/import/template          — Download .xlsx template (any logged-in user)
  POST /api/import/contacts          — Upload & import contacts (any logged-in user)
  GET  /api/import/admin/template    — Download admin .xlsx template (admin only)
  POST /api/import/admin/contacts    — Admin bulk import across groups (admin only)

═══════════════════════════════════════════════════════════════════════════
RESPONSE FORMAT (POST endpoints):
  {
    "message": "Import completed",
    "total_rows": 50,
    "successful": 45,
    "skipped": 3,
    "failed": 2,
    "errors": ["Row 5: Invalid phone format: ...", ...],
    "rejected_rows": [{"Name": "...", "Phone": "...", "reason": "..."}]
  }

═══════════════════════════════════════════════════════════════════════════
HOW TO REGISTER (in your Flask app factory / __init__.py):

  from app.routes.import_routes import import_bp
  app.register_blueprint(import_bp)

═══════════════════════════════════════════════════════════════════════════
ADAPTATION NOTES:
  - Replace `ImportService` import with your own service module
  - Replace `admin_required` with your own role-checking decorator
  - Adjust ALLOWED_EXTENSIONS if you want to restrict file types
  - Adjust UPLOAD_FOLDER to a writable temp directory on your server

═══════════════════════════════════════════════════════════════════════════
"""
from flask import Blueprint, request, jsonify, send_file
from flask_login import login_required, current_user
from werkzeug.utils import secure_filename
from app.services.import_service import ImportService
from app.utils.decorators import admin_required
import os

import_bp = Blueprint('import', __name__, url_prefix='/api/import')

ALLOWED_EXTENSIONS = {'xlsx', 'xls', 'csv'}
UPLOAD_FOLDER = 'tmp/uploads'

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


# ─────────────────────────────────────────────────────────────
# Regular user: download template
# ─────────────────────────────────────────────────────────────
@import_bp.route('/template', methods=['GET'])
@login_required
def download_template():
    """Download Excel template for bulk import"""
    try:
        template_path = ImportService.generate_template()
        return send_file(
            template_path,
            as_attachment=True,
            download_name='contacts_import_template.xlsx',
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# ─────────────────────────────────────────────────────────────
# Regular user: upload & import contacts
# ─────────────────────────────────────────────────────────────
@import_bp.route('/contacts', methods=['POST'])
@login_required
def import_contacts():
    """
    Import contacts from Excel/CSV file.
    Contacts are scoped to the current user's group.
    """
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400

    file = request.files['file']

    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    if not allowed_file(file.filename):
        return jsonify({'error': 'Invalid file type. Only .xlsx, .xls, and .csv are allowed'}), 400

    try:
        os.makedirs(UPLOAD_FOLDER, exist_ok=True)
        filename = secure_filename(file.filename)
        filepath = os.path.join(UPLOAD_FOLDER, f'{current_user.id}_{filename}')
        file.save(filepath)

        result = ImportService.import_contacts_from_file(
            filepath,
            current_user.id
        )

        # Clean up temp file
        try:
            os.remove(filepath)
        except:
            pass

        return jsonify({
            'message': 'Import completed',
            'total_rows': result['total_rows'],
            'successful': result['successful'],
            'skipped': result['skipped'],
            'failed': result['failed'],
            'errors': result['errors'],
            'rejected_rows': result.get('rejected_rows', [])
        }), 200

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Import failed: {str(e)}'}), 500


# ─────────────────────────────────────────────────────────────
# Admin: download admin template
# ─────────────────────────────────────────────────────────────
@import_bp.route('/admin/template', methods=['GET'])
@login_required
@admin_required
def download_admin_template():
    """Download Excel template for admin-wide bulk import"""
    try:
        template_path = ImportService.generate_admin_template()
        return send_file(
            template_path,
            as_attachment=True,
            download_name='admin_contacts_import_template.xlsx',
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# ─────────────────────────────────────────────────────────────
# Admin: upload & import contacts (application-wide)
# ─────────────────────────────────────────────────────────────
@import_bp.route('/admin/contacts', methods=['POST'])
@login_required
@admin_required
def admin_import_contacts():
    """
    Admin bulk import contacts from Excel/CSV file.
    Application-wide: each row specifies its group.
    """
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400

    file = request.files['file']

    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    if not allowed_file(file.filename):
        return jsonify({'error': 'Invalid file type. Only .xlsx, .xls, and .csv are allowed'}), 400

    try:
        os.makedirs(UPLOAD_FOLDER, exist_ok=True)
        filename = secure_filename(file.filename)
        filepath = os.path.join(UPLOAD_FOLDER, f'admin_{current_user.id}_{filename}')
        file.save(filepath)

        result = ImportService.admin_import_contacts_from_file(
            filepath,
            current_user.id
        )

        try:
            os.remove(filepath)
        except:
            pass

        return jsonify({
            'message': 'Admin import completed',
            'total_rows': result['total_rows'],
            'successful': result['successful'],
            'skipped': result['skipped'],
            'failed': result['failed'],
            'errors': result['errors'],
            'rejected_rows': result.get('rejected_rows', [])
        }), 200

    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': f'Import failed: {str(e)}'}), 500
