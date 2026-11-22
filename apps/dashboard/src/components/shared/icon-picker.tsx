import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { MEDICAL_ICON_KEYS, MedicalIcon, medicalIcons, type MedicalIconKey } from '@/lib/medical-icons'
import { Input } from '@/components/ui/input'

/** Searchable grid of department icons; the selected one is highlighted. */
export function MedicalIconPicker({ value, onChange }: { value: string | null; onChange: (key: MedicalIconKey) => void }) {
  const { t, locale } = useI18n()
  const [q, setQ] = useState('')
  const keys = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return MEDICAL_ICON_KEYS
    return MEDICAL_ICON_KEYS.filter((k) => k.includes(needle) || medicalIcons[k].ar.includes(needle) || medicalIcons[k].en.toLowerCase().includes(needle))
  }, [q])

  return (
    <div className="space-y-2">
      <div className="relative max-w-xs">
        <Search className="pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="ps-8" placeholder={t('iconPicker.search')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div role="radiogroup" aria-label={t('iconPicker.label')} className="grid max-h-64 grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-1.5 overflow-y-auto rounded-md border p-1.5">
        {keys.map((key) => {
          const selected = value === key
          const name = locale === 'ar' ? medicalIcons[key].ar : medicalIcons[key].en
          return (
            <button key={key} type="button" role="radio" aria-checked={selected} title={name} onClick={() => onChange(key)}
              className={cn('flex flex-col items-center gap-1 rounded-md border border-transparent p-2 text-center transition-colors hover:bg-muted',
                selected && 'border-primary bg-primary/10 text-primary')}>
              <MedicalIcon name={key} size={30} />
              <span className="line-clamp-2 text-[0.65rem] leading-tight text-muted-foreground">{name}</span>
            </button>
          )
        })}
        {keys.length === 0 && <p className="col-span-full p-4 text-center text-xs text-muted-foreground">{t('iconPicker.none')}</p>}
      </div>
    </div>
  )
}
