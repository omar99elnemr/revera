import { useState, useRef, useEffect, useCallback } from 'react'
import { ScanLine, Search, Loader2, Check, Star, Users, Clock, MapPin, Camera, X } from 'lucide-react'
import { Html5Qrcode } from 'html5-qrcode'
import api from '@/lib/api.ts'
import { extractError } from '@/lib/extractError.ts'
import { cn } from '@/lib/utils.ts'
import { toast } from '@/stores/toastStore.ts'

interface LookupResult {
  id: string
  guestName: string | null
  guestPhone: string | null
  guestVipStatus: string | null
  partySize: number
  reservationStart: string
  reservationEnd: string
  status: string
  source: string
  confirmationCode: string
  specialRequests: string | null
  tables: { id: string; tableNumber: string; capacity: number }[]
  canCheckIn: boolean
}

const statusColors: Record<string, string> = {
  Confirmed: 'bg-emerald-100 text-emerald-700',
  Seated: 'bg-orange-100 text-orange-700',
  Completed: 'bg-stone-100 text-stone-600',
  Cancelled: 'bg-red-100 text-red-700',
  NoShow: 'bg-rose-100 text-rose-700',
}

export function GateCheckerPage() {
  const [code, setCode] = useState('')
  const [result, setResult] = useState<LookupResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [checkingIn, setCheckingIn] = useState(false)
  const [error, setError] = useState('')
  const [scanning, setScanning] = useState(false)
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const scanContainerRef = useRef<HTMLDivElement>(null)

  const handleSearch = async () => {
    if (!code.trim()) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const { data } = await api.get(`/gate-checker/lookup?code=${encodeURIComponent(code.trim())}`)
      setResult(data)
    } catch (err) {
      setError(extractError(err, 'Reservation not found'))
    } finally {
      setLoading(false)
    }
  }

  const handleCheckIn = async () => {
    if (!result) return
    setCheckingIn(true)
    try {
      await api.post(`/gate-checker/checkin/${result.id}`)
      toast('success', 'Guest Seated successfully!')
      setResult({ ...result, status: 'Seated', canCheckIn: false })
    } catch (err) {
      toast('error', extractError(err, 'Failed to check in'))
    } finally {
      setCheckingIn(false)
    }
  }

  const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-EG', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' })
  const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-EG', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Africa/Cairo' })

  const handleScanResult = useCallback((decodedText: string) => {
    // Stop scanner after reading
    if (scannerRef.current) {
      scannerRef.current.stop().catch(() => {})
      scannerRef.current = null
    }
    setScanning(false)
    setCode(decodedText.trim().toUpperCase())
    // Auto-search
    setLoading(true)
    setError('')
    setResult(null)
    api.get(`/gate-checker/lookup?code=${encodeURIComponent(decodedText.trim())}`)
      .then(({ data }) => setResult(data))
      .catch(err => setError(extractError(err, 'Reservation not found')))
      .finally(() => setLoading(false))
  }, [])

  const startScanner = useCallback(async () => {
    setScanning(true)
    setError('')
    setResult(null)
    // Wait for DOM
    await new Promise(r => setTimeout(r, 100))
    try {
      const scanner = new Html5Qrcode('qr-reader')
      scannerRef.current = scanner
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => handleScanResult(decodedText),
        () => {},
      )
    } catch (err) {
      setScanning(false)
      setError('Camera access denied or not available. Use manual code entry.')
    }
  }, [handleScanResult])

  const stopScanner = useCallback(() => {
    if (scannerRef.current) {
      scannerRef.current.stop().catch(() => {})
      scannerRef.current = null
    }
    setScanning(false)
  }, [])

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {})
        scannerRef.current = null
      }
    }
  }, [])

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-orange-100 flex items-center justify-center mx-auto mb-4">
          <ScanLine size={32} className="text-orange-600" />
        </div>
        <h1 className="text-2xl font-semibold text-gray-900">Gate Checker</h1>
        <p className="text-gray-500 text-sm mt-1">Look up reservations by confirmation code and check guests in</p>
      </div>

      {/* Scanner / Search Toggle */}
      {scanning ? (
        <div className="mb-6">
          <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-black">
            <div id="qr-reader" ref={scanContainerRef} className="w-full" style={{ minHeight: 300 }} />
            <button onClick={stopScanner} className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 transition z-10">
              <X size={18} />
            </button>
          </div>
          <p className="text-xs text-gray-400 text-center mt-2">Point camera at QR code on the booking confirmation</p>
        </div>
      ) : (
        <div className="flex gap-3 mb-6">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="Enter confirmation code..."
              className="w-full h-12 rounded-xl border border-gray-200 bg-white pl-11 pr-4 text-lg font-mono tracking-wider focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none transition"
              autoFocus
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={loading || !code.trim()}
            className="flex items-center gap-2 px-6 h-12 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
            Look Up
          </button>
          <button
            onClick={startScanner}
            className="flex items-center gap-2 px-4 h-12 rounded-xl text-sm font-medium text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 transition"
          >
            <Camera size={18} /> Scan QR
          </button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-5 py-4 text-sm text-red-700 text-center mb-6">
          {error}
        </div>
      )}

      {/* Result card */}
      {result && (
        <div className="rounded-xl bg-white border border-gray-200 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-xl font-semibold text-gray-900">{result.guestName ?? 'Walk-in Guest'}</h2>
                  {result.guestVipStatus && result.guestVipStatus !== 'None' && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                      <Star size={8} /> {result.guestVipStatus}
                    </span>
                  )}
                </div>
                {result.guestPhone && <p className="text-sm text-gray-500">{result.guestPhone}</p>}
              </div>
              <div className="text-right">
                <span className={cn('inline-flex items-center rounded-full px-3 py-1 text-xs font-medium', statusColors[result.status] ?? 'bg-gray-100 text-gray-600')}>
                  {result.status}
                </span>
                <p className="text-xs font-mono text-gray-400 mt-1">{result.confirmationCode}</p>
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="px-6 py-5 space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-orange-400" />
                <div>
                  <p className="text-xs text-gray-400">Time</p>
                  <p className="text-sm font-medium text-gray-900">{formatDate(result.reservationStart)} · {formatTime(result.reservationStart)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Users size={16} className="text-orange-400" />
                <div>
                  <p className="text-xs text-gray-400">Party Size</p>
                  <p className="text-sm font-medium text-gray-900">{result.partySize} guests</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <MapPin size={16} className="text-orange-400" />
                <div>
                  <p className="text-xs text-gray-400">Tables</p>
                  <p className="text-sm font-medium text-gray-900">{result.tables.length > 0 ? result.tables.map(t => t.tableNumber).join(', ') : '—'}</p>
                </div>
              </div>
            </div>

            {result.specialRequests && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3">
                <p className="text-xs font-medium text-amber-700 mb-0.5">Special Requests</p>
                <p className="text-sm text-amber-800">{result.specialRequests}</p>
              </div>
            )}

            {/* Check-in button */}
            {result.canCheckIn ? (
              <button
                onClick={handleCheckIn}
                disabled={checkingIn}
                className="w-full flex items-center justify-center gap-2 h-14 rounded-xl text-lg font-semibold text-white bg-emerald-500 hover:bg-emerald-600 shadow-lg shadow-emerald-500/30 transition disabled:opacity-50"
              >
                {checkingIn ? <Loader2 size={22} className="animate-spin" /> : <Check size={22} />}
                Check In Guest
              </button>
            ) : (
              <div className="text-center py-3">
                <p className="text-sm text-gray-400">
                  {result.status === 'Seated' ? '✓ Guest is already Seated' : `Cannot check in — status is ${result.status}`}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
