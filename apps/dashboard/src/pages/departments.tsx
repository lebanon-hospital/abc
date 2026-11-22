import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ellipsis, Pencil, Plus, Trash2 } from 'lucide-react'
import { api } from '@/api/client'
import { MedicalIcon } from '@/lib/medical-icons'
import { cn } from '@/lib/utils'
import { OrderCell, useOrdering, useRowDrag } from '@/components/shared/inline-order'
import { useI18n } from '@/lib/i18n'
import { toast } from 'sonner'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

type Department = {
  id: string
  slug: string
  nameAr: string
  nameEn: string
  descriptionAr: string | null
  descriptionEn: string | null
  contentAr: string | null
  contentEn: string | null
  imageUrl: string | null
  icon: string | null
  kind: 'medical' | 'facility'
  sortOrder: number
  status: 'draft' | 'published' | 'archived'
  doctorsCount?: number
}

export function DepartmentsPage() {
  const { t, dir } = useI18n()
  const queryClient = useQueryClient()

  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const kind = params.get('kind') === 'facility' ? 'facility' : 'medical'
  const [deleting, setDeleting] = useState<Department | null>(null)

  const listQuery = useQuery({
    queryKey: ['departments'],
    queryFn: () => api<{ data: Department[] }>('/departments/admin/'),
    placeholderData: keepPreviousData,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api<void>(`/departments/admin/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['departments'] })
      setDeleting(null)
      toast.success(t('toast.deleted'))
    },
    onError: (e: Error) => toast.error(e.message),
  })

  function openCreate() { navigate(`/departments/new?kind=${kind}`) }
  function openEdit(dept: Department) { navigate(`/departments/${dept.id}/edit`) }

  const all = listQuery.data?.data ?? []
  const ordering = useOrdering('departments', [['departments']])
  const drag = useRowDrag(ordering)
  const rows = ordering.sortRows(all.filter((d) => (d.kind ?? 'medical') === kind))
  const counts = { medical: all.filter((d) => d.kind !== 'facility').length, facility: all.filter((d) => d.kind === 'facility').length }
  const statusLabel: Record<string, string> = {
    published: t('departments.published'),
    draft: t('departments.draft'),
    archived: t('departments.archived'),
  }

  return (
    <div className="space-y-4 p-3 lg:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-xl font-bold sm:text-2xl">{t('departments.title')}</h1>
          <p className="text-sm text-muted-foreground">{t(kind === 'facility' ? 'departments.kindFacilityHint' : 'departments.kindMedicalHint')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t(kind === 'facility' ? 'departments.addFacility' : 'departments.add')}
          </Button>
        </div>
      </div>

      <div role="tablist" className="inline-flex rounded-lg border p-1">
        {(['medical', 'facility'] as const).map((k) => (
          <button key={k} role="tab" type="button" aria-selected={kind === k}
            onClick={() => setParams(k === 'medical' ? {} : { kind: k }, { replace: true })}
            className={cn('rounded-md px-4 py-1.5 text-sm font-semibold transition-colors',
              kind === k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
            {t(k === 'facility' ? 'departments.kindFacility' : 'departments.kindMedical')}
            <span className="ms-2 rounded-full bg-background/20 px-1.5 text-xs tabular-nums">{counts[k]}</span>
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table className="min-w-160">
          <TableHeader>
            <TableRow>
              <TableHead className="w-24">{t('reorder.order')}</TableHead>
              <TableHead className="w-14" />
              <TableHead>{t('departments.nameAr')}</TableHead>
              <TableHead>{t('departments.nameEn')}</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>{t('departments.doctorsCount')}</TableHead>
              <TableHead>{t('departments.status')}</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {listQuery.isLoading ? (
              [...Array(3)].map((_, i) => (
                <TableRow key={i}>
                  {[...Array(8)].map((_, j) => (
                    <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                  {t('departments.none')}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((dept) => (
                <TableRow key={dept.id} {...drag.rowProps(dept.id)} className={cn('cursor-pointer', drag.rowProps(dept.id).className)} onClick={() => openEdit(dept)}>
                  <TableCell><OrderCell id={dept.id} ordering={ordering} /></TableCell>
                  <TableCell>
                    <span className="grid size-9 place-items-center rounded-full bg-primary/10 text-primary" title={dept.icon ?? undefined}>
                      <MedicalIcon name={dept.icon} size={22} />
                    </span>
                  </TableCell>
                  <TableCell className="font-medium" dir="rtl">{dept.nameAr}</TableCell>
                  <TableCell dir="ltr">{dept.nameEn}</TableCell>
                  <TableCell className="text-muted-foreground" dir="ltr">{dept.slug}</TableCell>
                  <TableCell>{dept.doctorsCount ?? 0}</TableCell>
                  <TableCell>
                    <Badge variant={dept.status === 'published' ? 'default' : 'secondary'}>
                      {statusLabel[dept.status]}
                    </Badge>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={t('common.actions')} />}>
                        <Ellipsis className="h-4 w-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align={dir === 'rtl' ? 'start' : 'end'}>
                        <DropdownMenuItem onClick={() => openEdit(dept)}>
                          <Pencil className="h-4 w-4" />
                          {t('departments.edit')}
                        </DropdownMenuItem>
                        <DropdownMenuItem variant="destructive" onClick={() => setDeleting(dept)}>
                          <Trash2 className="h-4 w-4" />
                          {t('common.delete')}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Delete confirm */}
      <AlertDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('departments.deleteConfirm')}</AlertDialogTitle>
            <AlertDialogDescription dir="rtl">{deleting?.nameAr}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && deleteMutation.mutate(deleting.id)}>
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
