/** Lightweight frontend validation utilities */

export type ValidationRule<T = string> = {
  check: (value: T) => boolean
  message: string
}

export type FieldErrors = Record<string, string | undefined>

/** Common validation rules */
export const rules = {
  required: (label = 'This field'): ValidationRule => ({
    check: (v: string) => v.trim().length > 0,
    message: `${label} is required`,
  }),

  minLength: (min: number, label = 'This field'): ValidationRule => ({
    check: (v: string) => v.trim().length >= min,
    message: `${label} must be at least ${min} characters`,
  }),

  maxLength: (max: number, label = 'This field'): ValidationRule => ({
    check: (v: string) => v.trim().length <= max,
    message: `${label} must be at most ${max} characters`,
  }),

  email: (): ValidationRule => ({
    check: (v: string) => v.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
    message: 'Must be a valid email address',
  }),

  phone: (): ValidationRule => ({
    check: (v: string) => v.trim() === '' || /^[+]?[\d\s()-]{7,20}$/.test(v),
    message: 'Must be a valid phone number',
  }),

  positiveInt: (label = 'Value'): ValidationRule<number> => ({
    check: (v: number) => Number.isInteger(v) && v > 0,
    message: `${label} must be a positive number`,
  }),

  range: (min: number, max: number, label = 'Value'): ValidationRule<number> => ({
    check: (v: number) => v >= min && v <= max,
    message: `${label} must be between ${min} and ${max}`,
  }),
}

/** Validate a single field against multiple rules */
export function validateField<T = string>(value: T, fieldRules: ValidationRule<T>[]): string | undefined {
  for (const rule of fieldRules) {
    if (!rule.check(value)) return rule.message
  }
  return undefined
}

/** Validate entire form, returns object with field errors */
export function validateForm(
  fields: Record<string, { value: unknown; rules: ValidationRule<any>[] }>
): { isValid: boolean; errors: FieldErrors } {
  const errors: FieldErrors = {}
  let isValid = true

  for (const [key, { value, rules: fieldRules }] of Object.entries(fields)) {
    const error = validateField(value, fieldRules)
    if (error) {
      errors[key] = error
      isValid = false
    }
  }

  return { isValid, errors }
}
