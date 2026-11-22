import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, ArrowLeft, Loader2, Eye, Pencil } from 'lucide-react'
import { api } from '@/api/client'
import { OrderCell, useOrdering, useRowDrag } from '@/components/shared/inline-order'
import { cn } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'
import { slugify } from '@/lib/slugify'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RichTextEditor } from '@/components/shared/richtext-editor'
import { ImageInput } from '@/components/shared/image-input'
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog'
import { IMAGE_SPECS } from '@/lib/image-specs'

const empty = { slug:'', type:'article', titleAr:'', titleEn:'', excerptAr:'', excerptEn:'', contentAr:'', contentEn:'', categoryId:'', authorAr:'', authorEn:'', seoTitleAr:'', seoTitleEn:'', seoDescriptionAr:'', seoDescriptionEn:'', coverUrl:'', status:'draft', isFeatured:false }
type Post = typeof empty & {id:string; updatedAt:string}
type Page<T> = {data:T[];total:number;page:number;limit:number}
function useCopy() { const {dir}=useI18n(); return (ar:string,en:string)=>dir==='rtl'?ar:en }
function Pager({page,total,onChange}:{page:number;total:number;onChange:(p:number)=>void}) {const l=useCopy();return <div className="flex items-center justify-end gap-3"><Button variant="outline" disabled={page<=1} onClick={()=>onChange(page-1)}>{l('السابق','Previous')}</Button><span>{page} / {Math.max(1,Math.ceil(total/12))}</span><Button variant="outline" disabled={page*12>=total} onClick={()=>onChange(page+1)}>{l('التالي','Next')}</Button></div>}

export function PostsPage() {
 const l=useCopy(); const [page,setPage]=useState(1); const [q,setQ]=useState(''); const [type,setType]=useState<'article'|'news'>('article')
 const [deleting,setDeleting]=useState<{id:string}|null>(null); const cache=useQueryClient()
 const searching=q.trim().length>0
 const query=useQuery({queryKey:['posts',page,q],queryFn:()=>api<Page<Post>>(`/posts/admin/?page=${page}&limit=12&q=${encodeURIComponent(q)}`),enabled:searching})
 const ordering=useOrdering('posts',[['posts']]); const drag=useRowDrag(ordering)
 const ordered=ordering.inGroup(type)
 const remove=useMutation({mutationFn:(id:string)=>api(`/posts/admin/${id}`,{method:'DELETE'}),onSuccess:()=>{setDeleting(null);void cache.invalidateQueries({queryKey:['posts']});void cache.invalidateQueries({queryKey:['ordering','posts']});toast.success(l('تم الحذف','Deleted'))}})
 const statusText=(st?:string|null)=>st==='published'?l('منشور','Published'):st==='archived'?l('مؤرشف','Archived'):l('مسودة','Draft')
 const actions=(id:string)=><div className="flex shrink-0 gap-1" onClick={e=>e.stopPropagation()}><Button variant="outline" size="sm" render={<Link to={`/content/posts/${id}`}/>}>{l('تعديل','Edit')}</Button><Button variant="ghost" size="sm" onClick={()=>{remove.reset();setDeleting({id})}}>{l('حذف','Delete')}</Button></div>
 return <div className="space-y-5 p-4 lg:p-6">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">{l('المقالات والأخبار','Articles & news')}</h1><p className="mt-1 text-sm text-muted-foreground">{l('إدارة المدونة والأخبار — الترتيب هنا هو نفس ترتيب العرض على الموقع','Manage the blog and news — the order here is the order on the website')}</p></div><Button render={<Link to="/content/posts/new"/>}><Plus className="size-4"/>{l('إضافة منشور','New post')}</Button></div>
  <div className="flex flex-wrap items-center gap-3">
   <div role="tablist" className="inline-flex rounded-lg border p-1">{(['article','news'] as const).map(k=><button key={k} role="tab" type="button" aria-selected={!searching&&type===k} onClick={()=>{setType(k);setQ('')}} className={cn('rounded-md px-4 py-1.5 text-sm font-semibold transition-colors',!searching&&type===k?'bg-primary text-primary-foreground':'text-muted-foreground hover:text-foreground')}>{k==='article'?l('مقالات','Articles'):l('أخبار','News')}<span className="ms-2 tabular-nums opacity-80">{ordering.inGroup(k).length}</span></button>)}</div>
   <Input aria-label={l('بحث','Search posts')} placeholder={l('ابحث عن عنوان…','Search titles…')} value={q} onChange={e=>{setQ(e.target.value);setPage(1)}} className="max-w-xs"/>
  </div>
  {searching ? (
   query.isPending?<Loader2 className="animate-spin"/>:query.isError?<p role="alert">{query.error.message}</p>:<><div className="divide-y rounded-xl border">{query.data.data.length===0?<p className="p-8 text-center text-muted-foreground">{l('لا توجد نتائج','No results')}</p>:query.data.data.map(post=><div key={post.id} className="flex flex-wrap items-center justify-between gap-4 p-4"><Link to={`/content/posts/${post.id}`} className="min-w-0 flex-1"><h2 className="font-semibold">{l(post.titleAr,post.titleEn)}</h2><p className="mt-1 text-sm text-muted-foreground">{post.type==='article'?l('مقال / مدونة','Article / blog'):l('خبر','News')} · {statusText(post.status)}</p></Link>{actions(post.id)}</div>)}</div><Pager page={page} total={query.data.total} onChange={setPage}/></>
  ) : ordering.isLoading ? <Loader2 className="animate-spin"/> : (
   <div className="divide-y rounded-xl border">{ordered.length===0?<p className="p-8 text-center text-muted-foreground">{l('لا توجد منشورات. أضف أول منشور.','No posts yet. Create your first post.')}</p>:ordered.map(post=>{const rp=drag.rowProps(post.id);return <div key={post.id} {...rp} className={cn('flex items-center gap-3 p-3',rp.className)}>
    <OrderCell id={post.id} ordering={ordering}/>
    {post.image?<img src={post.image} alt="" className="size-12 shrink-0 rounded object-cover"/>:<span className="size-12 shrink-0 rounded bg-muted"/>}
    <Link to={`/content/posts/${post.id}`} className="min-w-0 flex-1"><h2 className="truncate font-semibold">{l(post.labelAr,post.labelEn)}</h2><p className="mt-0.5 text-sm text-muted-foreground">{statusText(post.badge)}</p></Link>
    {actions(post.id)}
   </div>})}</div>
  )}
  <AlertDialog open={!!deleting} onOpenChange={open=>!open&&!remove.isPending&&setDeleting(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{l('حذف المنشور؟','Delete this post?')}</AlertDialogTitle><AlertDialogDescription>{l('سيتم حذف المنشور نهائياً. يمكنك أرشفته من المحرر بدلاً من ذلك.','This permanently deletes the post. You can archive it from the editor instead.')}</AlertDialogDescription></AlertDialogHeader>{remove.isError&&<p role="alert">{remove.error.message}</p>}<AlertDialogFooter><AlertDialogCancel disabled={remove.isPending}>{l('إلغاء','Cancel')}</AlertDialogCancel><AlertDialogAction disabled={remove.isPending} onClick={e=>{e.preventDefault();if(deleting)remove.mutate(deleting.id)}}>{l('حذف','Delete')}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
 </div>
}

export function PostEditPage() {
 const {id}=useParams();const l=useCopy();const query=useQuery({queryKey:['post',id],queryFn:()=>api<Post>(`/posts/admin/${id}`),enabled:id!=='new'})
 if(id!=='new'&&query.isPending)return <div className="p-8"><Loader2 className="animate-spin"/></div>
 if(id!=='new'&&query.isError)return <div className="space-y-4 p-8"><p role="alert">{query.error.message}</p><Button onClick={()=>void query.refetch()}>{l('إعادة المحاولة','Retry')}</Button><Link to="/content">{l('العودة','Back')}</Link></div>
 return <PostEditor key={id} post={id==='new'?undefined:query.data}/>
}
function PostEditor({post}:{post?:Post}) {
 const l=useCopy();const navigate=useNavigate();const cache=useQueryClient();const [form,setForm]=useState(()=>({...empty,...post,coverUrl:post?.coverUrl??''}));const [lang,setLang]=useState<'ar'|'en'>('ar');const [preview,setPreview]=useState(false);const [validation,setValidation]=useState('')
 const cats=useQuery({queryKey:['post-categories'],queryFn:()=>api<{data:{id:string;nameAr:string;nameEn:string}[]}>('/post-categories/admin/')})
 const field=(key:keyof typeof empty,value:string|boolean)=>setForm(f=>({...f,[key]:value,...(key==='titleAr'||key==='titleEn'?{slug:slugify(key==='titleEn'?String(value):(f.titleEn||String(value)))}:{})}))
 const suffix=lang==='ar'?'Ar':'En'
 const save=useMutation({mutationFn:()=>api<Post>(post?`/posts/admin/${post.id}`:'/posts/admin/',{method:post?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...form,categoryId:form.categoryId||null})}),onSuccess:()=>{void cache.invalidateQueries({queryKey:['posts']});void cache.invalidateQueries({queryKey:['post']});toast.success(l('تم الحفظ','Saved'));navigate('/content')},onError:(e:Error)=>toast.error(e.message)})
 return <div className="mx-auto max-w-7xl space-y-5 p-4 lg:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><Button variant="outline" size="icon" render={<Link to="/content"/>} aria-label={l('العودة','Back')}><ArrowLeft className="size-4 rtl:rotate-180"/></Button><h1 className="text-2xl font-bold">{post?l('تعديل المنشور','Edit post'):l('منشور جديد','New post')}</h1></div><Button variant="outline" onClick={()=>setPreview(!preview)}>{preview?<Pencil className="size-4"/>:<Eye className="size-4"/>}{preview?l('المحرر','Editor'):l('معاينة','Preview')}</Button></div>
 <form onSubmit={e=>{e.preventDefault();setValidation('');if(!form.titleAr.trim()||!form.titleEn.trim()){setValidation(l('أدخل عنواناً بالعربية والإنجليزية.','Enter both Arabic and English titles.'));return}if(form.status==='published'&&(!form.contentAr.replace(/<[^>]*>/g,'').trim()||!form.contentEn.replace(/<[^>]*>/g,'').trim())){setValidation(l('أكمل محتوى اللغتين قبل النشر.','Complete both language versions before publishing.'));return}if(!save.isPending)save.mutate()}} className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
 <section className="min-w-0 space-y-5 rounded-xl border bg-card p-5"><div className="flex gap-2" role="group" aria-label={l('لغة المحتوى','Content language')}>{(['ar','en'] as const).map(v=><Button key={v} type="button" variant={v===lang?'default':'outline'} onClick={()=>setLang(v)} aria-pressed={lang===v}>{v==='ar'?'العربية':'English'}</Button>)}</div>
 {preview?<div dir={lang==='ar'?'rtl':'ltr'} className="space-y-4">{form.coverUrl&&<img src={form.coverUrl} alt="" className="max-h-80 w-full rounded-lg object-cover"/>}<h2 className="text-3xl font-bold">{form[`title${suffix}`]}</h2><p className="text-muted-foreground">{form[`excerpt${suffix}`]}</p><RichTextEditor key={`preview-${lang}`} value={form[`content${suffix}`]} onChange={()=>{}} dir={lang==='ar'?'rtl':'ltr'} readOnly/></div>:<div dir={lang==='ar'?'rtl':'ltr'} className="space-y-5">
 {(['title','excerpt','author'] as const).map(key=><div className="space-y-2" key={key}><Label htmlFor={`post-${key}`}>{({title:l('العنوان','Title'),excerpt:l('ملخص','Excerpt'),author:l('اسم الكاتب','Author name')})[key]}</Label>{key==='excerpt'?<Textarea id={`post-${key}`} maxLength={500} value={form[`excerpt${suffix}`]} onChange={e=>field(`excerpt${suffix}`,e.target.value)}/>:<Input id={`post-${key}`} maxLength={key==='title'?180:120} value={form[`${key}${suffix}`]} onChange={e=>field(`${key}${suffix}`,e.target.value)}/>}</div>)}
 <div className="space-y-2"><Label>{l('المحتوى','Content')}</Label><RichTextEditor key={lang} value={form[`content${suffix}`]} onChange={html=>field(`content${suffix}`,html)} dir={lang==='ar'?'rtl':'ltr'}/></div>
 <details className="rounded-lg border p-4"><summary className="font-semibold">{l('إعدادات محركات البحث','Search metadata')}</summary><div className="mt-4 space-y-3"><Label htmlFor="seo-title">{l('عنوان البحث','SEO title')}</Label><Input id="seo-title" maxLength={180} value={form[`seoTitle${suffix}`]} onChange={e=>field(`seoTitle${suffix}`,e.target.value)}/><Label htmlFor="seo-description">{l('وصف البحث','SEO description')}</Label><Textarea id="seo-description" maxLength={320} value={form[`seoDescription${suffix}`]} onChange={e=>field(`seoDescription${suffix}`,e.target.value)}/></div></details></div>}
 </section>
 <aside className="space-y-5 rounded-xl border bg-card p-5 lg:sticky lg:top-4"><h2 className="text-lg font-bold">{l('إعدادات النشر','Publishing')}</h2><div className="space-y-2"><Label htmlFor="post-slug">{l('رابط المنشور (اختياري)','URL slug (optional)')}</Label><Input id="post-slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} value={form.slug} onChange={e=>field('slug',e.target.value)} dir="ltr" placeholder={l('يُولد تلقائياً من العنوان','Auto-generated from title')}/><p className="text-xs text-muted-foreground">{l('اتركه فارغاً ليُولد من العنوان الإنجليزي.','Leave empty to generate from the English title.')}</p></div>
 <div className="space-y-2"><Label htmlFor="post-category">{l('التصنيف','Category')}</Label><Select value={form.categoryId||'none'} onValueChange={v=>field('categoryId',v==='none'?'':(v??''))}><SelectTrigger id="post-category" className="w-full"><SelectValue>{form.categoryId?l(cats.data?.data.find(c=>c.id===form.categoryId)?.nameAr??'',cats.data?.data.find(c=>c.id===form.categoryId)?.nameEn??''):'—'}</SelectValue></SelectTrigger><SelectContent><SelectItem value="none">—</SelectItem>{(cats.data?.data??[]).map(c=><SelectItem key={c.id} value={c.id}>{l(c.nameAr,c.nameEn)}</SelectItem>)}</SelectContent></Select><p className="text-xs text-muted-foreground">{l('أدر التصنيفات من صفحة «تصنيفات المقالات».','Manage categories from the Post Categories page.')}</p></div>
 <div className="space-y-2"><Label htmlFor="post-type">{l('النوع','Type')}</Label><Select value={form.type} onValueChange={v=>v&&field('type',v)}><SelectTrigger id="post-type" className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="article">{l('مقال / مدونة','Article / blog')}</SelectItem><SelectItem value="news">{l('خبر','News')}</SelectItem></SelectContent></Select></div>
 <div className="space-y-2"><Label htmlFor="post-status">{l('الحالة','Status')}</Label><Select value={form.status} onValueChange={v=>v&&field('status',v)}><SelectTrigger id="post-status" className="w-full"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="draft">{l('مسودة','Draft')}</SelectItem><SelectItem value="published">{l('منشور','Published')}</SelectItem><SelectItem value="archived">{l('مؤرشف','Archived')}</SelectItem></SelectContent></Select></div>
 <div className="space-y-2"><Label>{l('صورة الغلاف','Cover image')}</Label><ImageInput spec={IMAGE_SPECS.postCover} value={form.coverUrl} onChange={url=>field('coverUrl',url)}/></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isFeatured} onChange={e=>field('isFeatured',e.target.checked)}/>{l('منشور مميز (حتى ٤ منشورات)','Featured post (max 4)')}</label>
 <p className="text-xs text-muted-foreground">{l('يجب إكمال اللغتين قبل النشر. المسودات لا تظهر على الموقع.','Complete both languages before publishing. Drafts stay off the public website.')}</p>
 {(validation||save.isError)&&<p role="alert" className="text-sm text-destructive">{validation||save.error?.message}</p>}<Button type="submit" disabled={save.isPending} className="w-full">{save.isPending&&<Loader2 className="size-4 animate-spin"/>}{l('حفظ المنشور','Save post')}</Button></aside></form></div>
}
