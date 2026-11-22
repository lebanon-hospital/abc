import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/api/client'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export type OrderEntity = 'departments' | 'doctors' | 'faqs' | 'partners' | 'post-categories' | 'posts'
export type OrderItem = {
  id: string
  group: string | null
  labelAr: string
  labelEn: string
  image?: string | null
  icon?: string | null
  badge?: string | null
}

/**
 * Website display order of a list, editable straight from its table.
 * Moves update the table instantly and save automatically (debounced per
 * group — FAQ page, post type, partner category… are ordered separately).
 */
export function useOrdering(entity: OrderEntity, invalidate: string[][] = []) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['ordering', entity],
    queryFn: () => api<{ data: OrderItem[] }>(`/ordering/${entity}`),
  })
  const [local, setLocal] = useState<OrderItem[] | null>(null)
  const pending = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const latest = useRef<OrderItem[]>([])

  useEffect(() => {
    if (query.data && pending.current.size === 0) setLocal(query.data.data)
  }, [query.data])

  const items = useMemo(() => local ?? query.data?.data ?? [], [local, query.data])
  latest.current = items

  const save = useMutation({
    mutationFn: (body: { ids: string[]; group?: string }) => api(`/ordering/${entity}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }),
    onSuccess: () => {
      for (const key of invalidate) void queryClient.invalidateQueries({ queryKey: key })
      toast.success(t('reorder.saved'), { id: `order-${entity}` })
    },
    onError: (e: Error) => {
      toast.error(e.message)
      setLocal(null)
      void query.refetch()
    },
  })

  const groupKey = (it?: OrderItem) => it?.group ?? ''
  const inGroup = useCallback((g: string, list = items) => list.filter((it) => (it.group ?? '') === g), [items])

  const schedule = useCallback((group: string) => {
    clearTimeout(pending.current.get(group))
    pending.current.set(group, setTimeout(() => {
      pending.current.delete(group)
      const ids = latest.current.filter((it) => (it.group ?? '') === group).map((it) => it.id)
      if (ids.length) save.mutate({ ids, ...(group ? { group } : {}) })
    }, 700))
  }, [save])

  /** Move an item to `toIndex` within its group (0-based). */
  const moveTo = useCallback((id: string, toIndex: number, persist = true) => {
    setLocal((prev) => {
      const list = prev ?? query.data?.data ?? []
      const item = list.find((it) => it.id === id)
      if (!item) return prev
      const g = groupKey(item)
      const group = list.filter((it) => groupKey(it) === g)
      const from = group.indexOf(item)
      const to = Math.max(0, Math.min(group.length - 1, toIndex))
      if (from === to) return prev
      group.splice(from, 1)
      group.splice(to, 0, item)
      // rebuild: keep other groups where they are, replace this group's slots in order
      let k = 0
      return list.map((it) => (groupKey(it) === g ? group[k++] : it))
    })
    if (persist) {
      const g = groupKey(latest.current.find((it) => it.id === id))
      schedule(g)
    }
  }, [query.data, schedule])

  const info = useCallback((id: string) => {
    const item = items.find((it) => it.id === id)
    if (!item) return null
    const group = inGroup(groupKey(item))
    return { position: group.indexOf(item) + 1, count: group.length, group: groupKey(item) }
  }, [items, inGroup])

  /** Sort table rows into display order (by group as given, then position). */
  const sortRows = useCallback(<T extends { id: string }>(rows: T[]) => {
    const index = new Map(items.map((it, i) => [it.id, i]))
    const groupFirst = new Map<string, number>()
    items.forEach((it, i) => { const g = groupKey(it); if (!groupFirst.has(g)) groupFirst.set(g, i) })
    const rank = (id: string) => {
      const it = items.find((x) => x.id === id)
      return it ? [groupFirst.get(groupKey(it)) ?? 0, index.get(id) ?? 0] : [Number.MAX_SAFE_INTEGER, 0]
    }
    return [...rows].sort((a, b) => {
      const [ga, ia] = rank(a.id); const [gb, ib] = rank(b.id)
      return ga - gb || ia - ib
    })
  }, [items])

  return { items, isLoading: query.isLoading, saving: save.isPending, info, moveTo, sortRows, inGroup, schedule }
}

type Ordering = ReturnType<typeof useOrdering>

/** Drag state shared by the rows of one table. */
export function useRowDrag(ordering: Ordering) {
  const [dragId, setDragId] = useState<string | null>(null)
  const rowProps = (id: string) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => { setDragId(id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id) },
    onDragOver: (e: DragEvent) => {
      if (!dragId || dragId === id) return
      const over = ordering.info(id); const dragged = ordering.info(dragId)
      if (!over || !dragged || over.group !== dragged.group) return
      e.preventDefault()
      ordering.moveTo(dragId, over.position - 1, false)
    },
    onDrop: (e: DragEvent) => e.preventDefault(),
    onDragEnd: () => {
      if (dragId) ordering.schedule(ordering.info(dragId)?.group ?? '')
      setDragId(null)
    },
    className: cn(dragId === id && 'opacity-50 bg-primary/5'),
  })
  return { rowProps, dragging: dragId !== null }
}

/** Table cell: drag handle + position number + up/down arrows. */
export function OrderCell({ id, ordering }: { id: string; ordering: Ordering }) {
  const { t } = useI18n()
  const info = ordering.info(id)
  if (!info) return <span className="text-xs text-muted-foreground">—</span>
  const { position, count } = info
  return (
    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
      <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-muted-foreground active:cursor-grabbing" aria-hidden />
      <span className="w-7 text-center text-sm font-bold tabular-nums" title={t('reorder.position')}>{position}</span>
      <div className="flex flex-col">
        <button type="button" className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
          disabled={position === 1} onClick={() => ordering.moveTo(id, position - 2)} aria-label={t('siteEditor.moveUp')}>
          <ArrowUp className="h-3 w-3" />
        </button>
        <button type="button" className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
          disabled={position === count} onClick={() => ordering.moveTo(id, position)} aria-label={t('siteEditor.moveDown')}>
          <ArrowDown className="h-3 w-3" />
        </button>
      </div>
    </div>
  )
}
