import { useEffect, useState, type ReactNode } from 'react'
import {
  ArrowDown, ArrowUp, Award, Building2, ExternalLink, HeartPulse, Loader2, Microscope, Plus,
  RotateCcw, Save, ShieldCheck, Stethoscope, Syringe, Trash2, Undo2, Users,
} from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { formatDateTime } from '@/lib/format'
import { ICONS, siteAssetUrl, type IconName, type L } from '@/lib/site-settings'
import { ImageInput } from '@/components/shared/image-input'
import type { ImageSpec } from '@/lib/image-specs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'

/* ------------------------------------------------------------------ shell -- */

type ShellProps = {
  title: string
  subtitle: string
  /** Public URL of the page being edited, for "View on site". */
  viewUrl?: string
  sections: { id: string; label: string; hidden?: boolean }[]
  state: {
    isLoading: boolean
    error: Error | null
    dirty: boolean
    saving: boolean
    resetting: boolean
    meta?: { updatedAt: string | null; customized: boolean }
    save: () => void
    discard: () => void
    resetToDefaults: () => void
  }
  children: ReactNode
}

/**
 * Layout for every site-content editor: header with status + actions,
 * sticky in-page section nav, and a save bar that appears with unsaved
 * changes (Ctrl/⌘+S saves).
 */
export function EditorShell({ title, subtitle, viewUrl, sections, state, children }: ShellProps) {
  const { t } = useI18n()
  const [confirmReset, setConfirmReset] = useState(false)
  const { dirty, saving, save } = state

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (dirty && !saving) save()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dirty, saving, save])

  if (state.isLoading) {
    return (
      <div className="space-y-4 p-3 lg:p-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    )
  }
  if (state.error) {
    return <p className="p-4 text-sm text-destructive">{state.error.message}</p>
  }

  const updatedAt = state.meta?.updatedAt
  return (
    <div className="p-3 pb-24 lg:p-4 lg:pb-24">
      <header className="mb-5 flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="font-serif text-xl font-bold sm:text-2xl">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {updatedAt
              ? `${t('siteEditor.lastSaved')}: ${formatDateTime(updatedAt)}`
              : t('siteEditor.usingDefaults')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {viewUrl && (
            <Button variant="outline" size="sm" nativeButton={false} render={<a href={viewUrl} target="_blank" rel="noreferrer" />}>
              <ExternalLink className="h-4 w-4" />
              {t('siteEditor.viewOnSite')}
            </Button>
          )}
          {state.meta?.customized && (
            <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)} disabled={state.resetting}>
              <RotateCcw className="h-4 w-4" />
              {t('siteEditor.reset')}
            </Button>
          )}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[11rem_minmax(0,1fr)]">
        <nav className="hidden lg:block" aria-label={t('siteEditor.sections')}>
          <ul className="sticky top-4 space-y-0.5 border-s ps-3 text-sm">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className={cn(
                  'block rounded px-2 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
                  s.hidden && 'line-through opacity-60',
                )}>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-5">{children}</div>
      </div>

      {/* save bar */}
      <div className={cn(
        'fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur transition-transform md:start-(--sidebar-width)',
        dirty ? 'translate-y-0' : 'translate-y-full',
      )} aria-hidden={!dirty}>
        <div className="flex items-center gap-3 px-4 py-3">
          <span className="size-2 shrink-0 rounded-full bg-amber-500" />
          <p className="flex-1 text-sm font-medium">{t('siteEditor.unsaved')}</p>
          <Button variant="ghost" size="sm" onClick={state.discard} disabled={saving} tabIndex={dirty ? 0 : -1}>
            <Undo2 className="h-4 w-4" />
            {t('siteEditor.discard')}
          </Button>
          <Button size="sm" onClick={save} disabled={saving} tabIndex={dirty ? 0 : -1}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {t('common.save')}
            <kbd className="ms-1 hidden rounded border border-primary-foreground/30 px-1 text-[0.65rem] opacity-80 sm:inline">Ctrl S</kbd>
          </Button>
        </div>
      </div>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('siteEditor.resetConfirm')}</AlertDialogTitle>
            <AlertDialogDescription>{t('siteEditor.resetHint')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={state.resetToDefaults}>{t('siteEditor.reset')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ---------------------------------------------------------------- section -- */

type SectionProps = {
  id: string
  title: string
  description?: string
  /** Pass both to show a "Show on website" switch. Hidden sections are dimmed but stay editable. */
  visible?: boolean
  onVisibleChange?: (v: boolean) => void
  children: ReactNode
}

export function EditorSection({ id, title, description, visible, onVisibleChange, children }: SectionProps) {
  const { t } = useI18n()
  const toggle = onVisibleChange !== undefined && visible !== undefined
  return (
    <section id={id} className="scroll-mt-4 rounded-lg border bg-card">
      <div className="flex items-start gap-3 border-b px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
        </div>
        {toggle && (
          <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
            {visible ? t('siteEditor.shown') : t('siteEditor.hidden')}
            <Switch checked={visible} onCheckedChange={onVisibleChange} />
          </label>
        )}
      </div>
      <div className={cn('space-y-4 p-4 transition-opacity', toggle && !visible && 'opacity-50')}>{children}</div>
    </section>
  )
}

/* ----------------------------------------------------------------- fields -- */

type BilingualProps = {
  label: string
  hint?: string
  value: L
  onChange: (v: L) => void
  multiline?: boolean
  rows?: number
}

/** Arabic and English side by side (stacked on small screens). */
export function BilingualField({ label, hint, value, onChange, multiline, rows = 3 }: BilingualProps) {
  const Field = multiline ? Textarea : Input
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="grid gap-2 md:grid-cols-2">
        {(['ar', 'en'] as const).map((lng) => (
          <div key={lng} className="relative" dir={lng === 'ar' ? 'rtl' : 'ltr'}>
            <span className="pointer-events-none absolute end-2 top-2 z-10 rounded bg-muted px-1.5 text-[0.6rem] font-bold uppercase text-muted-foreground">
              {lng === 'ar' ? 'ع' : 'EN'}
            </span>
            <Field
              dir={lng === 'ar' ? 'rtl' : 'ltr'}
              lang={lng}
              rows={multiline ? rows : undefined}
              className="pe-9"
              value={value[lng]}
              onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => onChange({ ...value, [lng]: e.target.value })}
            />
          </div>
        ))}
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

type TextProps = {
  label: string
  hint?: string
  value: string
  onChange: (v: string) => void
  type?: string
  placeholder?: string
  dir?: 'ltr' | 'rtl'
}

export function TextField({ label, hint, value, onChange, type = 'text', placeholder, dir = 'ltr' }: TextProps) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input type={type} dir={dir} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

const iconComponents: Record<IconName, React.ComponentType<{ className?: string }>> = {
  award: Award, 'heart-pulse': HeartPulse, users: Users, stethoscope: Stethoscope,
  microscope: Microscope, 'shield-check': ShieldCheck, syringe: Syringe, 'building-2': Building2,
}

export function IconSelect({ value, onChange }: { value: IconName; onChange: (v: IconName) => void }) {
  const { t, tLabel } = useI18n()
  const Current = iconComponents[value]
  return (
    <Select value={value} onValueChange={(v) => onChange(v as IconName)}>
      <SelectTrigger className="w-full sm:w-44" aria-label={t('siteEditor.icon')}>
        <SelectValue>
          <Current className="h-4 w-4" />
          <span className="truncate">{tLabel(`siteEditor.icons.${value}`)}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {ICONS.map((name) => {
          const Icon = iconComponents[name]
          return (
            <SelectItem key={name} value={name} label={tLabel(`siteEditor.icons.${name}`)}>
              <Icon className="h-4 w-4" />
              {tLabel(`siteEditor.icons.${name}`)}
            </SelectItem>
          )
        })}
      </SelectContent>
    </Select>
  )
}

/* ------------------------------------------------------------------- list -- */

type ListProps<T> = {
  items: T[]
  onChange: (items: T[]) => void
  create: () => T
  /** Short label for an item's header (e.g. its title); falls back to "#n". */
  itemLabel: (item: T, index: number) => string
  render: (item: T, update: (patch: Partial<T>) => void) => ReactNode
  addLabel: string
  max?: number
  /** Compact = one-line rows (icon + text) instead of cards. */
  compact?: boolean
}

/** Ordered list of repeatable items with add / remove / move up & down. */
export function ListEditor<T>({ items, onChange, create, itemLabel, render, addLabel, max = 50, compact }: ListProps<T>) {
  const { t } = useI18n()
  const update = (i: number, patch: Partial<T>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)))
  const move = (i: number, by: -1 | 1) => {
    const next = [...items]
    ;[next[i], next[i + by]] = [next[i + by], next[i]]
    onChange(next)
  }
  const remove = (i: number) => onChange(items.filter((_, j) => j !== i))

  const controls = (i: number) => (
    <div className="flex shrink-0 items-center gap-0.5">
      <Button type="button" variant="ghost" size="icon" className="size-7" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('siteEditor.moveUp')}>
        <ArrowUp className="h-3.5 w-3.5" />
      </Button>
      <Button type="button" variant="ghost" size="icon" className="size-7" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={t('siteEditor.moveDown')}>
        <ArrowDown className="h-3.5 w-3.5" />
      </Button>
      <Button type="button" variant="ghost" size="icon" className="size-7 text-destructive hover:text-destructive" onClick={() => remove(i)} aria-label={t('common.delete')}>
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  )

  return (
    <div className="space-y-2">
      {items.length === 0 && (
        <p className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">{t('siteEditor.emptyList')}</p>
      )}
      {items.map((item, i) => compact ? (
        <div key={i} className="flex items-start gap-2 rounded-md border bg-background p-2">
          <span className="mt-2 w-5 shrink-0 text-center text-xs font-bold text-muted-foreground">{i + 1}</span>
          <div className="min-w-0 flex-1">{render(item, (p) => update(i, p))}</div>
          {controls(i)}
        </div>
      ) : (
        <div key={i} className="rounded-md border bg-background">
          <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-1.5">
            <span className="text-xs font-bold text-muted-foreground">{i + 1}</span>
            <p className="min-w-0 flex-1 truncate text-sm font-medium">{itemLabel(item, i) || `#${i + 1}`}</p>
            {controls(i)}
          </div>
          <div className="space-y-4 p-3">{render(item, (p) => update(i, p))}</div>
        </div>
      ))}
      {items.length < max && (
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, create()])}>
          <Plus className="h-4 w-4" />
          {addLabel}
        </Button>
      )}
    </div>
  )
}

/** ImageInput that can preview website-relative paths such as `/about/opening.jpg`. */
export function SiteImageInput({ value, onChange, spec }: { value: string; onChange: (v: string) => void; spec?: ImageSpec }) {
  return <ImageInput value={siteAssetUrl(value)} onChange={onChange} spec={spec} />
}
