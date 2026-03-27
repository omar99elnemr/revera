import { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import {
  Loader2, Plus, Trash2, LayoutGrid, Pencil, RotateCw, Copy, Undo2,
  Landmark as LandmarkIcon, DoorOpen, ChefHat, Wine, Columns3, Music, Bath, Flower2, Tag,
  Grid3X3, ZoomIn, ZoomOut, Keyboard,
} from 'lucide-react'
import { useOutletStore } from '@/stores/outletStore.ts'
import { useFloors, useCreateFloor, useUpdateFloor, useDeleteFloor } from '@/hooks/useFloors.ts'
import { useTables, useCreateTable, useUpdateTable, useDeleteTable, useUpdateTablePosition } from '@/hooks/useTables.ts'
import { useLandmarks, useCreateLandmark, useUpdateLandmark, useDeleteLandmark } from '@/hooks/useLandmarks.ts'
import type { Landmark } from '@/hooks/useLandmarks.ts'
import { Modal } from '@/components/ui/Modal.tsx'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog.tsx'
import { cn } from '@/lib/utils.ts'
import type { Table } from '@/types/models.ts'

/* ═══════════════════════ CONSTANTS ═══════════════════════ */


const shapeStyles: Record<string, string> = {
  Round: 'rounded-full', Square: 'rounded-lg', Rectangle: 'rounded-lg',
  Booth: 'rounded-t-xl rounded-b-sm', HighTop: 'rounded-lg', Bar: 'rounded-t-2xl rounded-b-sm',
}

const landmarkIcons: Record<string, typeof LandmarkIcon> = {
  Entrance: DoorOpen, Kitchen: ChefHat, Bar: Wine, Wall: Columns3,
  Door: DoorOpen, Stage: Music, Restroom: Bath, Window: Columns3,
  Pillar: Columns3, Plant: Flower2, Label: Tag,
}

const landmarkColors: Record<string, string> = {
  Entrance: '#10b981', Kitchen: '#f59e0b', Bar: '#8b5cf6', Wall: '#6b7280',
  Door: '#3b82f6', Stage: '#ec4899', Restroom: '#06b6d4', Window: '#64748b',
  Pillar: '#78716c', Plant: '#22c55e', Label: '#ea580c',
}

const GRID_SIZE = 20
const snap = (v: number) => Math.round(v / GRID_SIZE) * GRID_SIZE
const MIN_OBJ_SIZE = 24

/* ═══ Unified EditorObject ═══ */
interface EditorObject {
  kind: 'table' | 'landmark'
  id: string
  name: string
  x: number
  y: number
  w: number
  h: number
  rotation: number
  // table-specific
  shape?: string
  capacity?: number
  minCapacity?: number
  isCombinable?: boolean
  status?: string
  turnoverOverrideMin?: number | null
  // landmark-specific
  landmarkType?: string
  label?: string | null
  color?: string | null
}

function tableToObj(t: Table): EditorObject {
  const cap = t.capacity ?? 4
  const shape = t.shape ?? 'Round'
  const w = shape === 'Rectangle' ? 100 + cap * 8
    : shape === 'Bar' ? 120 + cap * 6
    : shape === 'Round' ? 70 + cap * 5
    : 80 + cap * 4
  const h = shape === 'Rectangle' ? 70
    : shape === 'Bar' ? 50
    : shape === 'Round' ? 70 + cap * 5
    : 80 + cap * 4
  return {
    kind: 'table', id: t.id, name: t.tableNumber,
    x: t.posX, y: t.posY, w, h, rotation: t.rotation ?? 0,
    shape, capacity: cap, minCapacity: t.minCapacity, isCombinable: t.isCombinable,
    status: t.status, turnoverOverrideMin: t.turnoverOverrideMin,
  }
}

function landmarkToObj(lm: Landmark): EditorObject {
  return {
    kind: 'landmark', id: lm.id, name: lm.type,
    x: lm.posX, y: lm.posY, w: lm.width, h: lm.height, rotation: lm.rotation ?? 0,
    landmarkType: lm.type, label: lm.label, color: lm.color ?? landmarkColors[lm.type] ?? '#6b7280',
  }
}

const landmarkTypes = ['Entrance', 'Kitchen', 'Bar', 'Wall', 'Door', 'Stage', 'Restroom', 'Window', 'Pillar', 'Plant', 'Label'] as const


/* ═══════════════════════ MAIN COMPONENT ═══════════════════════ */

export function FloorPlanPage() {
  const { selectedOutletId } = useOutletStore()
  const { data: floors, isLoading: floorsLoading } = useFloors(selectedOutletId ?? undefined)
  const { data: allTables, isLoading: tablesLoading } = useTables(selectedOutletId ?? undefined)
  const [selectedFloorId, setSelectedFloorId] = useState<string | null>(null)
  const [editMode, setEditMode] = useState(false)
  const [showAddFloor, setShowAddFloor] = useState(false)
  const [confirmDeleteFloor, setConfirmDeleteFloor] = useState(false)
  const [showAddTable, setShowAddTable] = useState(false)
  const [showAddLandmark, setShowAddLandmark] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [snapEnabled, setSnapEnabled] = useState(true)
  const [zoom, setZoom] = useState(1)

  const updatePos = useUpdateTablePosition()
  const updateTableMut = useUpdateTable()
  const deleteTableMut = useDeleteTable()
  const updateFloorMut = useUpdateFloor()
  const deleteFloorMut = useDeleteFloor()
  const createLandmarkMut = useCreateLandmark()
  const updateLandmarkMut = useUpdateLandmark()
  const deleteLandmarkMut = useDeleteLandmark()

  const [renamingFloorId, setRenamingFloorId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const renameInputRef = useRef<HTMLInputElement>(null)

  const activeFloorId = selectedFloorId ?? floors?.[0]?.id ?? null
  const activeFloor = floors?.find(f => f.id === activeFloorId) ?? null
  const { data: landmarks } = useLandmarks(activeFloorId)
  const tables = useMemo(() => (allTables ?? []).filter(t => t.floorId === activeFloorId), [allTables, activeFloorId])
  const isLoading = floorsLoading || tablesLoading

  // Build unified objects list
  const objects: EditorObject[] = useMemo(() => [
    ...tables.map(tableToObj),
    ...(landmarks ?? []).map(landmarkToObj),
  ], [tables, landmarks])

  /* ─── Selection state ─── */
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const selectedObjects = useMemo(() => objects.filter(o => selectedIds.has(o.id)), [objects, selectedIds])

  /* ─── Undo stack ─── */
  type UndoEntry = { id: string; kind: 'table' | 'landmark'; x: number; y: number; w: number; h: number; rotation: number }
  const undoStack = useRef<UndoEntry[][]>([])
  const pushUndo = useCallback(() => {
    const snap = objects.map(o => ({ id: o.id, kind: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, rotation: o.rotation }))
    undoStack.current.push(snap)
    if (undoStack.current.length > 30) undoStack.current.shift()
  }, [objects])

  const popUndo = useCallback(() => {
    const prev = undoStack.current.pop()
    if (!prev) return
    prev.forEach(entry => {
      if (entry.kind === 'table') {
        updatePos.mutate({ id: entry.id, posX: entry.x, posY: entry.y, rotation: entry.rotation })
      } else {
        updateLandmarkMut.mutate({ id: entry.id, data: { posX: entry.x, posY: entry.y, width: entry.w, height: entry.h, rotation: entry.rotation } })
      }
    })
  }, [updatePos, updateLandmarkMut])

  /* ─── Canvas ref & coordinate helpers ─── */
  const canvasRef = useRef<HTMLDivElement>(null)
  const screenToCanvas = useCallback((clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return { x: (clientX - rect.left) / zoom, y: (clientY - rect.top) / zoom }
  }, [zoom])

  const sv = useCallback((v: number) => snapEnabled ? snap(v) : Math.round(v), [snapEnabled])

  /* ─── Drag state (move objects) ─── */
  const dragState = useRef<{ startPositions: Map<string, { x: number; y: number }>; anchor: { x: number; y: number } } | null>(null)

  const startDrag = useCallback((obj: EditorObject, e: React.MouseEvent) => {
    if (!editMode) return
    e.preventDefault()
    e.stopPropagation()
    pushUndo()
    // If not in selection, select only this
    let ids = new Set(selectedIds)
    if (!ids.has(obj.id)) {
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey) ids = new Set()
      ids.add(obj.id)
      setSelectedIds(ids)
    }
    const anchor = screenToCanvas(e.clientX, e.clientY)
    const startPositions = new Map<string, { x: number; y: number }>()
    objects.filter(o => ids.has(o.id)).forEach(o => startPositions.set(o.id, { x: o.x, y: o.y }))
    dragState.current = { startPositions, anchor }

    const onMove = (ev: MouseEvent) => {
      if (!dragState.current) return
      const pos = screenToCanvas(ev.clientX, ev.clientY)
      const dx = pos.x - dragState.current.anchor.x
      const dy = pos.y - dragState.current.anchor.y
      dragState.current.startPositions.forEach((start, id) => {
        const el = canvasRef.current?.querySelector(`[data-obj-id="${id}"]`) as HTMLElement
        if (el) {
          el.style.left = `${sv(Math.max(0, start.x + dx))}px`
          el.style.top = `${sv(Math.max(0, start.y + dy))}px`
        }
      })
    }

    const onUp = () => {
      if (!dragState.current) return
      dragState.current.startPositions.forEach((_start, id) => {
        const el = canvasRef.current?.querySelector(`[data-obj-id="${id}"]`) as HTMLElement
        if (!el) return
        const nx = parseFloat(el.style.left) || 0
        const ny = parseFloat(el.style.top) || 0
        const obj = objects.find(o => o.id === id)
        if (!obj) return
        if (obj.kind === 'table') {
          updatePos.mutate({ id, posX: nx, posY: ny, rotation: obj.rotation })
        } else {
          updateLandmarkMut.mutate({ id, data: { posX: nx, posY: ny } })
        }
      })
      dragState.current = null
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }, [editMode, selectedIds, objects, screenToCanvas, sv, pushUndo, updatePos, updateLandmarkMut])

  /* ─── Resize state ─── */
  const startResize = useCallback((obj: EditorObject, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    pushUndo()
    const startW = obj.w
    const startH = obj.h
    const startX = e.clientX
    const startY = e.clientY

    const onMove = (ev: MouseEvent) => {
      const dw = (ev.clientX - startX) / zoom
      const dh = (ev.clientY - startY) / zoom
      const nw = Math.max(MIN_OBJ_SIZE, sv(startW + dw))
      const nh = Math.max(MIN_OBJ_SIZE, sv(startH + dh))
      const el = canvasRef.current?.querySelector(`[data-obj-id="${obj.id}"]`) as HTMLElement
      if (el) {
        el.style.width = `${nw}px`
        el.style.height = `${nh}px`
      }
    }

    const onUp = () => {
      const el = canvasRef.current?.querySelector(`[data-obj-id="${obj.id}"]`) as HTMLElement
      if (el) {
        const nw = parseFloat(el.style.width) || obj.w
        const nh = parseFloat(el.style.height) || obj.h
        if (obj.kind === 'landmark') {
          updateLandmarkMut.mutate({ id: obj.id, data: { width: nw, height: nh } })
        }
        // For tables, size is derived from capacity — we don't persist w/h directly
      }
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }, [zoom, sv, pushUndo, updateLandmarkMut])

  /* ─── Rotation handle ─── */
  const startRotate = useCallback((obj: EditorObject, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    pushUndo()
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return
    const cx = obj.x + obj.w / 2
    const cy = obj.y + obj.h / 2
    const startAngle = Math.atan2(e.clientY - rect.top - cy * zoom, e.clientX - rect.left - cx * zoom)
    const startRotation = obj.rotation

    const onMove = (ev: MouseEvent) => {
      const r = canvasRef.current?.getBoundingClientRect()
      if (!r) return
      const angle = Math.atan2(ev.clientY - r.top - cy * zoom, ev.clientX - r.left - cx * zoom)
      let deg = startRotation + ((angle - startAngle) * 180) / Math.PI
      if (ev.shiftKey) deg = Math.round(deg / 15) * 15
      deg = ((deg % 360) + 360) % 360
      const el = canvasRef.current?.querySelector(`[data-obj-id="${obj.id}"]`) as HTMLElement
      if (el) el.style.transform = `rotate(${deg}deg)`
    }

    const onUp = (ev: MouseEvent) => {
      const r = canvasRef.current?.getBoundingClientRect()
      if (r) {
        const angle = Math.atan2(ev.clientY - r.top - cy * zoom, ev.clientX - r.left - cx * zoom)
        let deg = startRotation + ((angle - startAngle) * 180) / Math.PI
        if (ev.shiftKey) deg = Math.round(deg / 15) * 15
        deg = ((deg % 360) + 360) % 360
        if (obj.kind === 'table') {
          updatePos.mutate({ id: obj.id, posX: obj.x, posY: obj.y, rotation: Math.round(deg) })
        } else {
          updateLandmarkMut.mutate({ id: obj.id, data: { rotation: Math.round(deg) } })
        }
      }
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }, [zoom, pushUndo, updatePos, updateLandmarkMut])

  /* ─── Selection box (drag on canvas background) ─── */
  const [selBox, setSelBox] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null)
  const justBoxSelected = useRef(false)

  const startSelectionBox = useCallback((e: React.MouseEvent) => {
    if (!editMode) return
    const target = e.target as HTMLElement
    if (target !== canvasRef.current && !target.classList.contains('canvas-bg')) return
    e.preventDefault()
    const _start = screenToCanvas(e.clientX, e.clientY)
    let box = { x1: _start.x, y1: _start.y, x2: _start.x, y2: _start.y }
    setSelBox(box)
    let moved = false

    const onMove = (ev: MouseEvent) => {
      moved = true
      const pos = screenToCanvas(ev.clientX, ev.clientY)
      box = { ...box, x2: pos.x, y2: pos.y }
      setSelBox({ ...box })
      const bx1 = Math.min(box.x1, box.x2), by1 = Math.min(box.y1, box.y2)
      const bx2 = Math.max(box.x1, box.x2), by2 = Math.max(box.y1, box.y2)
      const ids = new Set<string>()
      objects.forEach(o => {
        if (o.x + o.w > bx1 && o.x < bx2 && o.y + o.h > by1 && o.y < by2) ids.add(o.id)
      })
      setSelectedIds(ids)
    }

    const onUp = () => {
      if (moved && selectedIds.size > 0) justBoxSelected.current = true
      setSelBox(null)
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }, [editMode, screenToCanvas, objects, selectedIds])

  /* ─── Click selection ─── */
  const selectObj = useCallback((obj: EditorObject, e: React.MouseEvent) => {
    e.stopPropagation()
    if (e.ctrlKey || e.metaKey || e.shiftKey) {
      setSelectedIds(prev => {
        const next = new Set(prev)
        if (next.has(obj.id)) next.delete(obj.id); else next.add(obj.id)
        return next
      })
    } else {
      setSelectedIds(new Set([obj.id]))
    }
  }, [])

  const clearSelection = useCallback(() => {
    if (justBoxSelected.current) { justBoxSelected.current = false; return }
    setSelectedIds(new Set())
  }, [])

  /* ─── Keyboard shortcuts ─── */
  const rotateSelected = useCallback((deg: number) => {
    if (selectedIds.size === 0) return
    pushUndo()
    selectedObjects.forEach(o => {
      const newRot = ((o.rotation + deg) % 360 + 360) % 360
      if (o.kind === 'table') updatePos.mutate({ id: o.id, posX: o.x, posY: o.y, rotation: newRot })
      else updateLandmarkMut.mutate({ id: o.id, data: { rotation: newRot } })
    })
  }, [selectedIds, selectedObjects, pushUndo, updatePos, updateLandmarkMut])

  const deleteSelected = useCallback(() => {
    if (selectedIds.size === 0) return
    pushUndo()
    selectedObjects.forEach(o => {
      if (o.kind === 'table') deleteTableMut.mutate(o.id)
      else deleteLandmarkMut.mutate(o.id)
    })
    setSelectedIds(new Set())
  }, [selectedIds, selectedObjects, pushUndo, deleteTableMut, deleteLandmarkMut])

  const duplicateSelected = useCallback(() => {
    if (selectedIds.size === 0 || !activeFloorId) return
    selectedObjects.forEach(o => {
      if (o.kind === 'landmark') {
        createLandmarkMut.mutate({
          floorId: activeFloorId, type: o.landmarkType ?? 'Label',
          label: o.label ?? undefined, posX: o.x + 30, posY: o.y + 30,
          width: o.w, height: o.h, color: o.color ?? undefined,
        })
      }
    })
  }, [selectedIds, selectedObjects, activeFloorId, createLandmarkMut])

  useEffect(() => {
    if (!editMode) return
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSelected() }
      if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey) {
        e.preventDefault(); rotateSelected(e.shiftKey ? -15 : 15)
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') { e.preventDefault(); duplicateSelected() }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); popUndo() }
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault()
        setSelectedIds(new Set(objects.map(o => o.id)))
      }
      if (e.key === 'Escape') setSelectedIds(new Set())
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [editMode, deleteSelected, rotateSelected, duplicateSelected, popUndo, objects])

  /* ─── Edit dialog for selected object ─── */
  const [editingObj, setEditingObj] = useState<EditorObject | null>(null)

  const openEditDialog = useCallback(() => {
    if (selectedObjects.length !== 1) return
    setEditingObj({ ...selectedObjects[0] })
  }, [selectedObjects])

  /* ─── Zoom ─── */
  const zoomIn = () => setZoom(z => Math.min(2, +(z + 0.1).toFixed(1)))
  const zoomOut = () => setZoom(z => Math.max(0.3, +(z - 0.1).toFixed(1)))

  /* ═══════════════════════ RENDER ═══════════════════════ */
  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3 shrink-0">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Floor Plan</h1>
          <p className="text-gray-500 text-sm mt-0.5">{tables.length} table{tables.length !== 1 ? 's' : ''} &middot; {(landmarks ?? []).length} landmark{(landmarks ?? []).length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => { setEditMode(!editMode); setSelectedIds(new Set()) }}
            className={cn('px-3 py-2 rounded-xl text-sm font-medium transition-all',
              editMode ? 'bg-orange-100 text-orange-700 border border-orange-300' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}>
            {editMode ? 'Exit Edit Mode' : 'Edit Layout'}
          </button>
        </div>
      </div>

      {/* Floor tabs row */}
      <div className="flex items-center gap-1 mb-3 shrink-0 flex-wrap">
        {floors?.map(f => (
          renamingFloorId === f.id ? (
            <input key={f.id} ref={renameInputRef} value={renameValue}
              onChange={e => setRenameValue(e.target.value)}
              onBlur={() => { if (renameValue.trim() && renameValue.trim() !== f.name) updateFloorMut.mutate({ id: f.id, data: { name: renameValue.trim() } }); setRenamingFloorId(null) }}
              onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setRenamingFloorId(null) }}
              className="px-3 py-1.5 rounded-xl text-sm font-medium border-2 border-orange-400 bg-white outline-none w-32" autoFocus />
          ) : (
            <button key={f.id}
              onClick={() => { setSelectedFloorId(f.id); setSelectedIds(new Set()) }}
              onDoubleClick={() => { if (editMode) { setRenamingFloorId(f.id); setRenameValue(f.name) } }}
              className={cn('px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5',
                activeFloorId === f.id ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/20' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50')}>
              {f.name}
              {editMode && activeFloorId === f.id && (
                <Pencil size={12} className="opacity-60" onClick={e => { e.stopPropagation(); setRenamingFloorId(f.id); setRenameValue(f.name) }} />
              )}
            </button>
          )
        ))}
        <button onClick={() => setShowAddFloor(true)}
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-sm font-medium text-gray-500 border border-dashed border-gray-300 hover:border-orange-400 hover:text-orange-600 transition">
          <Plus size={14} /> Floor
        </button>
        {editMode && activeFloorId && floors && floors.length > 1 && (
          <button onClick={() => setConfirmDeleteFloor(true)} className="ml-1 p-2 rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600 transition" title="Delete this floor">
            <Trash2 size={14} />
          </button>
        )}
        {editMode && activeFloor && (
          <div className="ml-auto flex items-center gap-2 text-xs text-gray-500">
            <span>Canvas:</span>
            <input type="number" min={400} max={4000} step={100} value={activeFloor.canvasWidth}
              onChange={e => updateFloorMut.mutate({ id: activeFloor.id, data: { canvasWidth: Number(e.target.value) } })}
              className="w-16 h-7 rounded-md border border-gray-200 px-2 text-xs text-center focus:border-orange-400 focus:outline-none" title="Canvas Width" />
            <span>&times;</span>
            <input type="number" min={300} max={3000} step={100} value={activeFloor.canvasHeight}
              onChange={e => updateFloorMut.mutate({ id: activeFloor.id, data: { canvasHeight: Number(e.target.value) } })}
              className="w-16 h-7 rounded-md border border-gray-200 px-2 text-xs text-center focus:border-orange-400 focus:outline-none" title="Canvas Height" />
            <span className="text-[10px] text-gray-400">px</span>
          </div>
        )}
      </div>

      {/* Toolbar row (edit mode) */}
      {editMode && activeFloorId && (
        <div className="flex items-center gap-1.5 mb-3 shrink-0 bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-sm flex-wrap">
          {/* Object palette dropdown */}
          <PaletteDropdown
            outletId={selectedOutletId ?? ''}
            floorId={activeFloorId}
            onAddTable={() => setShowAddTable(true)}
            onAddLandmark={() => setShowAddLandmark(true)}
          />
          <div className="w-px h-6 bg-gray-200 mx-1" />
          {/* Selection tools */}
          {selectedIds.size > 0 && (
            <>
              <button onClick={openEditDialog} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100 transition" title="Edit (double-click)">
                <Pencil size={13} /> Edit
              </button>
              <button onClick={() => rotateSelected(15)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100 transition" title="Rotate 15° (R)">
                <RotateCw size={13} /> Rotate
              </button>
              <button onClick={duplicateSelected} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-blue-600 hover:bg-blue-50 transition" title="Duplicate (Ctrl+D)">
                <Copy size={13} /> Duplicate
              </button>
              <button onClick={deleteSelected} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition" title="Delete (Del)">
                <Trash2 size={13} /> Delete
              </button>
              <div className="w-px h-6 bg-gray-200 mx-1" />
            </>
          )}
          {undoStack.current.length > 0 && (
            <button onClick={popUndo} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-500 hover:bg-gray-100 transition" title="Undo (Ctrl+Z)">
              <Undo2 size={13} /> Undo
            </button>
          )}
          <div className="flex-1" />
          {/* Snap toggle */}
          <button onClick={() => setSnapEnabled(!snapEnabled)}
            className={cn('flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition',
              snapEnabled ? 'text-orange-600 bg-orange-50' : 'text-gray-400 hover:bg-gray-100')}
            title="Snap to Grid">
            <Grid3X3 size={13} /> Snap
          </button>
          {/* Zoom */}
          <button onClick={zoomOut} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 transition" title="Zoom Out"><ZoomOut size={14} /></button>
          <span className="text-xs text-gray-500 min-w-[3rem] text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={zoomIn} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 transition" title="Zoom In"><ZoomIn size={14} /></button>
          <div className="w-px h-6 bg-gray-200 mx-1" />
          <button onClick={() => setShowShortcuts(true)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition" title="Keyboard Shortcuts">
            <Keyboard size={14} />
          </button>
        </div>
      )}

      {/* Canvas area */}
      <div className="flex-1 min-h-0 rounded-xl border shadow-sm overflow-auto relative"
        style={{ background: editMode ? '#fafaf9' : '#f5f5f4', borderColor: editMode ? '#fdba74' : '#e5e7eb' }}>
        {isLoading ? (
          <div className="flex items-center justify-center h-full"><Loader2 size={24} className="animate-spin text-orange-500" /></div>
        ) : !activeFloorId ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            <div className="text-center">
              <LayoutGrid size={48} className="mx-auto mb-3 text-gray-300" />
              <p className="text-sm font-medium">No floors yet</p>
              <p className="text-xs text-gray-400 mt-1 mb-4">Create your first floor to start adding tables</p>
              <button onClick={() => setShowAddFloor(true)} className="text-sm font-medium text-orange-600 hover:text-orange-700 transition">Create a floor</button>
            </div>
          </div>
        ) : (
          <div style={{ width: (activeFloor?.canvasWidth ?? 1200) * zoom, height: (activeFloor?.canvasHeight ?? 800) * zoom, overflow: 'hidden' }}>
            <div
              ref={canvasRef}
              className="relative canvas-bg"
              style={{
                width: activeFloor?.canvasWidth ?? 1200,
                height: activeFloor?.canvasHeight ?? 800,
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
                backgroundImage: editMode ? 'radial-gradient(circle, #ccc 1px, transparent 1px)' : undefined,
                backgroundSize: editMode ? '20px 20px' : undefined,
              }}
              onMouseDown={startSelectionBox}
              onClick={clearSelection}
            >
              {/* Render objects */}
              {objects.map(obj => {
                const selected = selectedIds.has(obj.id)
                const isTable = obj.kind === 'table'
                const color = !isTable ? (obj.color ?? landmarkColors[obj.landmarkType ?? ''] ?? '#6b7280') : null
                const Icon = !isTable ? (landmarkIcons[obj.landmarkType ?? ''] ?? LandmarkIcon) : null

                return (
                  <div key={obj.id} data-obj-id={obj.id}
                    className={cn(
                      'absolute flex flex-col items-center justify-center select-none transition-shadow',
                      isTable && ['bg-white text-blue-700 border-blue-400', 'border-2', shapeStyles[obj.shape ?? 'Round'] ?? 'rounded-lg'],
                      !isTable && 'rounded-lg border-2 border-dashed',
                      selected && 'ring-2 ring-orange-500 ring-offset-2',
                      editMode ? 'cursor-move hover:shadow-xl' : isTable ? 'cursor-pointer hover:scale-105 hover:shadow-lg' : 'pointer-events-none',
                    )}
                    style={{
                      left: obj.x, top: obj.y, width: obj.w, height: obj.h,
                      transform: `rotate(${obj.rotation}deg)`,
                      zIndex: selected ? 10 : 1,
                      ...(!isTable ? { borderColor: color!, backgroundColor: `${color}15` } : {}),
                    }}
                    onMouseDown={e => { selectObj(obj, e); startDrag(obj, e) }}
                    onClick={e => e.stopPropagation()}
                    onDoubleClick={e => { e.stopPropagation(); setSelectedIds(new Set([obj.id])); setEditingObj({ ...obj }) }}
                    title={isTable ? `${obj.name} · ${obj.capacity} seats · ${obj.status}` : (obj.label ?? obj.landmarkType ?? '')}
                  >
                    {/* Content */}
                    {isTable ? (
                      <div className="text-center pointer-events-none">
                        <span className="text-sm font-bold text-blue-700">{obj.name}</span>
                        <br />
                        <span className="text-[10px] text-blue-600">{obj.capacity} seats</span>
                      </div>
                    ) : (
                      <div className="text-center pointer-events-none">
                        {Icon && <Icon size={18} style={{ color: color! }} />}
                        <div className="text-[9px] font-medium mt-0.5" style={{ color: color! }}>{obj.label || obj.landmarkType}</div>
                      </div>
                    )}

                    {/* Resize handle (bottom-right) */}
                    {selected && editMode && (
                      <div className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-sm bg-orange-500 cursor-se-resize shadow-sm"
                        onMouseDown={e => startResize(obj, e)} />
                    )}
                    {/* Rotation handle (top center) */}
                    {selected && editMode && (
                      <>
                        <div className="absolute left-1/2 -translate-x-1/2 -top-3 w-px h-3 bg-orange-400 opacity-50" />
                        <div className="absolute left-1/2 -translate-x-1/2 -top-5 w-4 h-4 rounded-full bg-orange-500 cursor-grab flex items-center justify-center shadow-md"
                          title="Drag to rotate (Shift = 15° snap)"
                          onMouseDown={e => startRotate(obj, e)}>
                          <RotateCw size={9} className="text-white" />
                        </div>
                      </>
                    )}
                  </div>
                )
              })}

              {/* Selection box overlay */}
              {selBox && (
                <div className="absolute pointer-events-none border border-dashed border-orange-400" style={{
                  left: Math.min(selBox.x1, selBox.x2), top: Math.min(selBox.y1, selBox.y2),
                  width: Math.abs(selBox.x2 - selBox.x1), height: Math.abs(selBox.y2 - selBox.y1),
                  backgroundColor: 'rgba(234,88,12,0.06)', zIndex: 100,
                }} />
              )}
            </div>
          </div>
        )}
      </div>

      {/* ═══ MODALS ═══ */}
      {showAddFloor && <AddFloorModal outletId={selectedOutletId ?? ''} floorCount={floors?.length ?? 0} onClose={() => setShowAddFloor(false)} />}
      {showAddTable && activeFloorId && <AddTableModal outletId={selectedOutletId ?? ''} floorId={activeFloorId} onClose={() => setShowAddTable(false)} />}
      {showAddLandmark && activeFloorId && <AddLandmarkModal floorId={activeFloorId} onCreate={createLandmarkMut} onClose={() => setShowAddLandmark(false)} />}

      <ConfirmDialog isOpen={confirmDeleteFloor} title="Delete Floor"
        message="This will permanently delete this floor and all its tables. This action cannot be undone."
        confirmLabel="Delete Floor" variant="danger" loading={deleteFloorMut.isPending}
        onConfirm={() => { if (activeFloorId) deleteFloorMut.mutate(activeFloorId, { onSuccess: () => { setConfirmDeleteFloor(false); setSelectedFloorId(null) }, onError: () => setConfirmDeleteFloor(false) }) }}
        onCancel={() => setConfirmDeleteFloor(false)} />

      {/* Edit object dialog */}
      {editingObj && (
        <EditObjectDialog obj={editingObj}
          onSave={(updated) => {
            if (updated.kind === 'table') {
              updateTableMut.mutate({ id: updated.id, data: {
                tableNumber: updated.name, capacity: updated.capacity ?? 4, minCapacity: updated.minCapacity ?? 1,
                shape: updated.shape ?? 'Round', posX: updated.x, posY: updated.y, rotation: updated.rotation,
                isCombinable: updated.isCombinable ?? false, isActive: true, turnoverOverrideMin: updated.turnoverOverrideMin ?? null,
              }})
            } else {
              updateLandmarkMut.mutate({ id: updated.id, data: {
                label: updated.label, posX: updated.x, posY: updated.y,
                width: updated.w, height: updated.h, rotation: updated.rotation, color: updated.color,
              }})
            }
            setEditingObj(null)
          }}
          onClose={() => setEditingObj(null)} />
      )}

      {/* Shortcuts modal */}
      {showShortcuts && (
        <Modal isOpen onClose={() => setShowShortcuts(false)} title="Keyboard Shortcuts" size="sm">
          <div className="space-y-2 text-sm text-gray-700">
            {[
              ['Click', 'Select object'],
              ['Ctrl/Shift + Click', 'Multi-select'],
              ['Drag canvas', 'Box select'],
              ['Drag object', 'Move (selected group)'],
              ['Corner handle', 'Resize'],
              ['Top handle', 'Rotate (Shift = 15° snap)'],
              ['R / Shift+R', 'Rotate 15° / -15°'],
              ['Delete / Backspace', 'Delete selected'],
              ['Ctrl+D', 'Duplicate selected'],
              ['Ctrl+Z', 'Undo'],
              ['Ctrl+A', 'Select all'],
              ['Escape', 'Clear selection'],
              ['Double-click', 'Edit object properties'],
            ].map(([key, desc]) => (
              <div key={key} className="flex items-center justify-between">
                <span className="text-gray-500">{desc}</span>
                <kbd className="px-2 py-0.5 rounded bg-gray-100 text-xs font-mono text-gray-600 border border-gray-200">{key}</kbd>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ═══════════════════════ PALETTE DROPDOWN ═══════════════════════ */

function PaletteDropdown({ onAddTable, onAddLandmark }: { outletId: string; floorId: string; onAddTable: () => void; onAddLandmark: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition">
        <Plus size={14} /> Add Object
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 w-48 rounded-xl bg-white border border-gray-200 shadow-xl z-50 py-1 max-h-80 overflow-y-auto">
          <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Tables</div>
          <button onClick={() => { onAddTable(); setOpen(false) }}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-700 transition text-left">
            <Plus size={14} /> New Table
          </button>
          <div className="border-t border-gray-100 my-1" />
          <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Landmarks</div>
          <button onClick={() => { onAddLandmark(); setOpen(false) }}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-700 transition text-left">
            <LandmarkIcon size={14} /> New Landmark
          </button>
        </div>
      )}
    </div>
  )
}

/* ═══════════════════════ EDIT OBJECT DIALOG ═══════════════════════ */

function EditObjectDialog({ obj, onSave, onClose }: { obj: EditorObject; onSave: (o: EditorObject) => void; onClose: () => void }) {
  const [form, setForm] = useState({ ...obj })
  const isTable = form.kind === 'table'
  const inputCls = 'w-full h-9 rounded-lg border border-zinc-200 bg-zinc-50/50 px-3 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none'

  return (
    <Modal isOpen onClose={onClose} title={isTable ? `Edit Table ${form.name}` : `Edit ${form.landmarkType ?? 'Object'}`} size="md">
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">{isTable ? 'Table Number' : 'Label'}</label>
            <input value={isTable ? form.name : (form.label ?? '')}
              onChange={e => isTable ? setForm({ ...form, name: e.target.value }) : setForm({ ...form, label: e.target.value })}
              className={inputCls} />
          </div>
          {isTable && (
            <div>
              <label className="block text-xs text-gray-500 mb-1">Shape</label>
              <select value={form.shape} onChange={e => setForm({ ...form, shape: e.target.value })} className={inputCls}>
                {['Round', 'Square', 'Rectangle', 'Booth', 'HighTop', 'Bar'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}
          {isTable && (
            <>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Capacity</label>
                <input type="number" min={1} value={form.capacity ?? 4} onChange={e => setForm({ ...form, capacity: +e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Min Capacity</label>
                <input type="number" min={1} value={form.minCapacity ?? 1} onChange={e => setForm({ ...form, minCapacity: +e.target.value })} className={inputCls} />
              </div>
            </>
          )}
          <div>
            <label className="block text-xs text-gray-500 mb-1">Width</label>
            <input type="number" value={Math.round(form.w)} onChange={e => setForm({ ...form, w: +e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Height</label>
            <input type="number" value={Math.round(form.h)} onChange={e => setForm({ ...form, h: +e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Rotation</label>
            <input type="number" min={0} max={360} value={Math.round(form.rotation)} onChange={e => setForm({ ...form, rotation: +e.target.value })} className={inputCls} />
          </div>
          {!isTable && (
            <div>
              <label className="block text-xs text-gray-500 mb-1">Color</label>
              <input type="color" value={form.color ?? '#6b7280'} onChange={e => setForm({ ...form, color: e.target.value })}
                className="w-full h-9 rounded-lg border border-zinc-200 cursor-pointer" />
            </div>
          )}
        </div>
        {isTable && (
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isCombinable ?? false} onChange={e => setForm({ ...form, isCombinable: e.target.checked })}
              className="rounded border-gray-300 text-orange-500 focus:ring-orange-500" />
            <span className="text-sm text-gray-700">Combinable</span>
          </label>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
          <button onClick={() => onSave(form)} className="px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm transition">Apply</button>
        </div>
      </div>
    </Modal>
  )
}

/* ═══════════════════════ ADD FLOOR MODAL ═══════════════════════ */

function AddFloorModal({ outletId, floorCount, onClose }: { outletId: string; floorCount: number; onClose: () => void }) {
  const [name, setName] = useState(`Floor ${floorCount + 1}`)
  const createMut = useCreateFloor()
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMut.mutate({ outletId, name, sortOrder: floorCount + 1 }, { onSuccess: () => onClose() })
  }
  return (
    <Modal isOpen onClose={onClose} title="Add Floor" size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Floor Name</label>
          <input value={name} onChange={e => setName(e.target.value)} required
            className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
            placeholder="e.g. Main Floor, Terrace, Rooftop" />
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
          <button type="submit" disabled={createMut.isPending}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
            {createMut.isPending && <Loader2 size={14} className="animate-spin" />} Create Floor
          </button>
        </div>
      </form>
    </Modal>
  )
}

/* ═══════════════════════ ADD TABLE MODAL ═══════════════════════ */

function AddTableModal({ outletId, floorId, onClose }: { outletId: string; floorId: string; onClose: () => void }) {
  const [tableNumber, setTableNumber] = useState('')
  const [capacity, setCapacity] = useState(4)
  const [minCapacity, setMinCapacity] = useState(1)
  const [shape, setShape] = useState('Round')
  const [isCombinable, setIsCombinable] = useState(false)
  const createMut = useCreateTable()
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMut.mutate({ floorId, outletId, tableNumber, capacity, minCapacity, shape, posX: snap(60 + Math.random() * 400), posY: snap(60 + Math.random() * 300), rotation: 0, isCombinable }, { onSuccess: () => onClose() })
  }
  return (
    <Modal isOpen onClose={onClose} title="Add Table" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Table Number</label>
            <input value={tableNumber} onChange={e => setTableNumber(e.target.value)} required
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
              placeholder="e.g. T1, A1" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Shape</label>
            <select value={shape} onChange={e => setShape(e.target.value)}
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none">
              {['Round', 'Square', 'Rectangle', 'Booth', 'HighTop', 'Bar'].map(s => <option key={s} value={s}>{s === 'HighTop' ? 'High Top' : s}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Capacity</label>
            <input type="number" min={1} max={20} value={capacity} onChange={e => setCapacity(Number(e.target.value))} required
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1.5">Min Capacity</label>
            <input type="number" min={1} max={20} value={minCapacity} onChange={e => setMinCapacity(Number(e.target.value))}
              className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none" />
          </div>
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={isCombinable} onChange={e => setIsCombinable(e.target.checked)}
            className="rounded border-gray-300 text-orange-500 focus:ring-orange-500" />
          <span className="text-sm text-gray-700">Combinable with adjacent tables</span>
        </label>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
          <button type="submit" disabled={createMut.isPending}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
            {createMut.isPending && <Loader2 size={14} className="animate-spin" />} Add Table
          </button>
        </div>
      </form>
    </Modal>
  )
}

/* ═══════════════════════ ADD LANDMARK MODAL ═══════════════════════ */

function AddLandmarkModal({ floorId, onCreate, onClose }: { floorId: string; onCreate: { mutate: (data: any, opts?: any) => void; isPending: boolean }; onClose: () => void }) {
  const [type, setType] = useState<string>('Entrance')
  const [label, setLabel] = useState('')
  const handleAdd = () => {
    onCreate.mutate({
      floorId, type, label: label.trim() || undefined,
      posX: snap(80 + Math.random() * 300), posY: snap(80 + Math.random() * 200),
      width: type === 'Wall' ? 200 : type === 'Bar' ? 200 : 80,
      height: type === 'Wall' ? 20 : type === 'Bar' ? 50 : 80,
      color: landmarkColors[type],
    }, { onSuccess: () => onClose() })
  }
  return (
    <Modal isOpen onClose={onClose} title="Add Landmark" size="sm">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-2">Type</label>
          <div className="grid grid-cols-4 gap-2">
            {landmarkTypes.map(t => {
              const Icon = landmarkIcons[t] ?? LandmarkIcon
              const color = landmarkColors[t] ?? '#6b7280'
              return (
                <button key={t} onClick={() => setType(t)}
                  className={cn('flex flex-col items-center gap-1 p-2.5 rounded-xl border-2 text-xs transition',
                    type === t ? 'border-orange-400 bg-orange-50' : 'border-gray-200 hover:border-gray-300')}>
                  <Icon size={18} style={{ color }} />
                  <span className="text-[10px]">{t}</span>
                </button>
              )
            })}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1.5">Label (optional)</label>
          <input value={label} onChange={e => setLabel(e.target.value)}
            className="w-full h-10 rounded-xl border border-zinc-200 bg-zinc-50/50 px-4 text-sm focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-500/20 focus:outline-none"
            placeholder="e.g. Main Entrance, VIP Bar" />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 transition">Cancel</button>
          <button onClick={handleAdd} disabled={onCreate.isPending}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-sm shadow-orange-500/20 transition disabled:opacity-50">
            {onCreate.isPending && <Loader2 size={14} className="animate-spin" />} Add Landmark
          </button>
        </div>
      </div>
    </Modal>
  )
}
