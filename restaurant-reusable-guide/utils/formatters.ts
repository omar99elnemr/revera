/**
 * Date/time and display formatter utilities.
 * Supports configurable 12/24-hour format and timezone-aware display.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * DEPENDENCIES:
 *   npm install date-fns
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * EXPORTS AVAILABLE:
 *   - setTimeFormat       — Set 12h or 24h display globally. Call once on app init.
 *   - getHour12           — Get current hour12 flag (for Intl.DateTimeFormat, etc.)
 *   - formatDate          — Format ISO date string with date-fns format pattern
 *   - formatDateTime      — Format ISO string as "Jan 1, 2025, 2:30 PM"
 *   - formatTime          — Format ISO string as time only
 *   - formatDateTimeLocal — Format in restaurant timezone (date + time)
 *   - formatDateLocal     — Format in restaurant timezone (date only)
 *   - formatTimeLocal     — Format in restaurant timezone (time only)
 *   - formatStatus        — "waiting_for_confirmation" → "Waiting For Confirmation"
 *   - getStatusColor      — Status string → TailwindCSS badge classes
 *   - truncate            — Truncate text with "..."
 *   - formatNumber        — Locale-aware number formatting (e.g., 1,234)
 *   - getInitials         — "John Smith" → "JS"
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * HOW TO IMPORT:
 *
 *   // Import individual formatters:
 *   import { formatDateTimeLocal, formatStatus, getStatusColor } from '@/utils/formatters';
 *
 *   // Set time format on app init:
 *   import { setTimeFormat } from '@/utils/formatters';
 *   setTimeFormat('12');  // or '24'
 *
 *   // Import everything:
 *   import * as formatters from '@/utils/formatters';
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * USAGE EXAMPLES:
 *
 *   // 1) Display reservation date in restaurant timezone:
 *   import { formatDateTimeLocal } from '@/utils/formatters';
 *   <td>{formatDateTimeLocal(reservation.created_at)}</td>
 *   // Output: "Jan 15, 2025, 02:30 PM"
 *
 *   // 2) Status badge in a table cell:
 *   import { formatStatus, getStatusColor } from '@/utils/formatters';
 *   <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(reservation.status)}`}>
 *     {formatStatus(reservation.status)}
 *   </span>
 *   // 'confirmed' → green badge "Confirmed"
 *   // 'cancelled' → red badge "Cancelled"
 *
 *   // 3) Show guest initials as avatar:
 *   import { getInitials } from '@/utils/formatters';
 *   <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs">
 *     {getInitials('Ahmed Hassan')}
 *   </div>
 *   // Output: "AH"
 *
 *   // 4) Format numbers in summary cards:
 *   import { formatNumber } from '@/utils/formatters';
 *   <p>{formatNumber(1234)}</p>  // "1,234"
 *
 *   // 5) Set 24-hour time on app startup:
 *   import { setTimeFormat } from '@/utils/formatters';
 *   // In your App.tsx or main.tsx:
 *   useEffect(() => {
 *     const setting = loadUserPreference('timeFormat'); // '12' or '24'
 *     setTimeFormat(setting);
 *   }, []);
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * CONFIGURATION:
 *   Change RESTAURANT_TIMEZONE below to your restaurant's timezone.
 *   See: https://en.wikipedia.org/wiki/List_of_tz_database_time_zones
 *
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { format, parseISO } from 'date-fns';

// ---------------------------------------------------------------------------
// Timezone config — change to your restaurant's timezone
// ---------------------------------------------------------------------------
const RESTAURANT_TIMEZONE = 'Africa/Cairo'; // e.g. 'America/New_York', 'Europe/London'

// Module-level time format state (settable at runtime)
let _hour12: boolean = true;

/** Set the system-wide time format. Call once on app init. */
export function setTimeFormat(fmt: '12' | '24') {
  _hour12 = fmt === '12';
}

/** Get the current hour12 flag for Intl / toLocaleString. */
export function getHour12(): boolean {
  return _hour12;
}

// ---------------------------------------------------------------------------
// Generic date formatters (local timezone)
// ---------------------------------------------------------------------------

export const formatDate = (dateString: string | null | undefined, formatStr = 'PPP'): string => {
  if (!dateString) return 'N/A';
  try {
    return format(parseISO(dateString), formatStr);
  } catch {
    return 'Invalid Date';
  }
};

export const formatDateTime = (dateString: string | null | undefined): string => {
  return formatDate(dateString, 'PPp');
};

export const formatTime = (dateString: string | null | undefined): string => {
  return formatDate(dateString, 'p');
};

// ---------------------------------------------------------------------------
// Timezone-aware formatters (restaurant timezone)
// ---------------------------------------------------------------------------

/** Format date+time in the restaurant's configured timezone. */
export const formatDateTimeLocal = (dateString: string | null | undefined): string => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    return date.toLocaleString('en-EG', {
      timeZone: RESTAURANT_TIMEZONE,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: _hour12,
    });
  } catch {
    return 'Invalid Date';
  }
};

/** Format date only in the restaurant's configured timezone. */
export const formatDateLocal = (dateString: string | null | undefined): string => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    return date.toLocaleString('en-EG', {
      timeZone: RESTAURANT_TIMEZONE,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'Invalid Date';
  }
};

/** Format time only in the restaurant's configured timezone. */
export const formatTimeLocal = (dateString: string | null | undefined): string => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    return date.toLocaleString('en-EG', {
      timeZone: RESTAURANT_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: _hour12,
    });
  } catch {
    return 'Invalid Time';
  }
};

// ---------------------------------------------------------------------------
// Display helpers
// ---------------------------------------------------------------------------

/** Capitalize and un-snake status strings → "waiting_for_confirmation" → "Waiting For Confirmation" */
export const formatStatus = (status: string): string => {
  return status
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

/** Status → TailwindCSS badge class */
export const getStatusColor = (status: string): string => {
  const colors: Record<string, string> = {
    'pending':    'bg-yellow-100 text-yellow-800',
    'confirmed':  'bg-green-100 text-green-800',
    'cancelled':  'bg-red-100 text-red-800',
    'completed':  'bg-blue-100 text-blue-800',
    'no_show':    'bg-gray-100 text-gray-800',
    'seated':     'bg-emerald-100 text-emerald-800',
    'waiting':    'bg-orange-100 text-orange-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
};

/** Truncate text with ellipsis */
export const truncate = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
};

/** Format number with locale-aware commas */
export const formatNumber = (num: number): string => {
  return num.toLocaleString();
};

/** Get initials from a guest name */
export const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');
};
