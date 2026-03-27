/**
 * Validation helper functions for restaurant reservation forms.
 * No external dependencies required.
 */

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
};

/**
 * Validate phone format (international, no '+' prefix, digits only).
 * Accepts 7-15 digits starting with 1-9.
 */
export const isValidPhone = (phone: string): boolean => {
  const cleaned = phone.replace(/[^\d]/g, '');
  if (cleaned.length < 7 || cleaned.length > 15 || !/^[1-9]/.test(cleaned)) return false;
  return true;
};

/**
 * Validate phone number with detailed error messages.
 * Use this in form validation to give the user specific feedback.
 */
export const validatePhoneNumber = (phone: string): { valid: boolean; message?: string } => {
  if (!phone) return { valid: false, message: 'Phone number is required' };

  const clean = phone.replace(/[^\d]/g, '');
  if (!clean) return { valid: false, message: 'Phone number is required' };

  if (clean.length < 7 || clean.length > 15) {
    return { valid: false, message: `Phone must be 7-15 digits, got ${clean.length}` };
  }

  if (!/^[1-9]/.test(clean)) {
    return { valid: false, message: 'Phone must start with a country code (e.g., 20 for Egypt)' };
  }

  return { valid: true };
};

/**
 * Validate password strength
 */
export const validatePassword = (password: string): { valid: boolean; message: string } => {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }
  if (!/\d/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  return { valid: true, message: 'Password is strong' };
};

/**
 * Validate date range (start before end)
 */
export const isValidDateRange = (startDate: string, endDate: string): boolean => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  return start < end;
};

/**
 * Format phone number for display (digits only, no '+')
 */
export const formatPhone = (phone: string): string => {
  return phone.replace(/[^\d]/g, '');
};

/**
 * Validate username (alphanumeric + underscore, 3-50 chars)
 */
export const isValidUsername = (username: string): boolean => {
  const usernameRegex = /^[a-zA-Z0-9_]{3,50}$/;
  return usernameRegex.test(username);
};

// ---------------------------------------------------------------------------
// Restaurant-specific validators
// ---------------------------------------------------------------------------

/**
 * Validate guest count (must be positive integer within restaurant capacity)
 */
export const isValidGuestCount = (count: number, maxCapacity = 100): boolean => {
  return Number.isInteger(count) && count > 0 && count <= maxCapacity;
};

/**
 * Validate reservation date (must be in the future)
 */
export const isValidReservationDate = (dateString: string): { valid: boolean; message?: string } => {
  const date = new Date(dateString);
  const now = new Date();
  if (isNaN(date.getTime())) return { valid: false, message: 'Invalid date format' };
  if (date <= now) return { valid: false, message: 'Reservation date must be in the future' };
  return { valid: true };
};

/**
 * Validate reservation time slot (HH:MM format, within operating hours)
 */
export const isValidTimeSlot = (
  time: string,
  openingHour = 10,
  closingHour = 23
): { valid: boolean; message?: string } => {
  const match = time.match(/^(\d{2}):(\d{2})$/);
  if (!match) return { valid: false, message: 'Time must be in HH:MM format' };

  const hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return { valid: false, message: 'Invalid time' };
  }

  if (hour < openingHour || hour >= closingHour) {
    return { valid: false, message: `Reservations only between ${openingHour}:00 and ${closingHour}:00` };
  }

  return { valid: true };
};
