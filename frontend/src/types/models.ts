export interface Outlet {
  id: string
  brandId: string
  name: string
  address: string | null
  phone: string | null
  timezone: string
  openTime: string
  closeTime: string
  slotDurationMin: number
  bufferMin: number
  maxCoversPerSlot: number
  largePartyThreshold: number
  largePartyWeight: number
  isActive: boolean
  slug: string | null
  description: string | null
  coverImageUrl: string | null
  autoConfirmOnline: boolean
  galleryImages: string[]
  cuisineType: string | null
  dressCode: string | null
  website: string | null
  advanceBookingDays: number
}

export interface Floor {
  id: string
  outletId: string
  name: string
  sortOrder: number
  backgroundImageUrl: string | null
  canvasWidth: number
  canvasHeight: number
}

export interface Table {
  id: string
  floorId: string
  outletId: string
  tableNumber: string
  capacity: number
  minCapacity: number
  shape: string
  posX: number
  posY: number
  rotation: number
  isCombinable: boolean
  isActive: boolean
  turnoverOverrideMin: number | null
  status: string
}

export interface Guest {
  id: string
  name: string
  phone: string | null
  phoneCountryCode: string | null
  email: string | null
  vipStatus: string
  seatingPreference: string
  preferredLanguage: string
  visitCount: number
  noShowCount: number
  cancellationCount: number
  lastVisitAt: string | null
  lifetimeSpend: number | null
  averageSpend: number | null
  birthday: string | null
  isBlocked: boolean
  blockReason: string | null
  photoUrl: string | null
  gender: string | null
  nationality: string | null
  instagram: string | null
  facebookUrl: string | null
  companyName: string | null
  position: string | null
  address: string | null
  membershipCode: string | null
  createdAt: string
  tags: string[]
  dietaryRestrictions: string[]
  totalReservations: number
  averageRating: number
}

export interface Reservation {
  id: string
  guestId: string | null
  guestName: string | null
  guestPhone: string | null
  outletId: string
  partySize: number
  reservationStart: string
  reservationEnd: string
  status: string
  source: string
  type: string
  specialRequests: string | null
  internalNotes: string | null
  confirmationCode: string
  tableIds: string[]
  tagIds: string[]
  attendedMale: number
  attendedFemale: number
  attendedChildren: number
}

export interface ReservationDetail extends Reservation {
  guestEmail: string | null
  guestVipStatus: string | null
  createdAt: string
  statusHistory: StatusLog[]
  tables: TableInfo[]
}

export interface StatusLog {
  fromStatus: string
  toStatus: string
  changedAt: string
  reason: string | null
}

export interface TableInfo {
  id: string
  tableNumber: string
  capacity: number
  shape: string
}

export interface GuestNote {
  id: string
  note: string
  isInternal: boolean
  createdBy: string
  createdAt: string
}

export interface BirthdayGuest {
  id: string
  name: string
  phone: string | null
  email: string | null
  birthday: string
  day: number
  vipStatus: string
  visitCount: number
  isBlocked: boolean
}

export interface WaitlistEntry {
  id: string
  outletId: string
  guestId: string | null
  guestName: string | null
  guestPhone: string | null
  partySize: number
  arrivalTime: string
  status: string
  estimatedWaitMin: number | null
  notifiedAt: string | null
  notes: string | null
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
}
