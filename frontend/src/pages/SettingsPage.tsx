import { useState, useEffect, useRef } from 'react'
import { Building2, Clock, Users, Loader2, Save, UserPlus, Pencil, ShieldOff, Search, Plus, Trash2, MapPin, Phone, ScrollText, ChevronLeft, ChevronRight, Tag, Mail, Settings2, ExternalLink, Globe, Copy, Calendar, Ban, CalendarDays, Wand2, KeyRound, ShieldCheck, Shield } from 'lucide-react'
import { useOutletStore } from '@/stores/outletStore.ts'
import { useOutlets, useCreateOutlet, useUpdateOutlet, useDeleteOutlet } from '@/hooks/useOutlets.ts'
import { useUsers, useCreateUser, useUpdateUser, useDeactivateUser, useResetUserPassword } from '@/hooks/useUsers.ts'
import { useShifts, useCreateShift, useUpdateShift, useDeleteShift } from '@/hooks/useShifts.ts'
import { useRoles, usePermissions, useCreateRole, useUpdateRole, useDeleteRole } from '@/hooks/useRoles.ts'
import { useAutoTagRules, useUpsertAutoTagRule, useDeleteAutoTagRule, useRunAutoTagEvaluation } from '@/hooks/useAdvancedFeatures.ts'
import { useAuthStore } from '@/stores/authStore.ts'
import { Modal } from '@/components/ui/Modal.tsx'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog.tsx'
import api from '@/lib/api.ts'
import { toast } from '@/stores/toastStore.ts'
import { extractError } from '@/lib/extractError.ts'
import { cn } from '@/lib/utils.ts'
import type { Outlet } from '@/types/models.ts'

import { useQuery } from '@tanstack/react-query'

type Tab = 'outlets' | 'shifts' | 'users' | 'roles' | 'tags' | 'autotags' | 'blackout' | 'templates' | 'config' | 'logs'

const tabs: { id: Tab; label: string; icon: typeof Building2 }[] = [
  { id: 'outlets', label: 'Outlets', icon: Building2 },
  { id: 'shifts', label: 'Shifts', icon: CalendarDays },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'roles', label: 'Roles & Permissions', icon: ShieldCheck },
  { id: 'tags', label: 'Tags', icon: Tag },
  { id: 'autotags', label: 'Auto-Tags', icon: Wand2 },
  { id: 'blackout', label: 'Blackout Dates', icon: Ban },
  { id: 'templates', label: 'Templates', icon: Mail },
  { id: 'config', label: 'Configuration', icon: Settings2 },
  { id: 'logs', label: 'Activity Log', icon: ScrollText },
]

const inputCls = 'w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none'

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('outlets')

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
        <p className="text-gray-500 text-sm mt-1">Configure your outlets and system preferences</p>
      </div>

      <div className="flex gap-1 mb-6 border-b border-gray-200">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all border-b-2 -mb-px',
              activeTab === tab.id
                ? 'text-orange-600 border-orange-500'
                : 'text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300',
            )}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'outlets' && <OutletsManager />}
      {activeTab === 'shifts' && <ShiftsSettings />}
      {activeTab === 'users' && <UsersSettings />}
      {activeTab === 'roles' && <RolesSettings />}
      {activeTab === 'tags' && <TagsSettings />}
      {activeTab === 'autotags' && <AutoTagsSettings />}
      {activeTab === 'blackout' && <BlackoutDatesSettings />}
      {activeTab === 'templates' && <TemplatesSettings />}
      {activeTab === 'config' && <ConfigSettings />}
      {activeTab === 'logs' && <AuditLogViewer />}
    </div>
  )
}

/* ──────────────────── OUTLETS TAB ──────────────────── */

function OutletsManager() {
  const { data: outlets, isLoading } = useOutlets()
  const { selectedOutletId, setSelectedOutletId } = useOutletStore()
  const user = useAuthStore(s => s.user)
  const deleteMut = useDeleteOutlet()
  const [showCreate, setShowCreate] = useState(false)
  const [editOutlet, setEditOutlet] = useState<Outlet | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Outlet | null>(null)

  if (isLoading) {
    return <div className="flex items-center justify-center py-20"><Loader2 size={24} className="animate-spin text-orange-500" /></div>
  }

  return (
    <div className="max-w-4xl">
      {/* Public booking links banner */}
      <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Globe size={18} className="text-blue-500" />
          <div>
            <p className="text-sm font-medium text-blue-900">Public Booking Pages</p>
            <p className="text-xs text-blue-600">Share these links with customers to book online</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <code className="text-xs text-blue-700 bg-blue-100 px-2.5 py-1 rounded">{window.location.origin}/book</code>
          <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/book`); toast('success', 'Link copied!') }}
            className="p-1.5 rounded-lg hover:bg-blue-100 transition text-blue-500" title="Copy all-outlets link"><Copy size={14} /></button>
          <a href="/book" target="_blank" rel="noopener noreferrer"
            className="p-1.5 rounded-lg hover:bg-blue-100 transition text-blue-500" title="Open public pages"><ExternalLink size={14} /></a>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Outlet Management</h3>
          <p className="text-sm text-gray-500">{outlets?.length ?? 0} outlet{(outlets?.length ?? 0) !== 1 ? 's' : ''}</p>
        </div>
        {(user?.role === 'Admin' || user?.role === 'FBManager') && (
          <button onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition">
            <Plus size={16} /> Add Outlet
          </button>
        )}
      </div>

      <div className="grid gap-4">
        {outlets?.map(o => (
          <div key={o.id} className={cn(
            'rounded-xl bg-white border shadow-sm p-5 transition-all',
            selectedOutletId === o.id ? 'border-orange-300 ring-2 ring-orange-500/20' : 'border-gray-200 hover:border-gray-300',
          )}>
            <div className="flex items-start justify-between">
              <div className="flex-1 cursor-pointer" onClick={() => setSelectedOutletId(o.id)}>
                <div className="flex items-center gap-2 mb-1">
                  <Building2 size={16} className="text-orange-500" />
                  <h4 className="text-base font-semibold text-gray-900">{o.name}</h4>
                  {selectedOutletId === o.id && (
                    <span className="text-[10px] bg-orange-100 text-orange-700 font-medium px-2 py-0.5 rounded-full">Active</span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mt-1">
                  {o.address && <span className="flex items-center gap-1"><MapPin size={12} />{o.address}</span>}
                  {o.phone && <span className="flex items-center gap-1"><Phone size={12} />{o.phone}</span>}
                  <span className="flex items-center gap-1"><Clock size={12} />{o.openTime} – {o.closeTime}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0 ml-4">
                <button onClick={() => setEditOutlet(o)} className="p-1.5 rounded-lg hover:bg-gray-100 transition text-gray-400 hover:text-gray-600">
                  <Pencil size={14} />
                </button>
                {(user?.role === 'Admin' || user?.role === 'FBManager') && (outlets?.length ?? 0) > 1 && (
                  <button onClick={() => setDeleteTarget(o)} className="p-1.5 rounded-lg hover:bg-red-50 transition text-gray-400 hover:text-red-500">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-4 gap-3 mt-4 pt-3 border-t border-gray-100">
              <div><p className="text-[10px] text-gray-400 uppercase">Slot</p><p className="text-sm font-medium text-gray-900">{o.slotDurationMin} min</p></div>
              <div><p className="text-[10px] text-gray-400 uppercase">Buffer</p><p className="text-sm font-medium text-gray-900">{o.bufferMin} min</p></div>
              <div><p className="text-[10px] text-gray-400 uppercase">Max Covers</p><p className="text-sm font-medium text-gray-900">{o.maxCoversPerSlot}</p></div>
              <div><p className="text-[10px] text-gray-400 uppercase">Large Party</p><p className="text-sm font-medium text-gray-900">{o.largePartyThreshold}+ pax</p></div>
            </div>
            {/* Public booking link */}
            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2">
              <Globe size={13} className="text-blue-500 shrink-0" />
              <code className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded flex-1 truncate">{window.location.origin}/book/{o.slug || o.id}</code>
              <button onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(`${window.location.origin}/book/${o.slug || o.id}`); toast('success', 'Link copied!') }}
                className="p-1 rounded hover:bg-gray-100 transition text-gray-400 hover:text-gray-600" title="Copy link"><Copy size={13} /></button>
              <a href={`/book/${o.slug || o.id}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
                className="p-1 rounded hover:bg-gray-100 transition text-gray-400 hover:text-blue-600" title="Open public page"><ExternalLink size={13} /></a>
            </div>
          </div>
        ))}

        {(!outlets || outlets.length === 0) && (
          <div className="py-16 text-center rounded-xl bg-white border border-gray-200 shadow-sm">
            <Building2 size={36} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm text-gray-500 mb-3">No outlets yet</p>
            <button onClick={() => setShowCreate(true)} className="text-sm font-medium text-orange-600 hover:text-orange-700">Create your first outlet</button>
          </div>
        )}
      </div>

      {showCreate && <CreateOutletModal onClose={() => setShowCreate(false)} />}
      {editOutlet && <EditOutletModal outlet={editOutlet} onClose={() => setEditOutlet(null)} />}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Remove Outlet"
        message={deleteTarget ? `Are you sure you want to remove "${deleteTarget.name}"? This will deactivate the outlet. All data will be preserved.` : ''}
        confirmLabel="Remove Outlet"
        variant="danger"
        loading={deleteMut.isPending}
        onConfirm={() => {
          if (deleteTarget) {
            deleteMut.mutate(deleteTarget.id, {
              onSuccess: () => { setDeleteTarget(null); if (selectedOutletId === deleteTarget.id && outlets && outlets.length > 1) { const next = outlets.find(o => o.id !== deleteTarget.id); if (next) setSelectedOutletId(next.id) } },
              onError: () => setDeleteTarget(null),
            })
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

function CreateOutletModal({ onClose }: { onClose: () => void }) {
  const user = useAuthStore(s => s.user)
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [openTime, setOpenTime] = useState('10:00')
  const [closeTime, setCloseTime] = useState('23:00')
  const createMut = useCreateOutlet()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMut.mutate({ brandId: user?.brandId ?? '', name, address, phone, openTime, closeTime }, { onSuccess: () => onClose() })
  }

  const errorMsg = createMut.error ? extractError(createMut.error, 'Failed to create outlet') : null

  return (
    <Modal isOpen onClose={onClose} title="Add New Outlet" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{errorMsg}</div>}
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Outlet Name</label>
          <input value={name} onChange={e => setName(e.target.value)} required className={inputCls} placeholder="e.g. Downtown Branch" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Address</label>
            <input value={address} onChange={e => setAddress(e.target.value)} className={inputCls} placeholder="Street address" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Phone</label>
            <input value={phone} onChange={e => setPhone(e.target.value)} className={inputCls} placeholder="+20 xxx xxx xxxx" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Open Time</label>
            <input type="time" value={openTime} onChange={e => setOpenTime(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Close Time</label>
            <input type="time" value={closeTime} onChange={e => setCloseTime(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
          <button type="submit" disabled={createMut.isPending}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
            {createMut.isPending && <Loader2 size={14} className="animate-spin" />}
            Create Outlet
          </button>
        </div>
      </form>
    </Modal>
  )
}

function EditOutletModal({ outlet, onClose }: { outlet: Outlet; onClose: () => void }) {
  const [tab, setTab] = useState<'general' | 'public'>('general')
  const [name, setName] = useState(outlet.name)
  const [address, setAddress] = useState(outlet.address ?? '')
  const [phone, setPhone] = useState(outlet.phone ?? '')
  const [openTime, setOpenTime] = useState(outlet.openTime)
  const [closeTime, setCloseTime] = useState(outlet.closeTime)
  const [slotDuration, setSlotDuration] = useState(outlet.slotDurationMin)
  const [bufferMin, setBufferMin] = useState(outlet.bufferMin)
  const [maxCovers, setMaxCovers] = useState(outlet.maxCoversPerSlot)
  const [largePartyThreshold, setLargePartyThreshold] = useState(outlet.largePartyThreshold)
  const [slug, setSlug] = useState(outlet.slug ?? '')
  const [description, setDescription] = useState(outlet.description ?? '')
  const [coverImageUrl, setCoverImageUrl] = useState(outlet.coverImageUrl ?? '')
  const [autoConfirm, setAutoConfirm] = useState(outlet.autoConfirmOnline ?? true)
  const [gallery, setGallery] = useState<string[]>(outlet.galleryImages ?? [])
  const [newImageUrl, setNewImageUrl] = useState('')
  const [cuisineType, setCuisineType] = useState(outlet.cuisineType ?? '')
  const [dressCode, setDressCode] = useState(outlet.dressCode ?? '')
  const [website, setWebsite] = useState(outlet.website ?? '')
  const [advanceBookingDays, setAdvanceBookingDays] = useState(outlet.advanceBookingDays ?? 60)
  const updateMut = useUpdateOutlet()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateMut.mutate({
      id: outlet.id,
      data: {
        name, address, phone, openTime, closeTime,
        slotDurationMin: slotDuration, bufferMin, maxCoversPerSlot: maxCovers,
        largePartyThreshold, largePartyWeight: outlet.largePartyWeight, isActive: true,
        slug: slug || undefined, description: description || undefined,
        coverImageUrl: coverImageUrl || undefined, autoConfirmOnline: autoConfirm,
        galleryImages: gallery, cuisineType: cuisineType || undefined,
        dressCode: dressCode || undefined, website: website || undefined,
        advanceBookingDays,
      },
    }, { onSuccess: () => onClose() })
  }

  const addGalleryImage = () => {
    if (newImageUrl.trim()) {
      setGallery(prev => [...prev, newImageUrl.trim()])
      setNewImageUrl('')
    }
  }

  const errorMsg = updateMut.error ? extractError(updateMut.error, 'Failed to update outlet') : null

  const tabCls = (t: string) => cn('px-4 py-2 text-sm font-medium rounded-t-lg transition border-b-2 -mb-px',
    tab === t ? 'text-orange-600 border-orange-500 bg-white' : 'text-gray-500 border-transparent hover:text-gray-700')

  return (
    <Modal isOpen onClose={onClose} title={`Edit ${outlet.name}`} size="lg">
      <div className="flex gap-1 border-b border-gray-200 mb-4">
        <button type="button" onClick={() => setTab('general')} className={tabCls('general')}>General</button>
        <button type="button" onClick={() => setTab('public')} className={tabCls('public')}>Public Page</button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{errorMsg}</div>}

        {tab === 'general' && (
          <>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Outlet Name</label>
              <input value={name} onChange={e => setName(e.target.value)} required className={inputCls} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Address</label>
                <input value={address} onChange={e => setAddress(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Phone</label>
                <input value={phone} onChange={e => setPhone(e.target.value)} className={inputCls} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Open Time</label>
                <input type="time" value={openTime} onChange={e => setOpenTime(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Close Time</label>
                <input type="time" value={closeTime} onChange={e => setCloseTime(e.target.value)} className={inputCls} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Slot Duration (min)</label>
                <input type="number" min={5} max={60} value={slotDuration} onChange={e => setSlotDuration(Number(e.target.value))} className={inputCls} />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Buffer (min)</label>
                <input type="number" min={0} max={60} value={bufferMin} onChange={e => setBufferMin(Number(e.target.value))} className={inputCls} />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Max Covers/Slot</label>
                <input type="number" min={1} value={maxCovers} onChange={e => setMaxCovers(Number(e.target.value))} className={inputCls} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Large Party Threshold</label>
              <input type="number" min={2} max={20} value={largePartyThreshold} onChange={e => setLargePartyThreshold(Number(e.target.value))} className="w-48 h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none" />
              <p className="text-xs text-gray-400 mt-1">Parties of this size or larger require manager approval</p>
            </div>
          </>
        )}

        {tab === 'public' && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">URL Slug</label>
                <input value={slug} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} className={inputCls} placeholder="my-restaurant" />
                <p className="text-xs text-gray-400 mt-1">Used in public booking URL: /book/{slug || 'outlet-id'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Advance Booking (days)</label>
                <input type="number" min={1} max={365} value={advanceBookingDays} onChange={e => setAdvanceBookingDays(Number(e.target.value))} className={inputCls} />
                <p className="text-xs text-gray-400 mt-1">How far ahead customers can book</p>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Description</label>
              <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className={inputCls + ' h-auto py-2'} placeholder="A short description shown on the public booking page..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Cuisine Type</label>
                <input value={cuisineType} onChange={e => setCuisineType(e.target.value)} className={inputCls} placeholder="e.g. Italian, Egyptian, Seafood" />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Dress Code</label>
                <input value={dressCode} onChange={e => setDressCode(e.target.value)} className={inputCls} placeholder="e.g. Smart Casual, Formal" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Website</label>
              <input value={website} onChange={e => setWebsite(e.target.value)} className={inputCls} placeholder="https://..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Cover Image URL</label>
              <input value={coverImageUrl} onChange={e => setCoverImageUrl(e.target.value)} className={inputCls} placeholder="https://..." />
              {coverImageUrl && <img src={coverImageUrl} alt="cover" className="mt-2 h-24 w-full object-cover rounded-lg border border-gray-200" />}
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Gallery Images</label>
              <div className="flex gap-2 mb-2">
                <input value={newImageUrl} onChange={e => setNewImageUrl(e.target.value)} className={inputCls} placeholder="Paste image URL..." onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addGalleryImage() } }} />
                <button type="button" onClick={addGalleryImage} className="px-3 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 transition shrink-0">Add</button>
              </div>
              {gallery.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {gallery.map((url, i) => (
                    <div key={i} className="relative group">
                      <img src={url} alt={`gallery-${i}`} className="h-20 w-full object-cover rounded-lg border border-gray-200" />
                      <button type="button" onClick={() => setGallery(prev => prev.filter((_, j) => j !== i))}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition">×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 pt-1">
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={autoConfirm} onChange={e => setAutoConfirm(e.target.checked)} className="sr-only peer" />
                <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:bg-orange-500 transition after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </label>
              <span className="text-sm text-gray-700">Auto-confirm online bookings</span>
            </div>
          </>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
          <button type="submit" disabled={updateMut.isPending}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
            {updateMut.isPending && <Loader2 size={14} className="animate-spin" />}
            Save Changes
          </button>
        </div>
      </form>
    </Modal>
  )
}

/* ──────────────────── PACING TAB ──────────────────── */

function PacingSettings() {
  const { selectedOutletId } = useOutletStore()

  const defaultMatrix = [
    { label: '1-2 pax', minPartySize: 1, maxPartySize: 2, duration: 60 },
    { label: '3-4 pax', minPartySize: 3, maxPartySize: 4, duration: 75 },
    { label: '5-6 pax', minPartySize: 5, maxPartySize: 6, duration: 90 },
    { label: '7-10 pax', minPartySize: 7, maxPartySize: 10, duration: 120 },
  ]

  const [matrix, setMatrix] = useState(defaultMatrix)
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!selectedOutletId) return
    api.get(`/outlets/${selectedOutletId}/turnover-matrix`).then(({ data }) => {
      if (Array.isArray(data) && data.length > 0) {
        setMatrix(data.map((d: any) => ({
          label: `${d.minPartySize}-${d.maxPartySize} pax`,
          minPartySize: d.minPartySize,
          maxPartySize: d.maxPartySize,
          duration: d.durationMin,
        })))
      }
      setLoaded(true)
    }).catch(() => {
      setLoaded(true)
    })
  }, [selectedOutletId])

  const updateDuration = (idx: number, val: number) => {
    setMatrix(prev => prev.map((m, i) => i === idx ? { ...m, duration: val } : m))
  }

  const handleSave = async () => {
    if (!selectedOutletId) return
    setSaving(true)
    try {
      await api.put(`/outlets/${selectedOutletId}/turnover-matrix`, matrix.map(m => ({
        minPartySize: m.minPartySize,
        maxPartySize: m.maxPartySize,
        durationMin: m.duration,
      })))
      toast('success', 'Turnover matrix saved')
    } catch (err: any) {
      toast('error', extractError(err, 'Failed to save turnover matrix'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-xl bg-white border border-gray-200 shadow-sm p-6 max-w-2xl">
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Pacing & Turnover</h3>
      <p className="text-sm text-gray-500 mb-6">Set how long each party size typically occupies a table.</p>

      <div className="space-y-4">
        <div className="rounded-xl bg-stone-50 border border-stone-200 p-4">
          <p className="text-sm font-medium text-gray-700 mb-3">Turnover Matrix (minutes)</p>
          <div className="grid grid-cols-4 gap-3">
            {matrix.map((m, idx) => (
              <div key={idx} className="bg-white rounded-lg p-3 border border-gray-200 text-center">
                <input
                  type="number"
                  min={15}
                  max={300}
                  step={5}
                  value={m.duration}
                  onChange={e => updateDuration(idx, Number(e.target.value))}
                  className="w-full text-lg font-bold text-gray-900 text-center bg-transparent border-0 focus:ring-0 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <p className="text-xs text-gray-500">{m.label}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-3">Values are in minutes. Includes buffer time between seatings.</p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving || !loaded}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          Save Turnover Matrix
        </button>
      </div>
    </div>
  )
}

/* ──────────────────── USERS TAB ──────────────────── */

function UsersSettings() {
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editUser, setEditUser] = useState<import('@/hooks/useUsers.ts').UserDto | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<import('@/hooks/useUsers.ts').UserDto | null>(null)
  const { data: outlets } = useOutlets()

  const { data: users, isLoading } = useUsers(search || undefined)
  const deactivateMut = useDeactivateUser()

  const roleColors: Record<string, string> = {
    Admin: 'bg-red-100 text-red-700',
    FBManager: 'bg-purple-100 text-purple-700',
    OutletManager: 'bg-blue-100 text-blue-700',
    Hostess: 'bg-orange-100 text-orange-700',
    GateChecker: 'bg-stone-100 text-stone-600',
  }

  const getOutletName = (id: string | null) => {
    if (!id || !outlets) return null
    return outlets.find(o => o.id === id)?.name ?? null
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">User Management</h3>
          <p className="text-sm text-gray-500">{users?.length ?? 0} staff member{(users?.length ?? 0) !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition">
          <UserPlus size={16} /> Add User
        </button>
      </div>

      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search users..."
          className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none transition" />
      </div>

      <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={24} className="animate-spin text-orange-500" />
          </div>
        ) : !users || users.length === 0 ? (
          <div className="py-16 text-center">
            <Users size={36} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm text-gray-500">No users found</p>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50/80 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Role</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Outlet</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-900">{u.name}</p>
                    <p className="text-xs text-gray-400">@{u.username}</p>
                  </td>
                  <td className="px-4 py-3">
                    {u.roles.map((r, i) => (
                      <span key={i} className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium', roleColors[r.roleName] ?? 'bg-gray-100 text-gray-600')}>
                        {r.roleName}
                      </span>
                    ))}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {u.roles[0]?.roleName === 'Admin' || u.roles[0]?.roleName === 'FBManager'
                      ? 'All outlets'
                      : u.roles.filter(r => r.outletId).length > 0
                        ? u.roles.filter(r => r.outletId).map(r => getOutletName(r.outletId!)).filter(Boolean).join(', ') || 'Specific'
                        : 'All outlets'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('text-xs font-medium', u.isActive ? 'text-emerald-600' : 'text-red-500')}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setEditUser(u)} className="p-1.5 rounded-lg hover:bg-gray-100 transition text-gray-400 hover:text-gray-600">
                        <Pencil size={14} />
                      </button>
                      {u.isActive && (
                        <button onClick={() => setDeactivateTarget(u)}
                          className="p-1.5 rounded-lg hover:bg-red-50 transition text-gray-400 hover:text-red-500">
                          <ShieldOff size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showCreate && <CreateUserModal onClose={() => setShowCreate(false)} />}
      {editUser && <EditUserModal user={editUser} onClose={() => setEditUser(null)} />}

      <ConfirmDialog
        isOpen={!!deactivateTarget}
        title="Deactivate User"
        message={deactivateTarget ? `Are you sure you want to deactivate ${deactivateTarget.name}? They will no longer be able to log in.` : ''}
        confirmLabel="Deactivate"
        variant="warning"
        loading={deactivateMut.isPending}
        onConfirm={() => {
          if (deactivateTarget) {
            deactivateMut.mutate(deactivateTarget.id, {
              onSuccess: () => setDeactivateTarget(null),
              onError: () => setDeactivateTarget(null),
            })
          }
        }}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  )
}

function CreateUserModal({ onClose }: { onClose: () => void }) {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState('Hostess')
  const [selectedOutlets, setSelectedOutlets] = useState<string[]>([])
  const { data: outlets } = useOutlets()
  const { data: roles } = useRoles()

  const createMut = useCreateUser()

  const needsOutlet = !['Admin', 'FBManager'].includes(role)

  const toggleOutlet = (id: string) => {
    setSelectedOutlets(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }
  const selectAll = () => setSelectedOutlets(outlets?.map(o => o.id) ?? [])
  const deselectAll = () => setSelectedOutlets([])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMut.mutate(
      { username, email, password: password || undefined, name, role, outletIds: needsOutlet && selectedOutlets.length > 0 ? selectedOutlets : undefined },
      { onSuccess: () => onClose() },
    )
  }

  const errorMsg = createMut.error ? extractError(createMut.error, 'Failed to create user') : null

  return (
    <Modal isOpen onClose={onClose} title="Add Staff Member" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{errorMsg}</div>}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Full Name</label>
            <input value={name} onChange={e => setName(e.target.value)} required className={inputCls} placeholder="Full name" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Username</label>
            <input value={username} onChange={e => setUsername(e.target.value)} required className={inputCls} placeholder="username" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Email</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className={inputCls} placeholder="user@restaurant.com" />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Password</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} minLength={6} className={inputCls} placeholder="Leave empty to use default password" />
          <p className="text-xs text-gray-400 mt-1 flex items-center gap-1"><KeyRound size={11} /> If left empty, the default password from Configuration will be used</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Role</label>
          <select value={role} onChange={e => setRole(e.target.value)} className={inputCls}>
            {roles?.map(r => (
              <option key={r.id} value={r.name}>{r.name}{r.description ? ` — ${r.description}` : ''}</option>
            ))}
          </select>
        </div>
        {needsOutlet && outlets && outlets.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-zinc-700">Assigned Outlets</label>
              <div className="flex gap-2">
                <button type="button" onClick={selectAll} className="text-[10px] font-medium text-orange-600 hover:text-orange-700">Select All</button>
                <span className="text-gray-300">|</span>
                <button type="button" onClick={deselectAll} className="text-[10px] font-medium text-gray-500 hover:text-gray-700">Deselect All</button>
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3 max-h-40 overflow-y-auto space-y-1.5">
              {outlets.map(o => (
                <label key={o.id} className="flex items-center gap-2.5 cursor-pointer hover:bg-white rounded-lg px-2 py-1.5 transition">
                  <input type="checkbox" checked={selectedOutlets.includes(o.id)} onChange={() => toggleOutlet(o.id)}
                    className="rounded border-gray-300 text-orange-500 focus:ring-orange-500" />
                  <span className="text-sm text-gray-700">{o.name}</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-1">
              {selectedOutlets.length === 0 ? 'No outlets selected — user will have access to all outlets' : `${selectedOutlets.length} outlet${selectedOutlets.length > 1 ? 's' : ''} selected`}
            </p>
          </div>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
          <button type="submit" disabled={createMut.isPending}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
            {createMut.isPending && <Loader2 size={14} className="animate-spin" />}
            Add User
          </button>
        </div>
      </form>
    </Modal>
  )
}

/* ──────────────────── TAGS TAB ──────────────────── */

interface TagDef { id: string; name: string; color: string; scope: string; isActive: boolean }

function TagsSettings() {
  const { data: tags, isLoading, refetch } = useQuery<TagDef[]>({
    queryKey: ['tags'],
    queryFn: async () => { const { data } = await api.get('/tags'); return data },
  })
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [color, setColor] = useState('#EA580C')
  const [scope, setScope] = useState('Guest')
  const [saving, setSaving] = useState(false)

  const handleCreate = async () => {
    setSaving(true)
    try {
      await api.post('/tags', { name: name.trim(), color, scope })
      toast('success', 'Tag created')
      setShowCreate(false); setName(''); setColor('#EA580C')
      refetch()
    } catch (e: any) { toast('error', extractError(e, 'Failed to create tag')) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id: string) => {
    try { await api.delete(`/tags/${id}`); toast('success', 'Tag deleted'); refetch() } catch { toast('error', 'Failed to delete tag') }
  }

  const colors = ['#EA580C', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#6b7280']

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Tags</h3>
          <p className="text-sm text-gray-500">Manage tags for guests and reservations</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition">
          <Plus size={14} /> New Tag
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 size={20} className="animate-spin text-orange-500" /></div>
      ) : !tags || tags.length === 0 ? (
        <div className="rounded-xl bg-white border border-gray-200 shadow-sm py-12 text-center"><Tag size={32} className="mx-auto text-gray-300 mb-2" /><p className="text-sm text-gray-400">No tags yet</p></div>
      ) : (
        <div className="space-y-5">
          {/* Guest Tags */}
          <div>
            <h4 className="text-xs font-semibold text-emerald-600 uppercase tracking-wider mb-2 px-1 flex items-center gap-1.5">
              <Users size={12} /> Customer Tags
            </h4>
            <p className="text-[11px] text-gray-400 mb-2 px-1">Persist with the customer across all reservations</p>
            <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
              {tags.filter(t => t.scope === 'Guest').length === 0 ? (
                <div className="py-6 text-center text-xs text-gray-400">No customer tags yet</div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {tags.filter(t => t.scope === 'Guest').map(tag => (
                    <div key={tag.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50/50 transition group">
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: tag.color }} />
                      <span className="text-sm font-medium text-gray-900 flex-1">{tag.name}</span>
                      <button onClick={() => handleDelete(tag.id)}
                        className="p-1 rounded hover:bg-red-100 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          {/* Reservation Tags */}
          <div>
            <h4 className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-2 px-1 flex items-center gap-1.5">
              <Calendar size={12} /> Reservation Tags
            </h4>
            <p className="text-[11px] text-gray-400 mb-2 px-1">Applied per-reservation only, do not persist with the customer</p>
            <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
              {tags.filter(t => t.scope === 'Reservation').length === 0 ? (
                <div className="py-6 text-center text-xs text-gray-400">No reservation tags yet</div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {tags.filter(t => t.scope === 'Reservation').map(tag => (
                    <div key={tag.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50/50 transition group">
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: tag.color }} />
                      <span className="text-sm font-medium text-gray-900 flex-1">{tag.name}</span>
                      <button onClick={() => handleDelete(tag.id)}
                        className="p-1 rounded hover:bg-red-100 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showCreate && (
        <Modal isOpen onClose={() => setShowCreate(false)} title="Create Tag" size="sm">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Name</label>
              <input value={name} onChange={e => setName(e.target.value)} className={inputCls} placeholder="e.g. Regular, VIP Event" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Color</label>
              <div className="flex gap-2">
                {colors.map(c => (
                  <button key={c} onClick={() => setColor(c)}
                    className={cn('w-8 h-8 rounded-full border-2 transition', color === c ? 'border-gray-900 scale-110' : 'border-transparent')}
                    style={{ backgroundColor: c }} />
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Scope</label>
              <select value={scope} onChange={e => setScope(e.target.value)} className={inputCls}>
                <option value="Guest">Guest</option><option value="Reservation">Reservation</option>
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
              <button onClick={handleCreate} disabled={saving || !name.trim()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
                {saving && <Loader2 size={14} className="animate-spin" />} Create Tag
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ──────────────────── BLACKOUT DATES TAB ──────────────────── */

interface BlackoutEntry { id: string; outletId: string; date: string; reason: string | null; blockType: string }

function BlackoutDatesSettings() {
  const { selectedOutletId } = useOutletStore()
  const { data: blackouts, isLoading, refetch } = useQuery<BlackoutEntry[]>({
    queryKey: ['blackout-dates', selectedOutletId],
    queryFn: async () => { const { data } = await api.get('/blackout-dates', { params: { outletId: selectedOutletId } }); return data },
    enabled: !!selectedOutletId,
  })
  const [showAdd, setShowAdd] = useState(false)
  const [newDate, setNewDate] = useState('')
  const [newReason, setNewReason] = useState('')
  const [newType, setNewType] = useState('Full')
  const [saving, setSaving] = useState(false)

  const handleAdd = async () => {
    if (!newDate || !selectedOutletId) return
    setSaving(true)
    try {
      await api.post('/blackout-dates', { outletId: selectedOutletId, date: newDate, reason: newReason || undefined, blockType: newType })
      toast('success', 'Blackout date added')
      setShowAdd(false); setNewDate(''); setNewReason(''); setNewType('Full')
      refetch()
    } catch (e: any) { toast('error', extractError(e, 'Failed to add blackout date')) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id: string) => {
    try { await api.delete(`/blackout-dates/${id}`); toast('success', 'Blackout date removed'); refetch() } catch { toast('error', 'Failed to remove') }
  }

  const today = new Date().toISOString().split('T')[0]
  const upcoming = (blackouts ?? []).filter(b => b.date >= today)
  const past = (blackouts ?? []).filter(b => b.date < today)

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Blackout Dates</h3>
          <p className="text-sm text-gray-500">Block specific dates from online booking — guests won't see availability for these dates</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition">
          <Plus size={14} /> Add Date
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 size={20} className="animate-spin text-orange-500" /></div>
      ) : !blackouts || blackouts.length === 0 ? (
        <div className="rounded-xl bg-white border border-gray-200 shadow-sm py-12 text-center">
          <Ban size={32} className="mx-auto text-gray-300 mb-2" />
          <p className="text-sm text-gray-400">No blackout dates set</p>
        </div>
      ) : (
        <div className="space-y-4">
          {upcoming.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-red-600 uppercase tracking-wider mb-2 px-1">Upcoming Blackout Dates</h4>
              <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden divide-y divide-gray-100">
                {upcoming.map(b => (
                  <div key={b.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50/50 transition group">
                    <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center font-semibold text-sm shrink-0">
                      {new Date(b.date + 'T00:00:00').getDate()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">
                        {new Date(b.date + 'T00:00:00').toLocaleDateString('en-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                      <p className="text-xs text-gray-400">{b.reason || 'No reason specified'} · {b.blockType}</p>
                    </div>
                    <button onClick={() => handleDelete(b.id)}
                      className="p-1.5 rounded hover:bg-red-100 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          {past.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-1">Past Blackout Dates</h4>
              <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden divide-y divide-gray-100 opacity-60">
                {past.map(b => (
                  <div key={b.id} className="flex items-center gap-3 px-4 py-3 group">
                    <div className="w-10 h-10 rounded-lg bg-gray-50 text-gray-400 flex items-center justify-center font-semibold text-sm shrink-0">
                      {new Date(b.date + 'T00:00:00').getDate()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-500">
                        {new Date(b.date + 'T00:00:00').toLocaleDateString('en-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                      <p className="text-xs text-gray-300">{b.reason || 'No reason'}</p>
                    </div>
                    <button onClick={() => handleDelete(b.id)}
                      className="p-1 rounded hover:bg-red-100 text-gray-200 hover:text-red-500 opacity-0 group-hover:opacity-100 transition">
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {showAdd && (
        <Modal isOpen onClose={() => setShowAdd(false)} title="Add Blackout Date" size="sm">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Date</label>
              <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} min={today} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Reason (optional)</label>
              <input value={newReason} onChange={e => setNewReason(e.target.value)} className={inputCls} placeholder="e.g. Private event, Holiday, Renovation" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Block Type</label>
              <select value={newType} onChange={e => setNewType(e.target.value)} className={inputCls}>
                <option value="Full">Full Day (no bookings)</option>
                <option value="OnlineOnly">Online Only (staff can still book)</option>
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
              <button onClick={handleAdd} disabled={saving || !newDate}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
                {saving && <Loader2 size={14} className="animate-spin" />} Block Date
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ──────────────────── TEMPLATES TAB ──────────────────── */

interface TemplateDef { id: string; name: string; channel: string; subject: string; body: string; triggerEvent: string; isActive: boolean }

function TemplatesSettings() {
  const { data: templates, isLoading, refetch } = useQuery<TemplateDef[]>({
    queryKey: ['notification-templates'],
    queryFn: async () => { const { data } = await api.get('/notification-templates'); return data },
  })
  const [showCreate, setShowCreate] = useState(false)
  const [editTpl, setEditTpl] = useState<TemplateDef | null>(null)
  const [form, setForm] = useState({ name: '', channel: 'Email', subject: '', body: '', triggerEvent: 'Confirmed' })
  const [saving, setSaving] = useState(false)

  const triggerEvents = ['Confirmed', 'Cancelled', 'Reminder', 'NoShow', 'CheckedIn', 'WaitlistNotify']

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editTpl) {
        await api.put(`/notification-templates/${editTpl.id}`, form)
        toast('success', 'Template updated')
      } else {
        await api.post('/notification-templates', form)
        toast('success', 'Template created')
      }
      setShowCreate(false); setEditTpl(null); setForm({ name: '', channel: 'Email', subject: '', body: '', triggerEvent: 'Confirmed' })
      refetch()
    } catch (e: any) { toast('error', extractError(e, 'Failed to save template')) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id: string) => {
    try { await api.delete(`/notification-templates/${id}`); toast('success', 'Template deleted'); refetch() } catch { toast('error', 'Failed to delete') }
  }

  const openEdit = (t: TemplateDef) => {
    setEditTpl(t)
    setForm({ name: t.name, channel: t.channel, subject: t.subject, body: t.body, triggerEvent: t.triggerEvent })
    setShowCreate(true)
  }

  const channelBadge = (ch: string) => ch === 'Email' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Notification Templates</h3>
          <p className="text-sm text-gray-500">Configure email and SMS templates for reservation events</p>
        </div>
        <button onClick={() => { setEditTpl(null); setForm({ name: '', channel: 'Email', subject: '', body: '', triggerEvent: 'Confirmed' }); setShowCreate(true) }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition">
          <Plus size={14} /> New Template
        </button>
      </div>

      <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 size={20} className="animate-spin text-orange-500" /></div>
        ) : !templates || templates.length === 0 ? (
          <div className="py-12 text-center"><Mail size={32} className="mx-auto text-gray-300 mb-2" /><p className="text-sm text-gray-400">No templates configured</p></div>
        ) : (
          <div className="divide-y divide-gray-100">
            {templates.map(t => (
              <div key={t.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50/50 transition group">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900">{t.name}</span>
                    <span className={cn('text-[10px] rounded-full px-2 py-0.5 font-medium', channelBadge(t.channel))}>{t.channel}</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">Trigger: {t.triggerEvent} · {t.subject || '(no subject)'}</p>
                </div>
                <button onClick={() => openEdit(t)} className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition"><Pencil size={13} /></button>
                <button onClick={() => handleDelete(t.id)} className="p-1 rounded hover:bg-red-100 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"><Trash2 size={13} /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <Modal isOpen onClose={() => { setShowCreate(false); setEditTpl(null) }} title={editTpl ? 'Edit Template' : 'Create Template'} size="lg">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Name</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={inputCls} placeholder="Reservation Confirmed" />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1.5">Channel</label>
                <select value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value })} className={inputCls}>
                  <option value="Email">Email</option><option value="SMS">SMS</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Trigger Event</label>
              <select value={form.triggerEvent} onChange={e => setForm({ ...form, triggerEvent: e.target.value })} className={inputCls}>
                {triggerEvents.map(e => <option key={e} value={e}>{e}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Subject</label>
              <input value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} className={inputCls} placeholder="Your reservation at {{outlet_name}}" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Body</label>
              <textarea value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} rows={6}
                className={inputCls + ' h-auto py-3'} placeholder="Hi {{guest_name}},&#10;&#10;Your reservation for {{party_size}} on {{date}} at {{time}} has been confirmed.&#10;&#10;Confirmation Code: {{code}}" />
              <p className="text-[10px] text-gray-400 mt-1">Placeholders: {'{{guest_name}}, {{outlet_name}}, {{date}}, {{time}}, {{party_size}}, {{code}}'}</p>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => { setShowCreate(false); setEditTpl(null) }} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
              <button onClick={handleSave} disabled={saving || !form.name.trim()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
                {saving && <Loader2 size={14} className="animate-spin" />} {editTpl ? 'Save Changes' : 'Create Template'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ──────────────────── CONFIG TAB ──────────────────── */

interface ConfigEntry { id: string; outletId: string | null; key: string; value: string; description: string | null }

const presetConfigs: { key: string; label: string; description: string; type: 'toggle' | 'number' | 'text'; default: string; group: string }[] = [
  // Security
  { key: 'default_password', label: 'Default Password', description: 'Password assigned to new users and when resetting a user\'s password. Min 6 characters.', type: 'text', default: 'Reserva@123', group: 'Security' },
  // Booking Rules
  { key: 'auto_confirm_online', label: 'Auto-Confirm Online Bookings', description: 'Automatically confirm reservations made through public booking', type: 'toggle', default: 'false', group: 'Booking Rules' },
  { key: 'require_phone_for_booking', label: 'Require Phone for Booking', description: 'Phone number mandatory when making a reservation', type: 'toggle', default: 'true', group: 'Booking Rules' },
  { key: 'allow_guest_cancellation', label: 'Allow Guest Self-Cancellation', description: 'Let guests cancel their own reservations via confirmation link', type: 'toggle', default: 'true', group: 'Booking Rules' },
  { key: 'enable_waitlist', label: 'Enable Waitlist', description: 'Show waitlist functionality when fully booked', type: 'toggle', default: 'true', group: 'Booking Rules' },
  { key: 'max_booking_days_ahead', label: 'Max Booking Days Ahead', description: 'How many days in advance guests can book (enforced on public page)', type: 'number', default: '30', group: 'Booking Rules' },
  { key: 'max_party_size', label: 'Max Party Size (Online)', description: 'Maximum covers per online reservation (enforced on public page)', type: 'number', default: '12', group: 'Booking Rules' },
  { key: 'min_advance_booking_hours', label: 'Min Advance Booking (hours)', description: 'Minimum hours before a slot for online booking', type: 'number', default: '1', group: 'Booking Rules' },
  { key: 'cancellation_window_hours', label: 'Cancellation Window (hours)', description: 'Minimum hours before reservation for free cancellation', type: 'number', default: '2', group: 'Booking Rules' },
  { key: 'default_reservation_duration', label: 'Default Duration (min)', description: 'Default reservation duration when no turnover matrix match', type: 'number', default: '90', group: 'Booking Rules' },
  // Notifications
  { key: 'send_confirmation_email', label: 'Send Confirmation Email', description: 'Automatically email guests when reservation is confirmed', type: 'toggle', default: 'true', group: 'Notifications' },
  { key: 'send_reminder_email', label: 'Send Reminder Email', description: 'Email guests a reminder before their reservation', type: 'toggle', default: 'false', group: 'Notifications' },
  { key: 'reminder_hours_before', label: 'Reminder Hours Before', description: 'Hours before reservation to send reminder', type: 'number', default: '24', group: 'Notifications' },
  { key: 'send_noshow_notification', label: 'Notify on No-Show', description: 'Alert managers when a guest is marked as no-show', type: 'toggle', default: 'true', group: 'Notifications' },
  // Guest Intelligence
  { key: 'frequent_guest_threshold', label: 'Frequent Guest Threshold', description: 'Number of visits to auto-tag as Frequent Guest', type: 'number', default: '10', group: 'Guest Intelligence' },
  { key: 'big_spender_threshold', label: 'Big Spender Threshold (EGP)', description: 'Lifetime spend amount (EGP) to auto-tag guest as Big Spender', type: 'number', default: '5000', group: 'Guest Intelligence' },
  { key: 'noshow_warning_threshold', label: 'No-Show Warning Threshold', description: 'Number of no-shows before flagging a guest', type: 'number', default: '3', group: 'Guest Intelligence' },
  { key: 'auto_vip_after_visits', label: 'Auto-VIP After Visits', description: 'Auto-promote guest to Silver VIP after this many visits (0 = disabled)', type: 'number', default: '0', group: 'Guest Intelligence' },
  { key: 'enable_auto_tagging', label: 'Enable Auto-Tagging', description: 'Automatically tag guests based on visit frequency and behavior', type: 'toggle', default: 'true', group: 'Guest Intelligence' },
]

function DebouncedNumberInput({ value, disabled, onSave }: { value: string; disabled: boolean; onSave: (val: string) => void }) {
  const [local, setLocal] = useState(value)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestSave = useRef(onSave)
  latestSave.current = onSave

  useEffect(() => { setLocal(value) }, [value])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    setLocal(v)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => { latestSave.current(v) }, 800)
  }

  const handleBlur = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (local !== value) latestSave.current(local)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (timerRef.current) clearTimeout(timerRef.current)
      latestSave.current(local)
    }
  }

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={local}
      onChange={handleChange}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      disabled={disabled}
      className="w-20 h-8 rounded-lg border border-zinc-200 px-3 text-sm text-center focus:border-orange-400 focus:ring-1 focus:ring-orange-500/20 focus:outline-none"
    />
  )
}

function DebouncedTextInput({ value, disabled, onSave }: { value: string; disabled: boolean; onSave: (val: string) => void }) {
  const [local, setLocal] = useState(value)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestSave = useRef(onSave)
  latestSave.current = onSave

  useEffect(() => { setLocal(value) }, [value])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    setLocal(v)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => { latestSave.current(v) }, 800)
  }

  const handleBlur = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (local !== value) latestSave.current(local)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (timerRef.current) clearTimeout(timerRef.current)
      latestSave.current(local)
    }
  }

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])

  return (
    <input
      type="text"
      value={local}
      onChange={handleChange}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      disabled={disabled}
      className="w-40 h-8 rounded-lg border border-zinc-200 px-3 text-sm focus:border-orange-400 focus:ring-1 focus:ring-orange-500/20 focus:outline-none"
    />
  )
}

function ConfigSettings() {
  const { selectedOutletId } = useOutletStore()
  const { data: configs, isLoading, refetch } = useQuery<ConfigEntry[]>({
    queryKey: ['config', selectedOutletId],
    queryFn: async () => { const { data } = await api.get('/config', { params: { outletId: selectedOutletId } }); return data },
  })
  const [showAdd, setShowAdd] = useState(false)
  const [newKey, setNewKey] = useState('')
  const [newValue, setNewValue] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [savingKey, setSavingKey] = useState<string | null>(null)

  const getConfigValue = (key: string, defaultVal: string) => {
    const entry = configs?.find(c => c.key === key)
    return entry?.value ?? defaultVal
  }

  const savePreset = async (key: string, value: string, description: string) => {
    setSavingKey(key)
    try {
      await api.post('/config', { outletId: selectedOutletId, key, value, description })
      refetch()
    } catch (e: any) { toast('error', extractError(e, 'Failed to save')) }
    finally { setSavingKey(null) }
  }

  const handleAdd = async () => {
    setSaving(true)
    try {
      await api.post('/config', { outletId: selectedOutletId, key: newKey.trim(), value: newValue.trim(), description: newDesc.trim() || undefined })
      toast('success', 'Config saved')
      setShowAdd(false); setNewKey(''); setNewValue(''); setNewDesc('')
      refetch()
    } catch (e: any) { toast('error', extractError(e, 'Failed to save config')) }
    finally { setSaving(false) }
  }

  const handleUpdate = async (key: string) => {
    try {
      await api.post('/config', { outletId: selectedOutletId, key, value: editValue.trim() })
      toast('success', 'Config updated')
      setEditingId(null)
      refetch()
    } catch { toast('error', 'Failed to update') }
  }

  const handleDelete = async (id: string) => {
    try { await api.delete(`/config/${id}`); toast('success', 'Config deleted'); refetch() } catch { toast('error', 'Failed to delete') }
  }

  const customConfigs = configs?.filter(c => !presetConfigs.some(p => p.key === c.key)) ?? []

  return (
    <div className="max-w-3xl space-y-6">
      <div className="mb-8">
        <PacingSettings />
      </div>

      {/* ─── Quick Settings (preset toggles & numbers) ─── */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-1">Quick Settings</h3>
        <p className="text-sm text-gray-500 mb-4">Common configuration options for your outlet — changes take effect immediately</p>
        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 size={20} className="animate-spin text-orange-500" /></div>
        ) : (
          [...new Set(presetConfigs.map(p => p.group))].map(group => (
            <div key={group} className="mb-5">
              <h4 className="text-xs font-semibold text-orange-600 uppercase tracking-wider mb-2 px-1">{group}</h4>
              <div className="rounded-xl bg-white border border-gray-200 shadow-sm divide-y divide-gray-100">
                {presetConfigs.filter(p => p.group === group).map(preset => {
                  const currentVal = getConfigValue(preset.key, preset.default)
                  const isSaving = savingKey === preset.key
                  return (
                    <div key={preset.key} className="flex items-center gap-4 px-5 py-3.5">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800">{preset.label}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{preset.description}</p>
                      </div>
                      {preset.type === 'toggle' ? (
                        <button
                          disabled={isSaving}
                          onClick={() => savePreset(preset.key, currentVal === 'true' ? 'false' : 'true', preset.description)}
                          className={cn(
                            'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-50',
                            currentVal === 'true' ? 'bg-orange-500' : 'bg-gray-200',
                          )}
                        >
                          <span className={cn(
                            'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transform transition duration-200',
                            currentVal === 'true' ? 'translate-x-5' : 'translate-x-0',
                          )} />
                        </button>
                      ) : preset.type === 'text' ? (
                        <DebouncedTextInput
                          value={currentVal}
                          disabled={isSaving}
                          onSave={(val) => savePreset(preset.key, val, preset.description)}
                        />
                      ) : (
                        <DebouncedNumberInput
                          value={currentVal}
                          disabled={isSaving}
                          onSave={(val) => savePreset(preset.key, val, preset.description)}
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* ─── Custom Key-Value Settings ─── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Custom Configuration</h3>
            <p className="text-sm text-gray-500">Additional key-value settings</p>
          </div>
          <button onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition">
            <Plus size={14} /> Add Setting
          </button>
        </div>

        <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 size={20} className="animate-spin text-orange-500" /></div>
          ) : customConfigs.length === 0 ? (
            <div className="py-12 text-center"><Settings2 size={32} className="mx-auto text-gray-300 mb-2" /><p className="text-sm text-gray-400">No custom configuration entries yet</p></div>
          ) : (
            <div className="divide-y divide-gray-100">
              {customConfigs.map(c => (
                <div key={c.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50/50 transition group">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-orange-600 bg-orange-50 px-2 py-0.5 rounded">{c.key}</span>
                    </div>
                    {editingId === c.id ? (
                      <div className="flex gap-2 mt-1.5">
                        <input value={editValue} onChange={e => setEditValue(e.target.value)}
                          className="flex-1 h-8 rounded-lg border border-zinc-200 px-3 text-xs focus:border-orange-400 focus:outline-none" autoFocus />
                        <button onClick={() => handleUpdate(c.key)} className="px-3 py-1 rounded-lg text-xs font-medium text-white bg-orange-500 hover:bg-orange-600 transition">Save</button>
                        <button onClick={() => setEditingId(null)} className="px-3 py-1 rounded-lg text-xs font-medium text-zinc-600 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-700 mt-0.5">{c.value}</p>
                    )}
                    {c.description && <p className="text-[10px] text-gray-400 mt-0.5">{c.description}</p>}
                  </div>
                  {editingId !== c.id && (
                    <>
                      <button onClick={() => { setEditingId(c.id); setEditValue(c.value) }}
                        className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition"><Pencil size={13} /></button>
                      <button onClick={() => handleDelete(c.id)}
                        className="p-1 rounded hover:bg-red-100 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"><Trash2 size={13} /></button>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showAdd && (
        <Modal isOpen onClose={() => setShowAdd(false)} title="Add Configuration" size="sm">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Key</label>
              <input value={newKey} onChange={e => setNewKey(e.target.value)} className={inputCls} placeholder="e.g. max_booking_days_ahead" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Value</label>
              <input value={newValue} onChange={e => setNewValue(e.target.value)} className={inputCls} placeholder="e.g. 30" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1.5">Description (optional)</label>
              <input value={newDesc} onChange={e => setNewDesc(e.target.value)} className={inputCls} placeholder="How many days in advance guests can book" />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
              <button onClick={handleAdd} disabled={saving || !newKey.trim() || !newValue.trim()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
                {saving && <Loader2 size={14} className="animate-spin" />} Save Setting
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ──────────────────── AUDIT LOG TAB ──────────────────── */

interface AuditLogEntry {
  id: string
  userId: string | null
  userName: string | null
  action: string
  entityType: string
  entityId: string | null
  oldValue: string | null
  newValue: string | null
  ipAddress: string | null
  timestamp: string
}

function AuditLogViewer() {
  const [entityType, setEntityType] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 30

  const { data: entityTypes } = useQuery<string[]>({
    queryKey: ['audit-logs', 'entity-types'],
    queryFn: async () => {
      const { data } = await api.get('/audit-logs/entity-types')
      return data
    },
  })

  const { data, isLoading } = useQuery<{ data: AuditLogEntry[]; total: number }>({
    queryKey: ['audit-logs', entityType, actionFilter, page],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (entityType) params.set('entityType', entityType)
      if (actionFilter) params.set('action', actionFilter)
      params.set('page', String(page))
      params.set('pageSize', String(pageSize))
      const { data } = await api.get(`/audit-logs?${params}`)
      return data
    },
  })

  const logs = data?.data ?? []
  const total = data?.total ?? 0
  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="max-w-5xl">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Activity Log</h3>
        <p className="text-sm text-gray-500">{total} log entries</p>
      </div>

      <div className="flex gap-3 mb-4">
        <select value={entityType} onChange={e => { setEntityType(e.target.value); setPage(1) }} className={cn(inputCls, 'w-48')}>
          <option value="">All Entity Types</option>
          {(entityTypes ?? []).map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" value={actionFilter} onChange={e => { setActionFilter(e.target.value); setPage(1) }}
            placeholder="Filter by action..."
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none transition" />
        </div>
      </div>

      <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><Loader2 size={24} className="animate-spin text-orange-500" /></div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center">
            <ScrollText size={36} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm text-gray-500">No audit log entries found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {logs.map(log => (
              <div key={log.id} className="px-4 py-3 hover:bg-gray-50/50 transition">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-sm font-medium text-gray-900">{log.action}</span>
                      <span className="text-[10px] rounded-full bg-stone-100 text-stone-600 px-2 py-0.5 font-medium">{log.entityType}</span>
                    </div>
                    <p className="text-xs text-gray-500">
                      by {log.userName ?? 'System'}
                      {log.entityId && <span className="text-gray-300"> · {log.entityId.slice(0, 8)}...</span>}
                      {log.ipAddress && <span className="text-gray-300"> · {log.ipAddress}</span>}
                    </p>
                  </div>
                  <p className="text-[10px] text-gray-400 shrink-0">
                    {new Date(log.timestamp).toLocaleString('en-EG', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3">
            <p className="text-xs text-gray-500">Page {page} of {totalPages} ({total} entries)</p>
            <div className="flex gap-1">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition"><ChevronLeft size={14} /></button>
              <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition"><ChevronRight size={14} /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function EditUserModal({ user, onClose }: { user: import('@/hooks/useUsers.ts').UserDto; onClose: () => void }) {
  const [name, setName] = useState(user.name)
  const [role, setRole] = useState(user.roles[0]?.roleName ?? 'Hostess')
  const [selectedOutlets, setSelectedOutlets] = useState<string[]>(
    user.roles.filter(r => r.outletId).map(r => r.outletId as string)
  )
  const [isActive, setIsActive] = useState(user.isActive)
  const [newPassword, setNewPassword] = useState('')
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const { data: outlets } = useOutlets()
  const { data: roles } = useRoles()

  const updateMut = useUpdateUser()
  const resetPwdMut = useResetUserPassword()

  const needsOutlet = !['Admin', 'FBManager'].includes(role)

  const toggleOutlet = (id: string) => {
    setSelectedOutlets(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }
  const selectAll = () => setSelectedOutlets(outlets?.map(o => o.id) ?? [])
  const deselectAll = () => setSelectedOutlets([])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateMut.mutate(
      { id: user.id, data: { name, isActive, role, outletIds: needsOutlet && selectedOutlets.length > 0 ? selectedOutlets : undefined, newPassword: newPassword || undefined } },
      { onSuccess: () => onClose() },
    )
  }

  const handleResetPassword = () => {
    resetPwdMut.mutate(user.id, {
      onSuccess: () => setShowResetConfirm(false),
    })
  }

  const errorMsg = updateMut.error ? extractError(updateMut.error, 'Failed to update user') : null

  return (
    <Modal isOpen onClose={onClose} title={`Edit ${user.name}`} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{errorMsg}</div>}
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Full Name</label>
          <input value={name} onChange={e => setName(e.target.value)} required className={inputCls} placeholder="Full name" />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Role</label>
          <select value={role} onChange={e => setRole(e.target.value)} className={inputCls}>
            {roles?.map(r => (
              <option key={r.id} value={r.name}>{r.name}{r.description ? ` — ${r.description}` : ''}</option>
            ))}
          </select>
        </div>
        {needsOutlet && outlets && outlets.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-zinc-700">Assigned Outlets</label>
              <div className="flex gap-2">
                <button type="button" onClick={selectAll} className="text-[10px] font-medium text-orange-600 hover:text-orange-700">Select All</button>
                <span className="text-gray-300">|</span>
                <button type="button" onClick={deselectAll} className="text-[10px] font-medium text-gray-500 hover:text-gray-700">Deselect All</button>
              </div>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3 max-h-40 overflow-y-auto space-y-1.5">
              {outlets.map(o => (
                <label key={o.id} className="flex items-center gap-2.5 cursor-pointer hover:bg-white rounded-lg px-2 py-1.5 transition">
                  <input type="checkbox" checked={selectedOutlets.includes(o.id)} onChange={() => toggleOutlet(o.id)}
                    className="rounded border-gray-300 text-orange-500 focus:ring-orange-500" />
                  <span className="text-sm text-gray-700">{o.name}</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-1">
              {selectedOutlets.length === 0 ? 'No outlets selected — user will have access to all outlets' : `${selectedOutlets.length} outlet${selectedOutlets.length > 1 ? 's' : ''} selected`}
            </p>
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">New Password (leave empty to keep)</label>
          <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className={inputCls} placeholder="Enter new password..." />
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="flex items-center gap-1.5 text-xs font-medium text-orange-600 hover:text-orange-700 transition"
            >
              <KeyRound size={12} />
              Reset to Default Password
            </button>
          </div>
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)}
            className="rounded border-gray-300 text-orange-500 focus:ring-orange-500" />
          <span className="text-sm text-gray-700">Active</span>
        </label>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
          <button type="submit" disabled={updateMut.isPending}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
            {updateMut.isPending && <Loader2 size={14} className="animate-spin" />}
            Save Changes
          </button>
        </div>
      </form>

      <ConfirmDialog
        isOpen={showResetConfirm}
        title="Reset Password"
        message={`Are you sure you want to reset ${user.name}'s password to the default password? They will need to use the default password to log in.`}
        confirmLabel="Reset Password"
        variant="warning"
        loading={resetPwdMut.isPending}
        onConfirm={handleResetPassword}
        onCancel={() => setShowResetConfirm(false)}
      />
    </Modal>
  )
}

/* ──────────────────── ROLES & PERMISSIONS TAB ──────────────────── */

interface RoleDtoLocal {
  id: string
  name: string
  description: string | null
  isSystem: boolean
  permissions: string
  userCount: number
}

function RolesSettings() {
  const { data: roles, isLoading } = useRoles()
  const { data: permissionGroups } = usePermissions()
  const [expandedRole, setExpandedRole] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [editingRole, setEditingRole] = useState<RoleDtoLocal | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<RoleDtoLocal | null>(null)
  const deleteMut = useDeleteRole()
  const updateMut = useUpdateRole()

  const toggleExpand = (id: string) => {
    setExpandedRole(prev => prev === id ? null : id)
  }

  const handleDelete = () => {
    if (!deleteConfirm) return
    deleteMut.mutate(deleteConfirm.id, {
      onSuccess: () => setDeleteConfirm(null),
    })
  }

  const handlePermissionToggle = (role: RoleDtoLocal, permKey: string) => {
    const currentPerms: string[] = JSON.parse(role.permissions)
    // Admin wildcard — don't allow toggling
    if (currentPerms.includes('*')) return
    const newPerms = currentPerms.includes(permKey)
      ? currentPerms.filter(p => p !== permKey)
      : [...currentPerms, permKey]
    updateMut.mutate({ id: role.id, data: { permissions: newPerms } })
  }

  const handleSelectAll = (role: RoleDtoLocal, groupPerms: string[]) => {
    const currentPerms: string[] = JSON.parse(role.permissions)
    if (currentPerms.includes('*')) return
    const allSelected = groupPerms.every(p => currentPerms.includes(p))
    const newPerms = allSelected
      ? currentPerms.filter(p => !groupPerms.includes(p))
      : [...new Set([...currentPerms, ...groupPerms])]
    updateMut.mutate({ id: role.id, data: { permissions: newPerms } })
  }

  const getRolePermissions = (role: RoleDtoLocal): string[] => {
    try { return JSON.parse(role.permissions) } catch { return [] }
  }

  const hasPermission = (role: RoleDtoLocal, key: string): boolean => {
    const perms = getRolePermissions(role)
    return perms.includes('*') || perms.includes(key)
  }

  const countPermissions = (role: RoleDtoLocal): number | string => {
    const perms = getRolePermissions(role)
    if (perms.includes('*')) return 'All'
    return perms.length
  }

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Roles & Permissions</h3>
          <p className="text-sm text-gray-500">Manage roles and their access permissions. Click a role to expand its permission matrix.</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 transition">
          <Plus size={14} /> Create Role
        </button>
      </div>

      <div className="rounded-xl bg-white border shadow-sm overflow-hidden divide-y divide-gray-100">
        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin text-orange-500" /></div>
        ) : !roles || roles.length === 0 ? (
          <div className="py-12 text-center text-gray-500">No roles found</div>
        ) : (
          roles.map(role => {
            const isExpanded = expandedRole === role.id
            const permCount = countPermissions(role)
            return (
              <div key={role.id}>
                {/* Role Header */}
                <div
                  onClick={() => toggleExpand(role.id)}
                  className={cn(
                    'flex items-center justify-between px-5 py-4 cursor-pointer transition group',
                    isExpanded ? 'bg-orange-50/50' : 'hover:bg-gray-50',
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'w-9 h-9 rounded-xl flex items-center justify-center',
                      role.isSystem ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600',
                    )}>
                      <Shield size={16} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-gray-900">{role.name}</span>
                        {role.isSystem && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-orange-100 text-orange-700">System</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{role.description || 'No description'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-5">
                    <div className="text-right">
                      <p className="text-xs font-medium text-gray-600">{permCount} permissions</p>
                      <p className="text-[10px] text-gray-400">{role.userCount} user{role.userCount !== 1 ? 's' : ''}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {!role.isSystem && (
                        <>
                          <button
                            onClick={e => { e.stopPropagation(); setEditingRole(role) }}
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition opacity-0 group-hover:opacity-100"
                            title="Edit role details"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={e => { e.stopPropagation(); setDeleteConfirm(role) }}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition opacity-0 group-hover:opacity-100"
                            title="Delete role"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                      <ChevronRight size={14} className={cn('text-gray-400 transition-transform duration-200', isExpanded && 'rotate-90')} />
                    </div>
                  </div>
                </div>

                {/* Expanded Permissions Matrix */}
                {isExpanded && permissionGroups && (
                  <div className="border-t border-gray-100 bg-white px-5 py-4">
                    <div className="grid gap-4">
                      {Object.values(permissionGroups).map(group => {
                        const groupPermKeys = group.permissions.map((p: { key: string }) => p.key)
                        const allChecked = groupPermKeys.every((k: string) => hasPermission(role, k))
                        const someChecked = groupPermKeys.some((k: string) => hasPermission(role, k)) && !allChecked
                        const isAdmin = getRolePermissions(role).includes('*')

                        return (
                          <div key={group.group} className="rounded-xl border border-gray-100 overflow-hidden">
                            {/* Group Header */}
                            <div className="flex items-center justify-between bg-gray-50 px-4 py-2.5">
                              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">{group.group}</span>
                              <label className="flex items-center gap-2 cursor-pointer">
                                <span className="text-[10px] text-gray-400 font-medium">{allChecked ? 'Deselect' : 'Select'} All</span>
                                <input
                                  type="checkbox"
                                  checked={allChecked}
                                  ref={el => { if (el) el.indeterminate = someChecked }}
                                  onChange={() => !isAdmin && handleSelectAll(role, groupPermKeys)}
                                  disabled={isAdmin || updateMut.isPending}
                                  className="rounded border-gray-300 text-orange-500 focus:ring-orange-500 disabled:opacity-50"
                                />
                              </label>
                            </div>
                            {/* Permissions Grid */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-gray-100">
                              {group.permissions.map((perm: { key: string; label: string }) => {
                                const checked = hasPermission(role, perm.key)
                                return (
                                  <label
                                    key={perm.key}
                                    className={cn(
                                      'flex items-center gap-2.5 px-4 py-2.5 bg-white cursor-pointer transition',
                                      checked ? 'bg-orange-50/30' : 'hover:bg-gray-50',
                                      isAdmin && 'opacity-60 cursor-not-allowed',
                                    )}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => handlePermissionToggle(role, perm.key)}
                                      disabled={isAdmin || updateMut.isPending}
                                      className="rounded border-gray-300 text-orange-500 focus:ring-orange-500 disabled:opacity-50"
                                    />
                                    <span className="text-xs text-gray-700">{perm.label}</span>
                                  </label>
                                )
                              })}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    {getRolePermissions(role).includes('*') && (
                      <p className="text-xs text-orange-600 mt-3 flex items-center gap-1.5">
                        <ShieldCheck size={13} /> Admin has wildcard access — all permissions are always granted.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Create Role Modal */}
      {showCreate && (
        <CreateRoleModal
          permissionGroups={permissionGroups}
          onClose={() => setShowCreate(false)}
        />
      )}

      {/* Edit Role Modal */}
      {editingRole && (
        <EditRoleModal
          role={editingRole}
          onClose={() => setEditingRole(null)}
        />
      )}

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title="Delete Role"
        message={deleteConfirm ? `Are you sure you want to delete the role "${deleteConfirm.name}"? This action cannot be undone.` : ''}
        confirmLabel="Delete"
        variant="danger"
        loading={deleteMut.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteConfirm(null)}
      />
    </div>
  )
}

function CreateRoleModal({ permissionGroups, onClose }: { permissionGroups: Record<string, { group: string; permissions: { key: string; label: string }[] }> | undefined; onClose: () => void }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [selectedPerms, setSelectedPerms] = useState<string[]>([])
  const createMut = useCreateRole()

  const togglePerm = (key: string) => {
    setSelectedPerms(prev => prev.includes(key) ? prev.filter(p => p !== key) : [...prev, key])
  }

  const toggleGroup = (groupPerms: string[]) => {
    const allSelected = groupPerms.every(p => selectedPerms.includes(p))
    setSelectedPerms(prev => allSelected
      ? prev.filter(p => !groupPerms.includes(p))
      : [...new Set([...prev, ...groupPerms])]
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMut.mutate(
      { name, description: description || undefined, permissions: selectedPerms },
      { onSuccess: () => onClose() },
    )
  }

  const errorMsg = createMut.error ? extractError(createMut.error, 'Failed to create role') : null

  return (
    <Modal isOpen onClose={onClose} title="Create New Role" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{errorMsg}</div>}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Role Name</label>
            <input value={name} onChange={e => setName(e.target.value)} required className={inputCls} placeholder="e.g. Senior Hostess" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Description</label>
            <input value={description} onChange={e => setDescription(e.target.value)} className={inputCls} placeholder="Brief description..." />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-zinc-700">Permissions ({selectedPerms.length} selected)</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => {
                const allKeys = permissionGroups ? Object.values(permissionGroups).flatMap(g => g.permissions.map(p => p.key)) : []
                setSelectedPerms(allKeys)
              }} className="text-[10px] font-medium text-orange-600 hover:text-orange-700">Select All</button>
              <span className="text-gray-300">|</span>
              <button type="button" onClick={() => setSelectedPerms([])} className="text-[10px] font-medium text-gray-500 hover:text-gray-700">Clear All</button>
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-xl border border-zinc-200 divide-y divide-gray-100">
            {permissionGroups && Object.values(permissionGroups).map(group => {
              const groupPermKeys = group.permissions.map(p => p.key)
              const allChecked = groupPermKeys.every(k => selectedPerms.includes(k))
              const someChecked = groupPermKeys.some(k => selectedPerms.includes(k)) && !allChecked
              return (
                <div key={group.group}>
                  <div className="flex items-center justify-between bg-gray-50 px-4 py-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500">{group.group}</span>
                    <input
                      type="checkbox"
                      checked={allChecked}
                      ref={el => { if (el) el.indeterminate = someChecked }}
                      onChange={() => toggleGroup(groupPermKeys)}
                      className="rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-px px-4 py-2">
                    {group.permissions.map(perm => (
                      <label key={perm.key} className="flex items-center gap-2 py-1 cursor-pointer hover:bg-gray-50 rounded px-1">
                        <input
                          type="checkbox"
                          checked={selectedPerms.includes(perm.key)}
                          onChange={() => togglePerm(perm.key)}
                          className="rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                        />
                        <span className="text-xs text-gray-700">{perm.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
          <button type="submit" disabled={createMut.isPending}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
            {createMut.isPending && <Loader2 size={14} className="animate-spin" />}
            Create Role
          </button>
        </div>
      </form>
    </Modal>
  )
}

function EditRoleModal({ role, onClose }: { role: RoleDtoLocal; onClose: () => void }) {
  const [name, setName] = useState(role.name)
  const [description, setDescription] = useState(role.description || '')
  const updateMut = useUpdateRole()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateMut.mutate(
      { id: role.id, data: { name: name !== role.name ? name : undefined, description } },
      { onSuccess: () => onClose() },
    )
  }

  const errorMsg = updateMut.error ? extractError(updateMut.error, 'Failed to update role') : null

  return (
    <Modal isOpen onClose={onClose} title={`Edit ${role.name}`} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{errorMsg}</div>}
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Role Name</label>
          <input value={name} onChange={e => setName(e.target.value)} required className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Description</label>
          <input value={description} onChange={e => setDescription(e.target.value)} className={inputCls} placeholder="Brief description..." />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
          <button type="submit" disabled={updateMut.isPending}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
            {updateMut.isPending && <Loader2 size={14} className="animate-spin" />}
            Save Changes
          </button>
        </div>
      </form>
    </Modal>
  )
}

/* ──────────────────── SHIFTS TAB ──────────────────── */
function ShiftsSettings() {
  const { selectedOutletId } = useOutletStore()
  const { data: shifts, isLoading } = useShifts(selectedOutletId)
  const [showCreate, setShowCreate] = useState(false)
  const [editShift, setEditShift] = useState<import('@/hooks/useShifts.ts').Shift | null>(null)
  const deleteMut = useDeleteShift()

  const handleDelete = async (id: string) => {
    if (!selectedOutletId) return
    if (confirm('Are you sure you want to delete this shift?')) {
      deleteMut.mutate({ id, outletId: selectedOutletId })
    }
  }

  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Shifts</h3>
          <p className="text-sm text-gray-500">Configure operating hours, covers, and booking rules per shift</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 transition">
          <Plus size={14} /> Add Shift
        </button>
      </div>

      <div className="rounded-xl bg-white border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin text-orange-500" /></div>
        ) : !shifts || shifts.length === 0 ? (
          <div className="py-12 text-center text-gray-500">No shifts configured for this outlet</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {shifts.map(s => (
              <div key={s.id} className="p-4 hover:bg-gray-50 flex items-center justify-between group">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900">{s.name}</span>
                    {!s.isActive && <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">Inactive</span>}
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {days[s.dayOfWeek]} · {s.startTime} - {s.endTime}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Max Covers: {s.maxCovers || 'Unlimited'} · Walk-In: {s.walkInPercentage}%
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setEditShift(s)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition"><Pencil size={15} /></button>
                  <button onClick={() => handleDelete(s.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition opacity-0 group-hover:opacity-100"><Trash2 size={15} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreate && <ShiftFormModal onClose={() => setShowCreate(false)} />}
      {editShift && <ShiftFormModal shift={editShift} onClose={() => setEditShift(null)} />}
    </div>
  )
}

function ShiftFormModal({ shift, onClose }: { shift?: import('@/hooks/useShifts.ts').Shift; onClose: () => void }) {
  const { selectedOutletId } = useOutletStore()
  const createMut = useCreateShift()
  const updateMut = useUpdateShift()

  const [form, setForm] = useState({
    name: shift?.name || '',
    dayOfWeek: shift?.dayOfWeek ?? 1,
    startTime: shift?.startTime || '09:00',
    endTime: shift?.endTime || '17:00',
    maxCovers: shift?.maxCovers ?? 0,
    maxBookingsPerSlot: shift?.maxBookingsPerSlot ?? 0,
    allowOnlineBooking: shift?.allowOnlineBooking ?? true,
    walkInPercentage: shift?.walkInPercentage ?? 20,
    isActive: shift?.isActive ?? true,
    sortOrder: shift?.sortOrder ?? 0,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOutletId) return
    const payload = {
      ...form, outletId: selectedOutletId,
      maxCovers: form.maxCovers > 0 ? form.maxCovers : null,
      maxBookingsPerSlot: form.maxBookingsPerSlot > 0 ? form.maxBookingsPerSlot : null,
    }
    if (shift) {
      updateMut.mutate({ id: shift.id, ...payload }, { onSuccess: onClose })
    } else {
      createMut.mutate(payload, { onSuccess: onClose })
    }
  }

  const isPending = createMut.isPending || updateMut.isPending
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

  return (
    <Modal isOpen onClose={onClose} title={shift ? 'Edit Shift' : 'Add Shift'} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div><label className="block text-sm font-medium mb-1">Name</label><input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} className={inputCls} placeholder="e.g. Lunch" /></div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Day of Week</label>
            <select value={form.dayOfWeek} onChange={e => setForm({...form, dayOfWeek: +e.target.value})} className={inputCls}>
              {days.map((d, i) => <option key={i} value={i}>{d}</option>)}
            </select>
          </div>
          <div><label className="block text-sm font-medium mb-1">Sort Order</label><input type="number" required value={form.sortOrder} onChange={e => setForm({...form, sortOrder: +e.target.value})} className={inputCls} /></div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="block text-sm font-medium mb-1">Start Time</label><input type="time" required value={form.startTime} onChange={e => setForm({...form, startTime: e.target.value})} className={inputCls} /></div>
          <div><label className="block text-sm font-medium mb-1">End Time</label><input type="time" required value={form.endTime} onChange={e => setForm({...form, endTime: e.target.value})} className={inputCls} /></div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="block text-sm font-medium mb-1">Max Covers (0 = unlmt)</label><input type="number" min={0} value={form.maxCovers} onChange={e => setForm({...form, maxCovers: +e.target.value})} className={inputCls} /></div>
          <div><label className="block text-sm font-medium mb-1">Walk-In %</label><input type="number" min={0} max={100} value={form.walkInPercentage} onChange={e => setForm({...form, walkInPercentage: +e.target.value})} className={inputCls} /></div>
        </div>
        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.allowOnlineBooking} onChange={e => setForm({...form, allowOnlineBooking: e.target.checked})} className="rounded text-orange-500 w-4 h-4 focus:ring-orange-500" /> <span className="text-sm">Allow Online Booking</span></label>
        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={e => setForm({...form, isActive: e.target.checked})} className="rounded text-orange-500 w-4 h-4 focus:ring-orange-500" /> <span className="text-sm">Active</span></label>
        
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 border rounded-xl text-sm hover:bg-zinc-50 transition border-zinc-200 text-zinc-700">Cancel</button>
          <button type="submit" disabled={isPending} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
            {isPending && <Loader2 size={14} className="animate-spin" />}
            Save Shift
          </button>
        </div>
      </form>
    </Modal>
  )
}

/* ──────────────────── AUTOTAGS TAB ──────────────────── */
function AutoTagsSettings() {
  const { selectedOutletId } = useOutletStore()
  const { data: rules, isLoading } = useAutoTagRules()
  const [showCreate, setShowCreate] = useState(false)
  const [editRule, setEditRule] = useState<import('@/hooks/useAdvancedFeatures.ts').AutoTagRule | null>(null)
  const deleteMut = useDeleteAutoTagRule()
  const runMut = useRunAutoTagEvaluation()

  const handleDelete = (id: string) => {
    if (confirm('Delete this auto-tag rule?')) { deleteMut.mutate(id) }
  }

  const handleRun = () => {
    runMut.mutate(selectedOutletId ?? undefined)
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Auto-Tags</h3>
          <p className="text-sm text-gray-500">Automatically apply tags to guests when conditions are met</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleRun} disabled={runMut.isPending} className="flex items-center gap-1.5 px-4 py-2 bg-stone-100 text-stone-700 hover:bg-stone-200 rounded-xl text-sm font-medium transition disabled:opacity-50">
            {runMut.isPending && <Loader2 size={14} className="animate-spin" />} Run Evaluation</button>
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-1.5 px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 transition"><Plus size={14}/> Add Rule</button>
        </div>
      </div>

      <div className="rounded-xl bg-white border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin text-orange-500" /></div>
        ) : !rules || rules.length === 0 ? (
          <div className="py-12 text-center text-gray-500">No rules configured.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {rules.map(r => (
              <div key={r.id} className="p-4 hover:bg-gray-50 flex items-center justify-between group">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900 text-sm">{r.tagName}</span>
                    {!r.isActive && <span className="text-[10px] bg-red-100 text-red-600 px-2 rounded-full font-medium">Inactive</span>}
                  </div>
                  <p className="text-xs text-gray-500 mt-1 font-mono">{r.conditionType} {r.operator} {r.threshold}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setEditRule(r)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition"><Pencil size={15} /></button>
                  <button onClick={() => handleDelete(r.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition opacity-0 group-hover:opacity-100"><Trash2 size={15} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreate && <AutoTagFormModal onClose={() => setShowCreate(false)} />}
      {editRule && <AutoTagFormModal rule={editRule} onClose={() => setEditRule(null)} />}
    </div>
  )
}

function AutoTagFormModal({ rule, onClose }: { rule?: import('@/hooks/useAdvancedFeatures.ts').AutoTagRule; onClose: () => void }) {
  const upsertMut = useUpsertAutoTagRule()
  const [form, setForm] = useState({
    tagName: rule?.tagName || '',
    conditionType: rule?.conditionType || 'Visits',
    operator: rule?.operator || '>=',
    threshold: rule?.threshold ?? 5,
    isActive: rule?.isActive ?? true,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    upsertMut.mutate({ ...form, id: rule?.id }, { onSuccess: onClose })
  }

  const isPending = upsertMut.isPending

  return (
    <Modal isOpen onClose={onClose} title={rule ? 'Edit Rule' : 'Create Rule'} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div><label className="block text-sm font-medium mb-1">Tag Name</label><input required value={form.tagName} onChange={e => setForm({...form, tagName: e.target.value})} className={inputCls} placeholder="e.g. VIP, Regular, Big Spender" /></div>
        <div>
          <label className="block text-sm font-medium mb-1">Condition Type</label>
          <select value={form.conditionType} onChange={e => setForm({...form, conditionType: e.target.value})} className={inputCls}>
            <option value="Visits">Visits (Total)</option>
            <option value="Spend">Lifetime Spend</option>
            <option value="Cancellations">Cancellations</option>
            <option value="NoShows">NoShows</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Operator</label>
            <select value={form.operator} onChange={e => setForm({...form, operator: e.target.value})} className={inputCls}>
              <option value=">=">&gt;=</option>
              <option value=">">&gt;</option>
              <option value="=">=</option>
              <option value="<">&lt;</option>
              <option value="<=">&lt;=</option>
            </select>
          </div>
          <div><label className="block text-sm font-medium mb-1">Threshold</label><input type="number" required value={form.threshold} onChange={e => setForm({...form, threshold: +e.target.value})} className={inputCls} /></div>
        </div>
        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={e => setForm({...form, isActive: e.target.checked})} className="rounded text-orange-500 focus:ring-orange-500 w-4 h-4" /> <span className="text-sm">Active</span></label>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 border rounded-xl hover:bg-zinc-50 transition border-zinc-200 text-zinc-700 text-sm">Cancel</button>
          <button type="submit" disabled={isPending} className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-medium hover:bg-orange-600 transition shadow-sm shadow-orange-500/20 disabled:opacity-50">
            {isPending && <Loader2 size={14} className="animate-spin" />} Save Rule
          </button>
        </div>
      </form>
    </Modal>
  )
}
