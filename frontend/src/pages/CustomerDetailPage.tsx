import { useState } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft, Loader2, Star, Phone, Mail, Calendar, MapPin, ShieldBan, Ban,
  StickyNote, Plus, Trash2, Pencil, Activity, MessageSquare
} from 'lucide-react'
import api from '@/lib/api.ts'
import { cn } from '@/lib/utils.ts'
import { toast } from '@/stores/toastStore.ts'
import type { Guest, GuestNote } from '@/types/models.ts'
import {
  useGuestNotes, useAddGuestNote, useDeleteGuestNote, useToggleBlacklist, useUpdateGuest, useDeleteGuest,
  useGuestReservations, useGuestReviews, useAddGuestReview, useDeleteGuestReview, useGuestActivity,
} from '@/hooks/useGuests.ts'

import maleAvatar from '@/assets/avatars/male.svg'
import femaleAvatar from '@/assets/avatars/female.svg'
import unspecifiedAvatar from '@/assets/avatars/unspecified.svg'
import { Modal } from '@/components/ui/Modal.tsx'
import { PhoneInput } from '@/components/ui/PhoneInput.tsx'

const vipColors: Record<string, string> = {
  None: 'bg-gray-100 text-gray-500',
  Regular: 'bg-blue-100 text-blue-600',
  Silver: 'bg-slate-100 text-slate-700',
  Gold: 'bg-amber-100 text-amber-700',
  Platinum: 'bg-violet-100 text-violet-700',
  VIP: 'bg-emerald-100 text-emerald-700',
  VVIP: 'bg-purple-100 text-purple-700',
  Celebrity: 'bg-pink-100 text-pink-700',
  Critic: 'bg-red-100 text-red-700',
}

const resStatusColors: Record<string, string> = {
  Confirmed: 'bg-blue-100 text-blue-700',
  CheckedIn: 'bg-violet-100 text-violet-700',
  Seated: 'bg-emerald-100 text-emerald-700',
  Completed: 'bg-stone-100 text-stone-600',
  Cancelled: 'bg-red-100 text-red-700',
  NoShow: 'bg-rose-100 text-rose-700',
  Pending: 'bg-amber-100 text-amber-700',
  Requested: 'bg-yellow-100 text-yellow-700',
}

function useGuestDetail(id: string) {
  return useQuery<Guest>({
    queryKey: ['guests', id],
    queryFn: async () => {
      const { data } = await api.get(`/guests/${id}`)
      return data
    },
    enabled: !!id,
  })
}

function getAvatarUrl(guest: Guest) {
  const gender = guest.gender?.toLowerCase()
  if (gender === 'female') return femaleAvatar
  if (gender === 'male') return maleAvatar
  return unspecifiedAvatar
}

type Tab = 'overview' | 'reservations' | 'activity' | 'reviews'

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const tabParam = searchParams.get('tab') as Tab | null
  const { data: guest, isLoading } = useGuestDetail(id ?? '')
  const { data: notes } = useGuestNotes(id ?? '')
  const { data: reviews } = useGuestReviews(id ?? '')
  const deleteGuest = useDeleteGuest()
  
  const [tab, setTab] = useState<Tab>(['overview', 'reservations', 'activity', 'reviews'].includes(tabParam as Tab) ? tabParam as Tab : 'overview')
  const [showManageTags, setShowManageTags] = useState(false)
  const [showEditProfile, setShowEditProfile] = useState(searchParams.get('tab') === 'edit')

  if (isLoading || !guest) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={28} className="animate-spin text-orange-500" />
      </div>
    )
  }

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'reservations', label: 'Reservations' },
    { key: 'activity', label: 'Activity Log' },
    { key: 'reviews', label: 'Feedbacks', count: reviews?.length },
  ]

  const tabCls = (t: Tab) => cn(
    'px-5 py-3 text-sm font-medium transition-all relative border-b-2',
    tab === t 
      ? 'border-[#0ea5e9] text-[#0ea5e9]' 
      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
  )

  return (
    <div className="max-w-7xl mx-auto px-4 py-2 pb-12">
      <button onClick={() => navigate('/guests')} className="mb-4 text-sm text-gray-500 hover:text-gray-900 transition flex items-center gap-1.5 focus:outline-none bg-transparent">
        <ArrowLeft size={16} /> Back to Guests
      </button>

      {/* Header: Avatar + Name + Category + Stats */}
      <div className="bg-white rounded-t-xl border border-gray-200 border-b p-6 pt-5">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          {/* Gender-based Avatar */}
          <div className="w-24 h-24 rounded-full overflow-hidden shrink-0 border-2 border-orange-400/30">
            <img src={getAvatarUrl(guest)} alt={guest.name} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            {/* Name + VIP Category Badge + Blocked */}
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-gray-900">{guest.name}</h1>
              {guest.vipStatus !== 'None' ? (
                <span className="px-3 py-1 rounded-full text-xs font-semibold" style={{ background: '#0ea5e920', color: '#0ea5e9' }}>
                  {guest.vipStatus}
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-500">
                  No Category
                </span>
              )}
              {guest.isBlocked && (
                <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold bg-red-100 text-red-700">
                  <ShieldBan size={11} /> Blocked
                </span>
              )}
            </div>
            
            {/* Phone + Edit */}
            <div className="flex items-center gap-2 mt-1">
              {guest.phone && <span className="text-sm font-semibold text-gray-900">{guest.phoneCountryCode ? `${guest.phoneCountryCode} ` : ''}{guest.phone}</span>}
              <button onClick={() => setShowEditProfile(true)} className="text-[#3b82f6] hover:text-blue-700 focus:outline-none transition">
                <Pencil size={13} />
              </button>
            </div>
            
            {/* Quick Stats Line */}
            <div className="flex items-center gap-4 mt-2 text-sm">
              <span className="text-[#0ea5e9] font-medium">{guest.totalReservations} Reservations</span>
              <span className="text-[#ef4444] font-medium">{guest.cancellationCount} Cancelled</span>
              <span className="text-[#f59e0b] font-medium">{guest.noShowCount} No Show</span>
            </div>
            <div className="text-sm mt-1 text-gray-500">
              Total Spent: <span className="font-semibold text-orange-600">{guest.lifetimeSpend != null ? Number(guest.lifetimeSpend).toFixed(0) : '0'} EGP</span>
            </div>
            
            {/* Tags + Manage Tags */}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              {guest.tags.map(t => (
                <span key={t} className="text-xs px-2.5 py-1 rounded-full font-medium border border-orange-200 bg-orange-50 text-orange-700">
                  {t}
                </span>
              ))}
              <button onClick={() => setShowManageTags(true)} className="text-xs px-3 py-1 rounded-full font-medium border border-orange-500 text-orange-600 hover:bg-orange-50 transition">
                Manage Tags
              </button>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2 -mt-1 border-l pl-6 border-gray-100 min-h-[96px] justify-center">
            {guest.isBlocked ? (
               <button className="px-4 py-2 font-semibold bg-gray-100 border text-gray-600 rounded-lg text-sm transition">Unblock Guest</button>
            ) : (
               <button className="px-4 py-2 font-semibold bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm hover:bg-red-100 transition">Blacklist Guest</button>
            )}
            <button onClick={() => {
              if (!window.confirm(`Delete ${guest.name}? This action cannot be undone.`)) return
              deleteGuest.mutate(guest.id, { onSuccess: () => navigate('/guests') })
            }} disabled={deleteGuest.isPending} className="px-4 py-2 font-semibold text-gray-500 rounded-lg text-sm hover:bg-gray-100 transition">
              Delete Profile
            </button>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-gray-200 bg-white px-2">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} className={tabCls(t.key)}>
            {t.label} {t.count != null && t.count > 0 && <span className="ml-1 text-[10px] bg-gray-100 text-gray-600 rounded-full px-1.5 py-0.5">{t.count}</span>}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="mt-6">
        {tab === 'overview' && <OverviewTab guest={guest} notes={notes} />}
        {tab === 'reservations' && <ReservationsTab guestId={guest.id} />}
        {tab === 'activity' && <ActivityTab guestId={guest.id} />}
        {tab === 'reviews' && <ReviewsTab guestId={guest.id} />}
      </div>

      {/* Edit Profile Modal */}
      {showEditProfile && (
        <EditProfileModal guest={guest} onClose={() => setShowEditProfile(false)} />
      )}
    </div>
  )
}

function OverviewTab({ guest, notes }: { guest: Guest; notes?: GuestNote[] }) {
  const [newNote, setNewNote] = useState('')
  const addNote = useAddGuestNote()

  const handleAddNote = () => {
    if (!newNote.trim()) return
    addNote.mutate({ guestId: guest.id, note: newNote, isInternal: true }, {
      onSuccess: () => {
        setNewNote('')
      }
    })
  }

  return (
    <>
      {/* Visit Details */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 mb-5">
        <h3 className="text-base font-semibold mb-4 text-gray-900 border-b border-gray-100 pb-2">Visit Details</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-2">
          <div className="text-center py-2 border-r border-gray-100">
            <div className="text-2xl font-bold text-gray-900">{guest.lifetimeSpend != null ? Number(guest.lifetimeSpend).toFixed(0) : '0'}</div>
            <div className="text-xs mt-1 text-gray-500">Total Spent</div>
          </div>
          <div className="text-center py-2 border-r border-gray-100">
            <div className="text-2xl font-bold text-gray-900">{guest.averageSpend != null ? Number(guest.averageSpend).toFixed(0) : '0'}</div>
            <div className="text-xs mt-1 text-gray-500">Average Spent</div>
          </div>
          <div className="text-center py-2 border-r border-gray-100">
            <div className="text-lg font-bold text-gray-900 pt-1">{guest.lastVisitAt ? new Date(guest.lastVisitAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}</div>
            <div className="text-xs mt-1 text-gray-500">Last Reservation</div>
          </div>
          <div className="text-center py-2">
            <div className="text-2xl font-bold text-gray-900">{guest.totalReservations}</div>
            <div className="text-xs mt-1 text-gray-500">Total Reservations</div>
          </div>
        </div>
      </div>

      {/* Personal Details */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 mb-5">
        <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-2">
          <h3 className="text-base font-semibold text-gray-900">Personal Details</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm px-2 pb-2">
          <div className="flex items-start gap-2">
            <span className="font-medium min-w-[140px] text-gray-500">Position:</span>
            <span className="text-gray-900">{guest.position || '-'}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-medium min-w-[140px] text-gray-500">Gender:</span>
            <span className="text-gray-900">{guest.gender || '-'}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-medium min-w-[140px] text-gray-500">Birthday:</span>
            <span className="text-gray-900">{guest.birthday ? new Date(guest.birthday).toLocaleDateString('en-GB') : '-'}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-medium min-w-[140px] text-gray-500">FB Link:</span>
            {guest.facebookUrl ? (
               <a href={guest.facebookUrl} target="_blank" rel="noreferrer" className="text-blue-500 underline">{guest.facebookUrl}</a>
            ) : <span className="text-gray-900">—</span>}
          </div>
          <div className="flex items-start gap-2">
            <span className="font-medium min-w-[140px] text-gray-500">Email:</span>
            <span className="text-gray-900">{guest.email || '-'}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-medium min-w-[140px] text-gray-500">Creation Date:</span>
            <span className="text-gray-900">{new Date(guest.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          </div>
          <div className="flex items-start gap-2">
             <span className="font-medium min-w-[140px] text-gray-500">Address:</span>
             <span className="text-gray-900">{guest.address || '-'}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-medium min-w-[140px] text-gray-500">Membership Code:</span>
             <span className="text-gray-900">{guest.membershipCode || '-'}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-medium min-w-[140px] text-gray-500">Instagram:</span>
             <span className="text-gray-900">{guest.instagram || '-'}</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="font-medium min-w-[140px] text-gray-500">Nationality:</span>
             <span className="text-gray-900">{guest.nationality || '-'}</span>
          </div>
        </div>
      </div>

      {/* Notes section */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 mb-5">
        <h3 className="text-base font-semibold mb-4 text-gray-900 border-b border-gray-100 pb-2">Notes</h3>
        <div className="flex gap-2 mb-4">
          <input
            value={newNote}
            onChange={e => setNewNote(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAddNote()}
            placeholder="Add a note..."
            className="flex-1 px-4 py-2 rounded-lg border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:border-orange-400 focus:bg-white transition"
          />
          <button onClick={handleAddNote} disabled={addNote.isPending || !newNote.trim()} className="bg-orange-500 text-white font-medium text-sm px-6 rounded-lg hover:bg-orange-600 disabled:opacity-50 transition">
             Add
          </button>
        </div>
        {!notes || notes.length === 0 ? (
          <div className="text-center py-6 text-sm text-gray-400">No notes yet</div>
        ) : (
          <div className="space-y-2 mt-2">
            {notes.map(n => (
              <div key={n.id} className="p-3.5 rounded-lg bg-gray-50 border border-gray-100">
                <p className="text-sm text-gray-800">{n.note}</p>
                <div className="text-xs mt-1.5 text-gray-400">
                   {n.createdBy || 'System'} · {new Date(n.createdAt).toLocaleString('en-GB')}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}

function ReservationsTab({ guestId }: { guestId: string }) {
  const { data: resData, isLoading } = useGuestReservations(guestId)

  if (isLoading) return <div className="py-12 text-center text-gray-400"><Loader2 size={24} className="animate-spin mx-auto" /></div>

  const reservations = resData?.data || []
  const todayStr = new Date().toISOString().split('T')[0]

  const getDateStr = (r: { reservationStart: string }) => r.reservationStart?.split('T')[0] || ''

  const upcoming = reservations.filter(r => getDateStr(r) >= todayStr && r.status !== 'Cancelled' && r.status !== 'Completed')
  const past = reservations.filter(r => getDateStr(r) < todayStr || r.status === 'Cancelled' || r.status === 'Completed')

  const fmtDate = (iso: string) => {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return { month: '—', day: '—', time: '—' }
    return {
      month: d.toLocaleString('default', { month: 'short' }),
      day: String(d.getDate()),
      time: d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    }
  }

  const renderResCard = (r: any) => {
    const dt = fmtDate(r.reservationStart)
    return (
      <div key={r.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 rounded-xl border border-gray-100 bg-white hover:border-gray-200 transition shadow-sm mb-3">
         <div className="flex items-start gap-4">
           <div className="w-14 h-14 rounded-lg bg-gray-50 border border-gray-100 flex flex-col items-center justify-center shrink-0">
             <span className="text-xs text-gray-500 font-medium uppercase">{dt.month}</span>
             <span className="text-lg font-bold text-gray-900">{dt.day}</span>
           </div>
           <div>
             <div className="flex items-center gap-2 mb-0.5">
               <span className={cn('px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider', resStatusColors[r.status] || 'bg-gray-100 text-gray-600')}>{r.status}</span>
               <span className="text-sm font-semibold text-gray-900">{dt.time}</span>
               <span className="text-xs text-gray-500">· {r.partySize} guests</span>
             </div>
             <p className="text-sm text-gray-600 mt-1">{r.outlet?.name || 'Main Restaurant'}</p>
           </div>
         </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-4 px-1">Upcoming Reservations</h3>
        {upcoming.length === 0 ? <p className="text-sm text-gray-500 px-1 py-4 text-center bg-gray-50 rounded-xl border border-gray-100 border-dashed">No upcoming reservations</p> : upcoming.map(renderResCard)}
      </div>
      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-4 px-1">Past Reservations</h3>
        {past.length === 0 ? <p className="text-sm text-gray-500 px-1 py-4 text-center bg-gray-50 rounded-xl border border-gray-100 border-dashed">No past reservations</p> : past.map(renderResCard)}
      </div>
    </div>
  )
}

function ActivityTab({ guestId }: { guestId: string }) {
  const { data: activitiesData, isLoading } = useGuestActivity(guestId)

  if (isLoading) return <div className="py-12 text-center text-gray-400"><Loader2 size={24} className="animate-spin mx-auto" /></div>
  
  const activities = activitiesData?.data || [];

  if (activities.length === 0) return (
     <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
       <Activity className="mx-auto text-gray-300 mb-3" size={32} />
       <p className="text-gray-500 text-sm">No activity recorded yet.</p>
     </div>
  )

  const fmtActivityDate = (iso: string) => {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return 'Unknown date'
    return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  const describeActivity = (act: typeof activities[0]) => {
    if (act.type === 'status_change') {
      return `Status changed from ${act.fromStatus} to ${act.toStatus}`
    }
    return act.type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
      <div className="space-y-0">
        {activities.map((act, idx) => (
          <div key={act.id} className="flex gap-4">
            {/* Timeline line + dot */}
            <div className="flex flex-col items-center">
              <div className="w-3 h-3 rounded-full bg-orange-400 border-2 border-white shadow shrink-0 mt-1.5" />
              {idx < activities.length - 1 && <div className="w-0.5 flex-1 bg-gray-200" />}
            </div>
            {/* Content */}
            <div className="pb-6 flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900">{describeActivity(act)}</p>
              {act.confirmationCode && (
                <p className="text-xs text-gray-500 mt-0.5">Reservation <span className="font-mono text-orange-600">{act.confirmationCode}</span></p>
              )}
              {act.notes && <p className="text-xs text-gray-500 mt-0.5">{act.notes}</p>}
              <p className="text-xs text-gray-400 mt-1">
                {fmtActivityDate(act.timestamp)}
                {act.changedBy && <span> · by {act.changedBy}</span>}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ReviewsTab({ guestId }: { guestId: string }) {
  const { data: reviews, isLoading } = useGuestReviews(guestId)

  if (isLoading) return <div className="py-12 text-center text-gray-400"><Loader2 size={24} className="animate-spin mx-auto" /></div>

  if (!reviews || reviews.length === 0) return (
     <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
       <MessageSquare className="mx-auto text-gray-300 mb-3" size={32} />
       <p className="text-gray-500 text-sm">No feedback found from this guest.</p>
     </div>
  )

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm mb-4 flex items-center justify-between">
         <div>
            <h3 className="text-base font-semibold text-gray-900">Feedbacks</h3>
            <p className="text-xs text-gray-500 mt-1">Feedback left by the guest about their experiences</p>
         </div>
      </div>
      {reviews.map(r => (
        <div key={r.id} className="p-5 rounded-xl border border-gray-100 bg-white hover:border-gray-200 transition shadow-sm">
          <div className="flex items-start justify-between mb-3">
             <div>
                <div className="flex gap-0.5 text-amber-400 mb-1.5">
                  {[...Array(5)].map((_, i) => <Star key={i} size={14} fill={i < r.rating ? 'currentColor' : 'transparent'} className={i < r.rating ? 'text-amber-400' : 'text-gray-200'} />)}
                </div>
                {r.reservationDate && <p className="text-xs font-medium text-gray-500">From visit on {new Date(r.reservationDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
             </div>
             <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
               {new Date(r.createdAt).toLocaleDateString('en-GB')}
             </span>
          </div>
          {r.comment ? (
             <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg border border-gray-100">{r.comment}</p>
          ) : (
             <p className="text-sm text-gray-400 italic">No written feedback provided.</p>
          )}
        </div>
      ))}
    </div>
  )
}

export function EditProfileModal({ guest, onClose }: { guest: Guest; onClose: () => void }) {
  const updateGuest = useUpdateGuest()
  const [name, setName] = useState(guest.name)
  const [phone, setPhone] = useState(guest.phone || '')
  const [email, setEmail] = useState(guest.email || '')
  const [vipStatus, setVipStatus] = useState(guest.vipStatus)
  const [gender, setGender] = useState(guest.gender || '')
  const [position, setPosition] = useState(guest.position || '')
  const [address, setAddress] = useState(guest.address || '')
  const [nationality, setNationality] = useState(guest.nationality || '')
  const [instagram, setInstagram] = useState(guest.instagram || '')
  const [facebookUrl, setFacebookUrl] = useState(guest.facebookUrl || '')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateGuest.mutate({
      id: guest.id,
      data: {
        name,
        phone,
        email,
        vipStatus,
        gender,
        position,
        address,
        nationality,
        instagram,
        facebookUrl
      }
    }, {
      onSuccess: () => {
        onClose()
      }
    })
  }

  return (
    <Modal isOpen onClose={onClose} title="Edit Profile" size="lg">
      <form onSubmit={handleSubmit} className="-mt-2 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 sm:col-span-1">
            <label className="block mb-1 text-sm font-medium text-zinc-700">Name</label>
            <input required value={name} onChange={e => setName(e.target.value)} className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-sm focus:border-orange-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20" />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block mb-1 text-sm font-medium text-zinc-700">Phone</label>
            <PhoneInput value={phone} onChange={setPhone} />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block mb-1 text-sm font-medium text-zinc-700">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-sm focus:border-orange-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20" />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block mb-1 text-sm font-medium text-zinc-700">VIP Status</label>
            <select value={vipStatus} onChange={e => setVipStatus(e.target.value as any)} className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-sm focus:border-orange-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20">
              <option value="None">None</option>
              <option value="Regular">Regular</option>
              <option value="Silver">Silver</option>
              <option value="Gold">Gold</option>
              <option value="Platinum">Platinum</option>
              <option value="VIP">VIP</option>
              <option value="VVIP">VVIP</option>
              <option value="Celebrity">Celebrity</option>
              <option value="Critic">Critic</option>
            </select>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block mb-1 text-sm font-medium text-zinc-700">Gender</label>
            <select value={gender} onChange={e => setGender(e.target.value)} className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-sm focus:border-orange-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20">
              <option value="">Unspecified</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block mb-1 text-sm font-medium text-zinc-700">Nationality</label>
            <input value={nationality} onChange={e => setNationality(e.target.value)} className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-sm focus:border-orange-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20" />
          </div>
          <div className="col-span-2">
            <label className="block mb-1 text-sm font-medium text-zinc-700">Address</label>
            <input value={address} onChange={e => setAddress(e.target.value)} className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-sm focus:border-orange-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20" />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block mb-1 text-sm font-medium text-zinc-700">Position</label>
            <input value={position} onChange={e => setPosition(e.target.value)} className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-sm focus:border-orange-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20" />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block mb-1 text-sm font-medium text-zinc-700">Instagram</label>
            <input value={instagram} onChange={e => setInstagram(e.target.value)} className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-sm focus:border-orange-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20" />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block mb-1 text-sm font-medium text-zinc-700">Facebook URL</label>
            <input value={facebookUrl} onChange={e => setFacebookUrl(e.target.value)} className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 text-sm focus:border-orange-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20" />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-xl border border-zinc-200 px-5 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50">
            Cancel
          </button>
          <button type="submit" disabled={updateGuest.isPending} className="flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-orange-600 disabled:opacity-50">
            {updateGuest.isPending && <Loader2 size={16} className="animate-spin" />}
            Save Changes
          </button>
        </div>
      </form>
    </Modal>
  )
}
