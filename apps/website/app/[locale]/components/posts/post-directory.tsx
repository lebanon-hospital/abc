 'use client'
import { useEffect, useState } from 'react'
import { MultiSelect } from '../ui/multi-select'
import { BookingButton } from '../booking-provider'
import { QueryState } from '../query-state'
import Link from 'next/link'
import { Search, BookOpen } from 'lucide-react'
import type { Post, PostsPage } from '@/lib/posts'
import type { Locale } from '@/lib/i18n'
import { useSite } from '../site-context'
import { DirectoryHeader } from '../directory/directory-header'
import { ArticleCard, NewsCard } from './post-cards'
export function PostDirectory({locale,type,initial,categories,featuredPosts}:{locale:Locale;type:'article'|'news';initial:PostsPage;categories:string[];featuredPosts:Post[]}) {
  const [query, setQuery] = useState('')
  const search = new URLSearchParams(query)
  const ar = locale === 'ar'
  const site = useSite()
  const page = Math.max(1, Math.min(10000, Number.parseInt(search.get('page') ?? '1', 10) || 1))
  const q = (search.get('q') ?? '').slice(0,100)
  const category = search.getAll('category').flatMap(value=>value.split(',')).filter(Boolean).join(',').slice(0,2000)
  const selectedCategories = category ? category.split(',') : []
  const [searchDraft,setSearchDraft] = useState(q)
  useEffect(()=>setSearchDraft(q),[q])
  function updateFilters(values:string[],text=q) {
    const params=new URLSearchParams()
    if(text.trim())params.set('q',text.trim())
    if(values.length)params.set('category',values.join(','))
    window.history.replaceState(null,'',`${base}${params.size ? `?${params}` : ''}`)
  }
  const base = `/${locale}/${type === 'news' ? 'news' : 'blog'}`
  const [result,setResult] = useState(initial)
  const [loading,setLoading] = useState(false)
  const [failed,setFailed] = useState(false)
  useEffect(() => {
    setFailed(false)
    if (!q && !category && page === 1) { setResult(initial); setLoading(false); return }
    const controller = new AbortController()
    setLoading(true)
    const query = new URLSearchParams({locale,type,q,category,page:String(page),limit:'9'})
    fetch(`/api/posts?${query}`, {signal:controller.signal})
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then(data => { if (!controller.signal.aborted) setResult(data) })
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [locale,type,q,category,page,initial])
  const featured = !q && !category && page === 1 ? featuredPosts : []
  const pageHref = (next: number) => `${base}?${new URLSearchParams({ q, category, page: String(next) })}`


  return (
    <div className="hospital-directory">
      <QueryState onChange={setQuery} />
      <DirectoryHeader locale={locale} title={type === 'news' ? (ar ? 'أخبار المستشفى' : 'Hospital news') : (ar ? 'المدونة والمقالات الطبية' : 'Health articles & blog')} label={ar ? 'معلومات تهمك' : 'INFORMATION FOR YOU'} description={type === 'news' ? (ar ? 'آخر الأخبار والفعاليات والتحديثات من مستشفى ABC.' : 'The latest news, events, and updates from ABC Hospital.') : (ar ? 'مقالات ومعلومات صحية يشاركها فريق المستشفى لمساعدتك على فهم رعايتك.' : 'Health articles and information shared by our hospital team to help you understand your care.')} />

      <section className="hospital-container directory-filter-bar post-directory-filters" aria-label={ar ? 'تصفية المنشورات' : 'Filter posts'}>
        <form onSubmit={event=>{event.preventDefault();updateFilters(selectedCategories,searchDraft)}}><label htmlFor="post-search">{ar?'بحث':'Search'}</label><div className="directory-search-control"><input id="post-search" type="search" value={searchDraft} onChange={event=>setSearchDraft(event.target.value)} maxLength={100} placeholder={ar?'ابحث عن موضوع…':'Search a topic…'}/><button type="submit" aria-label={ar?'بحث':'Search'}><Search size={19}/></button></div></form>
        <div><label htmlFor="post-categories">{ar?'التصنيفات':'Topics'}</label><MultiSelect id="post-categories" locale={locale} options={categories.map(value=>({value,label:value}))} value={selectedCategories} onChange={values=>updateFilters(values)} placeholder={ar?'كل التصنيفات — اختر واحدًا أو أكثر':'All topics — select one or more'}/></div>
      </section>

      {/* Featured — big editorial cards on desktop, normal cards on mobile */}
      {featured.length > 0 && (
        <section className="hospital-container featured-posts" aria-label={ar ? 'مقالات مختارة' : 'Featured articles'}>
          <div className="hospital-section-title">
            <div>
              <p className="hospital-eyebrow">{ar ? 'اختيارات المحرر' : "EDITORS' PICKS"}</p>
              <h2>{ar ? 'مقالات مختارة' : 'Featured articles'}</h2>
            </div>
          </div>
          <div className="featured-grid">
            {featured.map(post => (
              <Link key={post.id} href={`/${locale}/blog/${post.slug}`} className="featured-card">
                <div className="featured-cover">
                  {post.coverUrl ? <img src={post.coverUrl} alt="" loading="lazy" /> : <BookOpen size={48} strokeWidth={1.2} />}
                </div>
                <div className="featured-copy">
                  <p className="post-kicker">{post.category}</p>
                  <h3>{post.title}</h3>
                  <p className="post-excerpt">{post.excerpt}</p>
                  <span className="featured-cta">{ar ? 'اقرأ المقال' : 'Read article'} →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="hospital-container latest-posts">
        <div className="post-toolbar">
          <nav aria-label={ar ? 'نوع المنشورات' : 'Post type'}>
            <Link href={`/${locale}/blog`} aria-current={type === 'article' ? 'page' : undefined}>{ar ? 'المقالات' : 'Articles'}</Link>
            <Link href={`/${locale}/news`} aria-current={type === 'news' ? 'page' : undefined}>{ar ? 'الأخبار' : 'News'}</Link>
          </nav>
        </div>

        <div className="post-layout">
          {/* main column */}
          <div>
            {loading && <p role="status" className="mb-3 text-sm text-muted-foreground">{ar ? 'جارٍ تحديث النتائج…' : 'Updating results…'}</p>}
            {failed ? <p role="alert">{ar ? 'تعذر تحميل المنشورات. حاول مرة أخرى.' : 'Unable to load posts. Please try again.'}</p> : result.data.length ? (
              type === 'news'
                ? <div className="news-list">{result.data.map(post => <NewsCard key={post.id} post={post} locale={locale} />)}</div>
                : <div className="post-grid post-grid-2">{result.data.map(post => <ArticleCard key={post.id} post={post} locale={locale} />)}</div>
            ) : (
              <div className="hospital-directory-empty">
                <BookOpen size={35} />
                <h2>{q ? (ar ? 'لا توجد نتائج' : 'No matching posts') : (ar ? 'لا توجد منشورات حالياً' : 'No posts published yet')}</h2>
                <p>{ar ? 'تصفح الأخبار أو عد قريباً للاطلاع على جديدنا.' : 'Explore our news or check back for updates.'}</p>
                {q && <Link href={base}>{ar ? 'مسح البحث' : 'Clear search'}</Link>}
              </div>
            )}
            {result.total > 9 && (
              <nav className="post-pagination" aria-label={ar ? 'صفحات النتائج' : 'Pagination'}>
                {page > 1 && <Link href={pageHref(page - 1)}>{ar ? 'السابق' : 'Previous'}</Link>}
                <span>{page} / {Math.ceil(result.total / 9)}</span>
                {page * 9 < result.total && <Link href={pageHref(page + 1)}>{ar ? 'التالي' : 'Next'}</Link>}
              </nav>
            )}
          </div>

          {/* sidebar: search + categories + promo pic */}
          <aside className="post-sidebar">
            {/* promo picture card */}
            <div className="post-sidebar-promo">
              {site.blogPromo.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={site.blogPromo.image} alt={ar ? site.name.ar : site.name.en} loading="lazy" />
              )}
              <div>
                {(ar ? site.blogPromo.eyebrow.ar : site.blogPromo.eyebrow.en) && <p className="hospital-eyebrow">{ar ? site.blogPromo.eyebrow.ar : site.blogPromo.eyebrow.en}</p>}
                <strong>{(ar ? site.blogPromo.title.ar : site.blogPromo.title.en) || (ar ? 'احجز موعدك بسهولة' : 'Book your visit with ease')}</strong>
                <BookingButton locale={locale} className="post-sidebar-promo-cta" />
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  )
}
