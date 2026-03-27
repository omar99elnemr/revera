import { useState, useRef, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { UtensilsCrossed, Clock, MapPin, CalendarDays, ChevronRight, ChevronLeft, Loader2, Check, ArrowLeft, Utensils, Shirt, AlertCircle, Image as ImageIcon } from 'lucide-react'
import axios from 'axios'
import { cn } from '@/lib/utils.ts'
import { QRCodeSVG } from '@/lib/qrcode.ts'
import { SEO } from '@/components/SEO.tsx'

const publicApi = axios.create({ baseURL: '/api/public' })

interface OutletInfo {
  id: string; name: string; slug: string | null; description: string | null
  coverImageUrl: string | null; galleryImages: string[]; address: string | null; phone: string | null
  cuisineType: string | null; dressCode: string | null; website: string | null
  openTime: string; closeTime: string; slotDurationMin: number; maxCoversPerSlot: number
  advanceBookingDays: number
}

interface SlotInfo {
  time: string; availableCovers: number; isAvailable: boolean
}

interface FloorPlan {
  id: string; name: string; canvasWidth: number; canvasHeight: number
  tables: FloorTable[]
}

interface FloorTable {
  id: string; label: string; capacity: number; minCapacity: number
  shape: string; posX: number; posY: number; rotation: number; isAvailable: boolean
}

// ─── Outlet Listing Page (/book) ───
export function PublicOutletsPage() {
  const navigate = useNavigate()
  const { data: outlets, isLoading } = useQuery<OutletInfo[]>({
    queryKey: ['public', 'outlets'],
    queryFn: async () => { const { data } = await publicApi.get('/outlets'); return data },
  })

  return (
    <div className="min-h-screen bg-stone-50">
      <SEO title="Book Your Table" description="Reserve a table at our premium restaurants. Browse available outlets and make your reservation online." />
      {/* Hero */}
      <div className="bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900 text-white">
        <div className="max-w-5xl mx-auto px-6 py-16 text-center">
          <div className="inline-flex items-center gap-2.5 mb-6">
            <div className="bg-orange-500 p-2 rounded-xl shadow-lg shadow-orange-500/30">
              <UtensilsCrossed size={24} />
            </div>
            <span className="text-2xl font-bold tracking-wider">RESERVA</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-3">Book Your Table</h1>
          <p className="text-stone-400 text-lg max-w-lg mx-auto">Select a restaurant to make your reservation</p>
        </div>
      </div>

      {/* Outlets grid */}
      <div className="max-w-5xl mx-auto px-6 -mt-8 pb-16">
        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 size={28} className="animate-spin text-orange-500" /></div>
        ) : !outlets || outlets.length === 0 ? (
          <div className="rounded-2xl bg-white border border-gray-200 shadow-sm py-20 text-center">
            <p className="text-gray-400">No restaurants available for booking at the moment.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {outlets.map(o => {
              const images = [o.coverImageUrl, ...(o.galleryImages || [])].filter(Boolean) as string[]
              return (
                <button key={o.id} onClick={() => navigate(`/book/${o.slug || o.id}`)}
                  className="group rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden text-left hover:shadow-lg hover:border-orange-200 transition-all">
                  <div className="relative h-48 bg-gradient-to-br from-stone-800 to-stone-900 flex items-center justify-center overflow-hidden">
                    {images.length > 0 ? (
                      <img src={images[0]} alt={o.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <UtensilsCrossed size={48} className="text-white/30" />
                    )}
                    {images.length > 1 && (
                      <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/60 text-white text-[10px] font-medium px-2 py-1 rounded-lg backdrop-blur-sm">
                        <ImageIcon size={10} /> {images.length} photos
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <h2 className="text-lg font-semibold text-gray-900 group-hover:text-orange-600 transition">{o.name}</h2>
                    {o.description && <p className="text-sm text-gray-500 mt-1 line-clamp-2">{o.description}</p>}
                    <div className="flex flex-wrap gap-2 mt-3">
                      {o.cuisineType && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full bg-orange-50 text-orange-600 border border-orange-100">
                          <Utensils size={9} /> {o.cuisineType}
                        </span>
                      )}
                      {o.dressCode && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full bg-violet-50 text-violet-600 border border-violet-100">
                          <Shirt size={9} /> {o.dressCode}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-3 mt-3 text-xs text-gray-400">
                      {o.address && <span className="flex items-center gap-1"><MapPin size={11} />{o.address}</span>}
                      <span className="flex items-center gap-1"><Clock size={11} />{o.openTime} – {o.closeTime}</span>
                    </div>
                    <div className="mt-4 flex items-center text-sm font-medium text-orange-600 group-hover:gap-2 gap-1 transition-all">
                      Reserve Now <ChevronRight size={14} />
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Reservation Wizard Page (/book/:slug) ───
type Step = 'date' | 'time' | 'table' | 'details' | 'confirm'
const STEPS: Step[] = ['date', 'time', 'table', 'details', 'confirm']

export function PublicBookingWizardPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()

  const { data: outlet, isLoading } = useQuery<OutletInfo>({
    queryKey: ['public', 'outlet', slug],
    queryFn: async () => { const { data } = await publicApi.get(`/outlets/${slug}`); return data },
    enabled: !!slug,
  })

  const [step, setStep] = useState<Step>('date')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [partySize, setPartySize] = useState(2)
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [type, setType] = useState('DineIn')
  const [requests, setRequests] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [confirmation, setConfirmation] = useState<{ confirmationCode: string; reservationStart: string } | null>(null)

  const { data: slots } = useQuery<SlotInfo[]>({
    queryKey: ['public', 'availability', outlet?.id, date],
    queryFn: async () => { const { data } = await publicApi.get(`/availability?outletId=${outlet!.id}&date=${date}`); return data },
    enabled: !!outlet && !!date,
  })

  const { data: floorPlans, isLoading: floorsLoading } = useQuery<FloorPlan[]>({
    queryKey: ['public', 'floor-plans', outlet?.id, date, time],
    queryFn: async () => { const { data } = await publicApi.get(`/floor-plans?outletId=${outlet!.id}&date=${date}&time=${time}`); return data },
    enabled: !!outlet && !!date && !!time,
  })

  const hasFloorPlans = floorPlans && floorPlans.length > 0 && floorPlans.some(fp => fp.tables.length > 0)
  const selectedTable = floorPlans?.flatMap(fp => fp.tables).find(t => t.id === selectedTableId) ?? null

  // Calendar state for month navigation
  const [calMonth, setCalMonth] = useState(() => { const n = new Date(); return { year: n.getFullYear(), month: n.getMonth() } })
  const today = new Date(); today.setHours(0,0,0,0)
  const maxDays = outlet?.advanceBookingDays ?? 60
  const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + maxDays)

  const handleSubmit = async () => {
    if (!outlet) return
    setSubmitting(true)
    try {
      const { data } = await publicApi.post('/reserve', {
        outletId: outlet.id, guestName: name.trim(), phone: phone.trim() || undefined,
        email: email.trim() || undefined, date, time, partySize, type, specialRequests: requests.trim() || undefined,
        tableId: selectedTableId || undefined,
      })
      setConfirmation(data)
      setStep('confirm')
    } catch {
      alert('Failed to create reservation. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const goBack = () => {
    if (step === 'date') { navigate('/book'); return }
    const idx = STEPS.indexOf(step)
    if (idx > 0) setStep(STEPS[idx - 1])
  }

  if (isLoading) return <div className="min-h-screen flex items-center justify-center bg-stone-50"><Loader2 size={28} className="animate-spin text-orange-500" /></div>
  if (!outlet) return <div className="min-h-screen flex items-center justify-center bg-stone-50 text-gray-500">Outlet not found</div>

  const inputCls = 'w-full h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none'

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header with cover image */}
      <div className="relative bg-stone-900 text-white overflow-hidden">
        {outlet.coverImageUrl && (
          <img src={outlet.coverImageUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20" />
        )}
        <div className="relative max-w-3xl mx-auto px-6 py-6">
          <div className="flex items-center gap-4">
            <button onClick={goBack}
              className="p-2 rounded-lg hover:bg-white/10 transition"><ArrowLeft size={20} /></button>
            <div className="flex-1">
              <h1 className="text-lg font-semibold">{outlet.name}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-1">
                {outlet.address && <span className="text-stone-400 text-xs flex items-center gap-1"><MapPin size={10} />{outlet.address}</span>}
                <span className="text-stone-400 text-xs flex items-center gap-1"><Clock size={10} />{outlet.openTime} – {outlet.closeTime}</span>
                {outlet.cuisineType && <span className="text-orange-400 text-xs flex items-center gap-1"><Utensils size={10} />{outlet.cuisineType}</span>}
              </div>
            </div>
          </div>
          {/* Gallery strip */}
          {outlet.galleryImages && outlet.galleryImages.length > 0 && step === 'date' && (
            <div className="flex gap-2 mt-4 overflow-x-auto pb-1">
              {outlet.galleryImages.slice(0, 6).map((img, i) => (
                <img key={i} src={img} alt="" className="h-16 w-24 object-cover rounded-lg border border-white/20 shrink-0" />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-8">
        {/* Progress */}
        <div className="flex items-center gap-2 mb-8">
          {(['date', 'time', 'table', 'details', 'confirm'] as Step[]).map((s, i) => {
            const stepLabels = ['Date', 'Time', 'Table', 'Details', 'Done']
            const curIdx = STEPS.indexOf(step)
            return (
              <div key={s} className="flex items-center gap-2 flex-1">
                <div className="flex flex-col items-center gap-1">
                  <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition',
                    step === s ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' :
                    curIdx > i ? 'bg-orange-100 text-orange-700' : 'bg-gray-200 text-gray-500')}>
                    {i + 1}
                  </div>
                  <span className={cn('text-[10px] font-medium', step === s ? 'text-orange-600' : curIdx > i ? 'text-orange-400' : 'text-gray-400')}>{stepLabels[i]}</span>
                </div>
                {i < 4 && <div className={cn('flex-1 h-0.5 rounded mb-4', curIdx > i ? 'bg-orange-300' : 'bg-gray-200')} />}
              </div>
            )
          })}
        </div>

        {/* Step 1: Date + Party Size */}
        {step === 'date' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">When are you visiting?</h2>
              <p className="text-sm text-gray-500">Select date and party size</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Party Size</label>
              <div className="flex flex-wrap gap-2">
                {[1,2,3,4,5,6,7,8,9,10].map(n => (
                  <button key={n} onClick={() => setPartySize(n)}
                    className={cn('w-12 h-12 rounded-xl text-sm font-semibold transition',
                      partySize === n ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20' : 'bg-white border border-gray-200 text-gray-700 hover:border-orange-300')}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
              <CalendarPicker
                selected={date}
                onSelect={setDate}
                month={calMonth}
                onMonthChange={setCalMonth}
                minDate={today}
                maxDate={maxDate}
              />
            </div>
            <button onClick={() => { setTime(''); setStep('time') }} disabled={!date}
              className="w-full h-12 rounded-xl text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/20 transition disabled:opacity-40">
              Continue
            </button>
          </div>
        )}

        {/* Step 2: Time slot */}
        {step === 'time' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">Pick a time</h2>
              <p className="text-sm text-gray-500">{new Date(date + 'T00:00:00').toLocaleDateString('en-EG', { weekday: 'long', day: 'numeric', month: 'long' })} · {partySize} guest{partySize !== 1 ? 's' : ''}</p>
            </div>
            {!slots ? (
              <div className="flex justify-center py-12"><Loader2 size={20} className="animate-spin text-orange-500" /></div>
            ) : slots.length === 0 ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-6 text-center">
                <AlertCircle size={28} className="mx-auto text-amber-500 mb-2" />
                <p className="text-sm font-medium text-amber-800">No available time slots for this date</p>
                <p className="text-xs text-amber-600 mt-1">The restaurant may be closed or fully booked. Try another date.</p>
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {slots.map(s => (
                  <button key={s.time} onClick={() => { if (s.isAvailable) setTime(s.time) }} disabled={!s.isAvailable}
                    className={cn('py-3 rounded-xl text-sm font-medium transition',
                      !s.isAvailable ? 'bg-gray-100 text-gray-300 cursor-not-allowed' :
                      time === s.time ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20' : 'bg-white border border-gray-200 text-gray-700 hover:border-orange-300')}>
                    {s.time}
                  </button>
                ))}
              </div>
            )}
            <button onClick={() => setStep('table')} disabled={!time}
              className="w-full h-12 rounded-xl text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/20 transition disabled:opacity-40">
              Continue
            </button>
          </div>
        )}

        {/* Step 3: Table Selection (floor plan) */}
        {step === 'table' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">Choose a table</h2>
              <p className="text-sm text-gray-500">Tap an available table to select it, or skip to continue without a preference.</p>
            </div>

            {floorsLoading ? (
              <div className="flex justify-center py-12"><Loader2 size={20} className="animate-spin text-orange-500" /></div>
            ) : !hasFloorPlans ? (
              <div className="rounded-xl bg-gray-50 border border-gray-200 py-12 text-center text-sm text-gray-400">
                No floor plan available for this outlet.
              </div>
            ) : (
              floorPlans!.filter(fp => fp.tables.length > 0).map(fp => (
                <FloorPlanCanvas key={fp.id} floor={fp} selectedTableId={selectedTableId}
                  onSelectTable={(id) => setSelectedTableId(prev => prev === id ? null : id)} />
              ))
            )}

            {selectedTable && (
              <div className="rounded-xl bg-orange-50 border border-orange-200 px-4 py-3 text-sm text-orange-700">
                Selected: <strong>{selectedTable.label}</strong> ({selectedTable.minCapacity}–{selectedTable.capacity} guests)
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={goBack}
                className="flex-1 h-12 rounded-xl text-sm font-semibold text-gray-700 border border-gray-200 hover:bg-gray-50 transition">
                Back
              </button>
              <button onClick={() => setStep('details')}
                className="flex-[2] h-12 rounded-xl text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/20 transition">
                {selectedTableId ? 'Continue' : 'Skip & Continue'}
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Guest details */}
        {step === 'details' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-1">Your details</h2>
              <p className="text-sm text-gray-500">{date} at {time} · {partySize} guest{partySize !== 1 ? 's' : ''}</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Full Name *</label>
                <input value={name} onChange={e => setName(e.target.value)} required className={inputCls} placeholder="Your full name" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Phone</label>
                  <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className={inputCls} placeholder="+20 xxx xxx xxxx" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Email</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputCls} placeholder="your@email.com" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Reservation Type</label>
                <select value={type} onChange={e => setType(e.target.value)} className={inputCls}>
                  <option value="DineIn">Dine In</option>
                  <option value="Birthday">Birthday</option>
                  <option value="Corporate">Corporate</option>
                  <option value="Event">Event</option>
                  <option value="Group">Group</option>
                  <option value="PrivateDining">Private Dining</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Special Requests</label>
                <textarea value={requests} onChange={e => setRequests(e.target.value)} rows={3} className={inputCls + ' h-auto py-3'} placeholder="Allergies, celebrations, seating preferences..." />
              </div>
            </div>
            <button onClick={handleSubmit} disabled={submitting || !name.trim()}
              className="w-full h-12 rounded-xl text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/20 transition disabled:opacity-40 flex items-center justify-center gap-2">
              {submitting ? <Loader2 size={18} className="animate-spin" /> : <CalendarDays size={18} />}
              Complete Reservation
            </button>
          </div>
        )}

        {/* Step 4: Confirmation */}
        {step === 'confirm' && confirmation && (
          <div className="text-center py-8">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-6">
              <Check size={36} className="text-emerald-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Reservation Confirmed!</h2>
            <p className="text-gray-500 mb-8">Your table has been reserved at {outlet.name}</p>

            <div className="rounded-2xl bg-white border border-gray-200 shadow-sm p-6 max-w-sm mx-auto text-left space-y-3">
              {/* QR Code */}
              <div className="flex justify-center pb-2">
                <QRCodeSVG value={confirmation.confirmationCode} size={140} level="M" fgColor="#1C1917" />
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Confirmation Code</span>
                <span className="font-bold font-mono text-orange-600 text-lg">{confirmation.confirmationCode}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Date</span>
                <span className="font-medium text-gray-900">{new Date(confirmation.reservationStart).toLocaleDateString('en-EG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' })}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Time</span>
                <span className="font-medium text-gray-900">{new Date(confirmation.reservationStart).toLocaleTimeString('en-EG', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Party</span>
                <span className="font-medium text-gray-900">{partySize} guests</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Guest</span>
                <span className="font-medium text-gray-900">{name}</span>
              </div>
            </div>

            <p className="text-xs text-gray-400 mt-6">Please save your confirmation code. Present it when you arrive.</p>
            <button onClick={() => navigate('/book')} className="mt-6 px-6 py-2.5 rounded-xl text-sm font-medium text-orange-600 border border-orange-200 hover:bg-orange-50 transition">
              Book Another Table
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Floor Plan Canvas for Public Booking ─── */
function FloorPlanCanvas({ floor, selectedTableId, onSelectTable }: {
  floor: FloorPlan; selectedTableId: string | null
  onSelectTable: (id: string) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerW, setContainerW] = useState(600)

  useEffect(() => {
    if (!containerRef.current) return
    const ro = new ResizeObserver(entries => { for (const e of entries) setContainerW(e.contentRect.width) })
    setContainerW(containerRef.current.clientWidth)
    ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [])

  const scale = Math.min(containerW / floor.canvasWidth, 1)

  return (
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-2">{floor.name}</h3>
      <div ref={containerRef} className="rounded-xl border border-gray-200 bg-gray-50 overflow-hidden">
        <div style={{ width: floor.canvasWidth * scale, height: floor.canvasHeight * scale, overflow: 'hidden' }}>
          <div className="relative" style={{ width: floor.canvasWidth, height: floor.canvasHeight, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
            {floor.tables.map(t => {
              const isSelected = selectedTableId === t.id
              const isRound = t.shape === 'Round' || t.shape === 'Oval'
              const borderColor = isSelected ? '#ea580c' : t.isAvailable ? '#22c55e' : '#9ca3af'
              const bgColor = isSelected ? 'rgba(234,88,12,0.12)' : t.isAvailable ? 'rgba(34,197,94,0.08)' : 'rgba(156,163,175,0.12)'

              return (
                <div key={t.id}
                  onClick={() => t.isAvailable && onSelectTable(t.id)}
                  className={cn('absolute flex flex-col items-center justify-center transition-all', t.isAvailable ? 'cursor-pointer hover:shadow-md' : 'cursor-not-allowed opacity-50')}
                  style={{
                    left: t.posX, top: t.posY, width: 72, height: 72,
                    transform: `rotate(${t.rotation}deg)`,
                    borderRadius: isRound ? '50%' : 10,
                    border: `3px solid ${borderColor}`,
                    backgroundColor: bgColor,
                    boxShadow: isSelected ? '0 0 12px rgba(234,88,12,0.3)' : 'none',
                  }}
                  title={`${t.label} (${t.minCapacity}-${t.capacity})${t.isAvailable ? '' : ' — Occupied'}`}
                >
                  <span className="text-xs font-bold" style={{ color: isSelected ? '#ea580c' : t.isAvailable ? '#166534' : '#6b7280' }}>{t.label}</span>
                  <span className="text-[10px] text-gray-400">{t.capacity}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {/* Legend */}
      <div className="flex gap-4 mt-2">
        <div className="flex items-center gap-1.5 text-[10px] text-emerald-600"><div className="w-3 h-3 rounded border-2 border-emerald-500 bg-emerald-500/10" /> Available</div>
        <div className="flex items-center gap-1.5 text-[10px] text-gray-400"><div className="w-3 h-3 rounded border-2 border-gray-400 bg-gray-400/10" /> Occupied</div>
        <div className="flex items-center gap-1.5 text-[10px] text-orange-600"><div className="w-3 h-3 rounded border-2 border-orange-500 bg-orange-500/10" /> Selected</div>
      </div>
    </div>
  )
}

/* ─── Calendar Picker with Month Navigation ─── */
function CalendarPicker({ selected, onSelect, month, onMonthChange, minDate, maxDate }: {
  selected: string; onSelect: (d: string) => void
  month: { year: number; month: number }; onMonthChange: (m: { year: number; month: number }) => void
  minDate: Date; maxDate: Date
}) {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const monthLabel = new Date(month.year, month.month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  const firstDay = new Date(month.year, month.month, 1).getDay()
  const daysInMonth = new Date(month.year, month.month + 1, 0).getDate()

  const canPrev = new Date(month.year, month.month, 1) > minDate
  const nextMonth = month.month === 11 ? { year: month.year + 1, month: 0 } : { year: month.year, month: month.month + 1 }
  const canNext = new Date(nextMonth.year, nextMonth.month, 1) <= maxDate

  const goPrev = () => {
    if (!canPrev) return
    onMonthChange(month.month === 0 ? { year: month.year - 1, month: 11 } : { year: month.year, month: month.month - 1 })
  }
  const goNext = () => {
    if (!canNext) return
    onMonthChange(nextMonth)
  }

  const cells: (number | null)[] = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      {/* Month nav */}
      <div className="flex items-center justify-between mb-3">
        <button onClick={goPrev} disabled={!canPrev}
          className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30 transition"><ChevronLeft size={18} /></button>
        <span className="text-sm font-semibold text-gray-900">{monthLabel}</span>
        <button onClick={goNext} disabled={!canNext}
          className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-30 transition"><ChevronRight size={18} /></button>
      </div>
      {/* Day headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {dayNames.map(d => (
          <div key={d} className="text-center text-[10px] font-semibold text-gray-400 py-1">{d}</div>
        ))}
      </div>
      {/* Day cells */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (day === null) return <div key={`e-${i}`} />
          const cellDate = new Date(month.year, month.month, day)
          const iso = `${month.year}-${String(month.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
          const isPast = cellDate < minDate
          const isFuture = cellDate > maxDate
          const disabled = isPast || isFuture
          const isSelected = selected === iso
          const isToday = cellDate.toDateString() === new Date().toDateString()

          return (
            <button key={iso} onClick={() => !disabled && onSelect(iso)} disabled={disabled}
              className={cn('h-10 rounded-lg text-sm font-medium transition relative',
                disabled ? 'text-gray-200 cursor-not-allowed' :
                isSelected ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20' :
                isToday ? 'bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100' :
                'text-gray-700 hover:bg-gray-100')}>
              {day}
            </button>
          )
        })}
      </div>
    </div>
  )
}
