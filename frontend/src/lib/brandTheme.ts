/**
 * Brand Theming Module
 * Applies brand-specific colors from the JWT payload as CSS custom properties.
 * This allows each brand to have its own visual identity without code changes.
 */

export interface BrandTheme {
  primaryColor?: string
  secondaryColor?: string
  accentColor?: string
  logoUrl?: string
  fontFamily?: string
}

const DEFAULT_THEME: BrandTheme = {
  primaryColor: '#EA580C',
  secondaryColor: '#C2410C',
  accentColor: '#F59E0B',
}

/** Apply brand theme as CSS custom properties on the root element */
export function applyBrandTheme(theme: BrandTheme) {
  const root = document.documentElement

  root.style.setProperty('--brand-primary', theme.primaryColor || DEFAULT_THEME.primaryColor!)
  root.style.setProperty('--brand-secondary', theme.secondaryColor || DEFAULT_THEME.secondaryColor!)
  root.style.setProperty('--brand-accent', theme.accentColor || DEFAULT_THEME.accentColor!)

  if (theme.fontFamily) {
    root.style.setProperty('--brand-font', theme.fontFamily)
  }
}

/** Reset brand theme to defaults */
export function resetBrandTheme() {
  applyBrandTheme(DEFAULT_THEME)
}

/** Extract brand theme from user info (typically from JWT payload via auth response) */
export function extractBrandTheme(userInfo: {
  brandPrimaryColor?: string
  brandSecondaryColor?: string
  brandLogoUrl?: string
  brandFont?: string
}): BrandTheme {
  return {
    primaryColor: userInfo.brandPrimaryColor || DEFAULT_THEME.primaryColor,
    secondaryColor: userInfo.brandSecondaryColor || DEFAULT_THEME.secondaryColor,
    logoUrl: userInfo.brandLogoUrl,
    fontFamily: userInfo.brandFont,
  }
}
