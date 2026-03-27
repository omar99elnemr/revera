/**
 * Date/time and display formatter utilities.
 * Supports configurable 12/24-hour format and timezone-aware display.
 *
 * Dependencies:
 *   npm install date-fns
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
