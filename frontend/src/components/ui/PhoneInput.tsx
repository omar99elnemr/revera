/**
 * International Phone Input Component
 * Features:
 *  - Country code picker with search
 *  - Per-country validation patterns and max lengths
 *  - Stores value as "+<countryCode><localDigits>" for backward compat
 *  - Parses existing phone strings back into country + local on mount
 *
 * Dependencies:
 *   lucide-react (already in project)
 */
import { useState, useRef, useEffect, useCallback } from 'react'
import { ChevronDown, Search, Check } from 'lucide-react'
import { cn } from '@/lib/utils.ts'

// ---------------------------------------------------------------------------
// Country codes data with phone validation patterns
// ---------------------------------------------------------------------------

export const countryCodes = [
  { code: '+20', digits: '20', country: 'Egypt', iso: 'EG', flag: '🇪🇬', pattern: /^\d{10}$/, placeholder: '1012345678', maxLength: 10 },
  { code: '+1', digits: '1', country: 'United States', iso: 'US', flag: '🇺🇸', pattern: /^\d{10}$/, placeholder: '5551234567', maxLength: 10 },
  { code: '+1', digits: '1', country: 'Canada', iso: 'CA', flag: '🇨🇦', pattern: /^\d{10}$/, placeholder: '5551234567', maxLength: 10 },
  { code: '+44', digits: '44', country: 'United Kingdom', iso: 'GB', flag: '🇬🇧', pattern: /^\d{10,11}$/, placeholder: '7911123456', maxLength: 11 },
  { code: '+971', digits: '971', country: 'UAE', iso: 'AE', flag: '🇦🇪', pattern: /^\d{9}$/, placeholder: '501234567', maxLength: 9 },
  { code: '+966', digits: '966', country: 'Saudi Arabia', iso: 'SA', flag: '🇸🇦', pattern: /^\d{9}$/, placeholder: '501234567', maxLength: 9 },
  { code: '+962', digits: '962', country: 'Jordan', iso: 'JO', flag: '🇯🇴', pattern: /^\d{9}$/, placeholder: '791234567', maxLength: 9 },
  { code: '+961', digits: '961', country: 'Lebanon', iso: 'LB', flag: '🇱🇧', pattern: /^\d{7,8}$/, placeholder: '71123456', maxLength: 8 },
  { code: '+33', digits: '33', country: 'France', iso: 'FR', flag: '🇫🇷', pattern: /^\d{9}$/, placeholder: '612345678', maxLength: 9 },
  { code: '+49', digits: '49', country: 'Germany', iso: 'DE', flag: '🇩🇪', pattern: /^\d{10,11}$/, placeholder: '15112345678', maxLength: 11 },
  { code: '+39', digits: '39', country: 'Italy', iso: 'IT', flag: '🇮🇹', pattern: /^\d{9,10}$/, placeholder: '3123456789', maxLength: 10 },
  { code: '+34', digits: '34', country: 'Spain', iso: 'ES', flag: '🇪🇸', pattern: /^\d{9}$/, placeholder: '612345678', maxLength: 9 },
  { code: '+31', digits: '31', country: 'Netherlands', iso: 'NL', flag: '🇳🇱', pattern: /^\d{9}$/, placeholder: '612345678', maxLength: 9 },
  { code: '+32', digits: '32', country: 'Belgium', iso: 'BE', flag: '🇧🇪', pattern: /^\d{9}$/, placeholder: '470123456', maxLength: 9 },
  { code: '+41', digits: '41', country: 'Switzerland', iso: 'CH', flag: '🇨🇭', pattern: /^\d{9}$/, placeholder: '781234567', maxLength: 9 },
  { code: '+43', digits: '43', country: 'Austria', iso: 'AT', flag: '🇦🇹', pattern: /^\d{10,11}$/, placeholder: '6641234567', maxLength: 11 },
  { code: '+90', digits: '90', country: 'Turkey', iso: 'TR', flag: '🇹🇷', pattern: /^\d{10}$/, placeholder: '5321234567', maxLength: 10 },
  { code: '+7', digits: '7', country: 'Russia', iso: 'RU', flag: '🇷🇺', pattern: /^\d{10}$/, placeholder: '9123456789', maxLength: 10 },
  { code: '+86', digits: '86', country: 'China', iso: 'CN', flag: '🇨🇳', pattern: /^\d{11}$/, placeholder: '13912345678', maxLength: 11 },
  { code: '+81', digits: '81', country: 'Japan', iso: 'JP', flag: '🇯🇵', pattern: /^\d{10}$/, placeholder: '9012345678', maxLength: 10 },
  { code: '+82', digits: '82', country: 'South Korea', iso: 'KR', flag: '🇰🇷', pattern: /^\d{10,11}$/, placeholder: '1012345678', maxLength: 11 },
  { code: '+91', digits: '91', country: 'India', iso: 'IN', flag: '🇮🇳', pattern: /^\d{10}$/, placeholder: '9876543210', maxLength: 10 },
  { code: '+92', digits: '92', country: 'Pakistan', iso: 'PK', flag: '🇵🇰', pattern: /^\d{10}$/, placeholder: '3001234567', maxLength: 10 },
  { code: '+880', digits: '880', country: 'Bangladesh', iso: 'BD', flag: '🇧🇩', pattern: /^\d{10}$/, placeholder: '1712345678', maxLength: 10 },
  { code: '+94', digits: '94', country: 'Sri Lanka', iso: 'LK', flag: '🇱🇰', pattern: /^\d{9}$/, placeholder: '712345678', maxLength: 9 },
  { code: '+60', digits: '60', country: 'Malaysia', iso: 'MY', flag: '🇲🇾', pattern: /^\d{9,10}$/, placeholder: '123456789', maxLength: 10 },
  { code: '+65', digits: '65', country: 'Singapore', iso: 'SG', flag: '🇸🇬', pattern: /^\d{8}$/, placeholder: '91234567', maxLength: 8 },
  { code: '+66', digits: '66', country: 'Thailand', iso: 'TH', flag: '🇹🇭', pattern: /^\d{9}$/, placeholder: '812345678', maxLength: 9 },
  { code: '+84', digits: '84', country: 'Vietnam', iso: 'VN', flag: '🇻🇳', pattern: /^\d{9,10}$/, placeholder: '912345678', maxLength: 10 },
  { code: '+62', digits: '62', country: 'Indonesia', iso: 'ID', flag: '🇮🇩', pattern: /^\d{9,12}$/, placeholder: '81234567890', maxLength: 12 },
  { code: '+63', digits: '63', country: 'Philippines', iso: 'PH', flag: '🇵🇭', pattern: /^\d{10}$/, placeholder: '9171234567', maxLength: 10 },
  { code: '+61', digits: '61', country: 'Australia', iso: 'AU', flag: '🇦🇺', pattern: /^\d{9}$/, placeholder: '412345678', maxLength: 9 },
  { code: '+64', digits: '64', country: 'New Zealand', iso: 'NZ', flag: '🇳🇿', pattern: /^\d{9}$/, placeholder: '211234567', maxLength: 9 },
  { code: '+55', digits: '55', country: 'Brazil', iso: 'BR', flag: '🇧🇷', pattern: /^\d{10,11}$/, placeholder: '11912345678', maxLength: 11 },
  { code: '+52', digits: '52', country: 'Mexico', iso: 'MX', flag: '🇲🇽', pattern: /^\d{10}$/, placeholder: '5512345678', maxLength: 10 },
  { code: '+54', digits: '54', country: 'Argentina', iso: 'AR', flag: '🇦🇷', pattern: /^\d{10}$/, placeholder: '1112345678', maxLength: 10 },
  { code: '+56', digits: '56', country: 'Chile', iso: 'CL', flag: '🇨🇱', pattern: /^\d{9}$/, placeholder: '912345678', maxLength: 9 },
  { code: '+57', digits: '57', country: 'Colombia', iso: 'CO', flag: '🇨🇴', pattern: /^\d{10}$/, placeholder: '3123456789', maxLength: 10 },
  { code: '+51', digits: '51', country: 'Peru', iso: 'PE', flag: '🇵🇪', pattern: /^\d{9}$/, placeholder: '987654321', maxLength: 9 },
  { code: '+27', digits: '27', country: 'South Africa', iso: 'ZA', flag: '🇿🇦', pattern: /^\d{9}$/, placeholder: '821234567', maxLength: 9 },
  { code: '+234', digits: '234', country: 'Nigeria', iso: 'NG', flag: '🇳🇬', pattern: /^\d{10}$/, placeholder: '8031234567', maxLength: 10 },
  { code: '+254', digits: '254', country: 'Kenya', iso: 'KE', flag: '🇰🇪', pattern: /^\d{9}$/, placeholder: '712345678', maxLength: 9 },
  { code: '+212', digits: '212', country: 'Morocco', iso: 'MA', flag: '🇲🇦', pattern: /^\d{9}$/, placeholder: '612345678', maxLength: 9 },
  { code: '+213', digits: '213', country: 'Algeria', iso: 'DZ', flag: '🇩🇿', pattern: /^\d{9}$/, placeholder: '551234567', maxLength: 9 },
  { code: '+216', digits: '216', country: 'Tunisia', iso: 'TN', flag: '🇹🇳', pattern: /^\d{8}$/, placeholder: '22123456', maxLength: 8 },
  { code: '+218', digits: '218', country: 'Libya', iso: 'LY', flag: '🇱🇾', pattern: /^\d{9}$/, placeholder: '911234567', maxLength: 9 },
  { code: '+249', digits: '249', country: 'Sudan', iso: 'SD', flag: '🇸🇩', pattern: /^\d{9}$/, placeholder: '912345678', maxLength: 9 },
  { code: '+965', digits: '965', country: 'Kuwait', iso: 'KW', flag: '🇰🇼', pattern: /^\d{8}$/, placeholder: '50123456', maxLength: 8 },
  { code: '+968', digits: '968', country: 'Oman', iso: 'OM', flag: '🇴🇲', pattern: /^\d{8}$/, placeholder: '92123456', maxLength: 8 },
  { code: '+973', digits: '973', country: 'Bahrain', iso: 'BH', flag: '🇧🇭', pattern: /^\d{8}$/, placeholder: '36123456', maxLength: 8 },
  { code: '+974', digits: '974', country: 'Qatar', iso: 'QA', flag: '🇶🇦', pattern: /^\d{8}$/, placeholder: '55123456', maxLength: 8 },
  { code: '+964', digits: '964', country: 'Iraq', iso: 'IQ', flag: '🇮🇶', pattern: /^\d{10}$/, placeholder: '7901234567', maxLength: 10 },
  { code: '+972', digits: '972', country: 'Israel', iso: 'IL', flag: '🇮🇱', pattern: /^\d{9}$/, placeholder: '501234567', maxLength: 9 },
  { code: '+98', digits: '98', country: 'Iran', iso: 'IR', flag: '🇮🇷', pattern: /^\d{10}$/, placeholder: '9123456789', maxLength: 10 },
  { code: '+93', digits: '93', country: 'Afghanistan', iso: 'AF', flag: '🇦🇫', pattern: /^\d{9}$/, placeholder: '701234567', maxLength: 9 },
]

// Pre-sorted by digits length DESC for longest-prefix-first matching
const sortedByDigitsLen = [...countryCodes].sort((a, b) => b.digits.length - a.digits.length)

/** Given a phone string (with or without '+'), detect country + local number */
export function parsePhoneValue(value: string): { country: typeof countryCodes[0]; local: string } | null {
  if (!value) return null
  // Strip '+' and non-digit chars for matching
  const clean = value.replace(/[^\d]/g, '')
  if (!clean) return null
  for (const c of sortedByDigitsLen) {
    if (clean.startsWith(c.digits)) {
      const local = clean.slice(c.digits.length)
      if (local.length > 0 && c.pattern.test(local)) {
        return { country: c, local }
      }
      // Even partial match is useful
      if (clean.startsWith(c.digits)) {
        return { country: c, local }
      }
    }
  }
  // Fallback: default to first country (Egypt)
  const defaultCountry = countryCodes[0]
  if (clean.startsWith(defaultCountry.digits)) {
    return { country: defaultCountry, local: clean.slice(defaultCountry.digits.length) }
  }
  return { country: defaultCountry, local: clean }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface PhoneInputProps {
  value: string
  onChange: (value: string) => void
  error?: string
  required?: boolean
  placeholder?: string
  className?: string
}

/**
 * Enhanced phone input with country code picker, per-country validation,
 * and backward-compatible value format (+<code><local>).
 */
export function PhoneInput({ value, onChange, error, required = false, placeholder, className }: PhoneInputProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedCountry, setSelectedCountry] = useState(countryCodes[0])
  const [phoneNumber, setPhoneNumber] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const initialParseDone = useRef(false)

  // Parse existing value on mount
  useEffect(() => {
    if (initialParseDone.current) return
    if (value) {
      const parsed = parsePhoneValue(value)
      if (parsed) {
        setSelectedCountry(parsed.country)
        setPhoneNumber(parsed.local)
      } else {
        setPhoneNumber(value.replace(/[^\d]/g, ''))
      }
      initialParseDone.current = true
    }
  }, [value])

  // Focus search when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) searchInputRef.current.focus()
  }, [isOpen])

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filteredCountries = countryCodes.filter(
    c =>
      c.country.toLowerCase().includes(search.toLowerCase()) ||
      c.code.includes(search) ||
      c.digits.includes(search) ||
      c.iso.toLowerCase().includes(search.toLowerCase())
  )

  // Emit value in "+<code><local>" format for backward compat
  const emitValue = useCallback((country: typeof countryCodes[0], local: string) => {
    onChange(local ? `${country.code}${local}` : '')
  }, [onChange])

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, '')
    const limited = rawValue.slice(0, selectedCountry.maxLength)
    setPhoneNumber(limited)
    initialParseDone.current = true
    emitValue(selectedCountry, limited)
  }

  const handleSelectCountry = (country: typeof countryCodes[0]) => {
    setSelectedCountry(country)
    setIsOpen(false)
    setSearch('')
    initialParseDone.current = true
    emitValue(country, phoneNumber)
    inputRef.current?.focus()
  }

  const isValid = phoneNumber.length === 0 || selectedCountry.pattern.test(phoneNumber)

  return (
    <div className={cn('relative', className)} ref={dropdownRef}>
      <div className={cn(
        'flex rounded-xl overflow-hidden border transition-colors',
        error || (!isValid && phoneNumber.length > 0)
          ? 'border-red-500'
          : 'border-zinc-200 focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-500/20'
      )}>
        {/* Country Code Selector */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1.5 h-10 px-2.5 bg-zinc-50/50 border-r border-zinc-200 hover:bg-zinc-100 transition shrink-0"
        >
          <span className="text-base">{selectedCountry.flag}</span>
          <span className="text-xs text-zinc-600 font-medium">{selectedCountry.code}</span>
          <ChevronDown size={12} className={cn('text-zinc-400 transition-transform', isOpen && 'rotate-180')} />
        </button>

        {/* Phone Number Input */}
        <input
          ref={inputRef}
          type="tel"
          value={phoneNumber}
          onChange={handlePhoneChange}
          placeholder={placeholder ?? selectedCountry.placeholder}
          className="flex-1 h-10 px-3 text-sm bg-zinc-50/50 focus:bg-white focus:outline-none"
          required={required}
        />
      </div>

      {/* Per-country Validation Message */}
      {!isValid && phoneNumber.length > 0 && (
        <p className="mt-1 text-xs text-red-500">
          {selectedCountry.country} numbers require {selectedCountry.maxLength} digits
        </p>
      )}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}

      {/* Country Dropdown */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1 w-72 bg-white rounded-xl border border-gray-200 shadow-xl z-50 max-h-64 overflow-hidden">
          {/* Search Input */}
          <div className="p-2 border-b border-gray-100">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country..."
                className="w-full h-8 rounded-lg border border-gray-200 pl-8 pr-3 text-xs focus:border-orange-400 focus:ring-1 focus:ring-orange-500/20 focus:outline-none"
                autoFocus
              />
            </div>
          </div>

          {/* Country List */}
          <div className="max-h-48 overflow-y-auto">
            {filteredCountries.length === 0 ? (
              <div className="p-3 text-center text-gray-400 text-xs">No countries found</div>
            ) : (
              filteredCountries.map((country, idx) => (
                <button
                  key={`${country.iso}-${idx}`}
                  type="button"
                  onClick={() => handleSelectCountry(country)}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-orange-50 transition text-left',
                    selectedCountry.iso === country.iso && selectedCountry.code === country.code && 'bg-orange-50 text-orange-700'
                  )}
                >
                  <span className="text-base">{country.flag}</span>
                  <span className="flex-1 text-gray-700 truncate text-sm">{country.country}</span>
                  <span className="text-xs text-gray-400 shrink-0">{country.code}</span>
                  {selectedCountry.iso === country.iso && selectedCountry.code === country.code && (
                    <Check className="w-3.5 h-3.5 text-orange-500" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default PhoneInput
