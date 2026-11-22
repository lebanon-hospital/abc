import { CircleAlert, CircleCheck, ImagePlus, Link2, Loader2, Ruler, Trash2, UploadCloud } from 'lucide-react'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { api } from '@/api/client'
import { useI18n } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { specRatio, type ImageSpec } from '@/lib/image-specs'

type UploadResponse = { url: string; thumbUrl: string | null }

type Props = {
  /** Current image URL ('' when unset) */
  value: string
  onChange: (url: string) => void
  /** square (avatars) or wide (banners) preview — ignored when `spec` is given */
  aspect?: 'square' | 'wide'
  /** How the website displays this image: shows the size to upload, previews the crop and checks the file. */
  spec?: ImageSpec
}

/** Natural size of an image URL (null while loading / unknown). */
function useNaturalSize(src: string) {
  const [size, setSize] = useState<{ w: number; h: number; src: string } | null>(null)
  useEffect(() => {
    if (!src) return
    let alive = true
    const img = new Image()
    img.onload = () => { if (alive) setSize({ w: img.naturalWidth, h: img.naturalHeight, src }) }
    img.src = src
    return () => { alive = false }
  }, [src])
  return size && size.src === src ? size : null
}

const ratioText = (w: number, h: number) => {
  const r = w / h
  const known: [number, string][] = [[1, '1:1'], [16 / 9, '16:9'], [9 / 16, '9:16'], [16 / 10, '16:10'], [3 / 2, '3:2'], [4 / 3, '4:3'], [2, '2:1'], [1.9, '1.9:1']]
  const hit = known.find(([k]) => Math.abs(k - r) / k < 0.02)
  return hit ? hit[1] : `${r.toFixed(2)}:1`
}

/**
 * Image picker with two sources:
 * - drag & drop / browse → uploaded to /storage/images, which auto-compresses
 *   to WebP (max 1920px) and generates a 400px thumbnail on the backend
 * - or paste an external image URL
 */
export function ImageInput({ value, onChange, aspect = 'wide', spec }: Props) {
  const { t, locale } = useI18n()
  const natural = useNaturalSize(value)
  const target = spec ? specRatio(spec) : null
  const ratioOff = natural && target ? Math.abs(natural.w / natural.h - target) / target > 0.08 : false
  const tooSmall = natural && spec ? natural.w < spec.width * 0.6 && natural.h < spec.height * 0.6 : false
  const [dragOver, setDragOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [urlMode, setUrlMode] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function upload(file: File) {
    if (!file.type.startsWith('image/')) {
      setError(t('imageInput.notImage'))
      return
    }
    setError(null)
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await api<UploadResponse>('/storage/images', { method: 'POST', body: form })
      onChange(res.url)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setUploading(false)
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void upload(file)
  }

  return (
    <div className="space-y-2">
      {spec && (
        <div className="flex items-start gap-2 rounded-md bg-muted/60 px-2.5 py-2 text-xs">
          <Ruler className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              {t('imageInput.recommended')}: <span dir="ltr" className="tabular-nums">{spec.width} × {spec.height} px</span>
              {spec.ratio !== 'any' && <> · {t('imageInput.ratio')} <span dir="ltr">{spec.ratio}</span></>}
            </p>
            <p className="text-muted-foreground">{locale === 'ar' ? spec.note.ar : spec.note.en}</p>
          </div>
        </div>
      )}
      {value ? (
        <div
          className={cn(
            'group relative overflow-hidden rounded-lg border border-border',
            spec ? (target && target < 1 ? 'h-64' : 'w-full max-w-md') : aspect === 'square' ? 'size-28' : 'h-36 w-full',
            spec?.fit === 'contain' && 'bg-[repeating-conic-gradient(#0000000d_0_25%,transparent_0_50%)] [background-size:16px_16px]',
          )}
          style={spec ? (target ? { aspectRatio: target, maxHeight: '16rem' } : { height: '8rem' }) : undefined}
        >
          <img src={value} alt="" className={cn('h-full w-full', spec?.fit === 'contain' ? 'object-contain p-2' : 'object-cover')} />
          <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-md bg-white/90 px-3 py-1.5 text-xs font-bold text-neutral-900"
            >
              {t('imageInput.replace')}
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="flex items-center gap-1 rounded-md bg-destructive px-3 py-1.5 text-xs font-bold text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t('common.delete')}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={cn(
            'flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-7 text-muted-foreground transition-colors',
            dragOver ? 'border-primary bg-primary/5 text-foreground' : 'border-border hover:border-primary/40 hover:bg-muted/50',
            aspect === 'square' && 'size-40',
          )}
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <UploadCloud className="h-6 w-6" />
          )}
          <span className="text-xs font-semibold">
            {uploading ? t('imageInput.uploading') : t('imageInput.dropHere')}
          </span>
        </button>
      )}

      {/* hidden file input (also used by "replace") */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void upload(file)
          e.target.value = ''
        }}
      />

      {uploading && value && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          {t('imageInput.uploading')}
        </p>
      )}

      {/* URL mode toggle for external images */}
      <div className="flex items-center gap-2">
        {urlMode ? (
          <div className="flex flex-1 items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              dir="ltr"
              type="url"
              placeholder="https://…"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onBlur={() => setUrlMode(false)}
              className="h-8 w-full rounded-md border border-border bg-transparent px-2 text-xs outline-none focus:border-primary"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setUrlMode(true)}
            className="flex items-center gap-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            {t('imageInput.fromUrl')}
          </button>
        )}
      </div>

      {spec && value && natural && (
        <div className={cn('flex items-start gap-1.5 text-xs', ratioOff || tooSmall ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400')}>
          {ratioOff || tooSmall ? <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <CircleCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
          <p>
            {t('imageInput.current')}: <span dir="ltr" className="tabular-nums">{natural.w} × {natural.h} px ({ratioText(natural.w, natural.h)})</span>
            {ratioOff && <> — {spec.fit === 'contain' ? t('imageInput.ratioOffContain') : t('imageInput.ratioOff')}</>}
            {tooSmall && <> — {t('imageInput.tooSmall')}</>}
            {!ratioOff && !tooSmall && <> — {t('imageInput.fits')}</>}
          </p>
        </div>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
