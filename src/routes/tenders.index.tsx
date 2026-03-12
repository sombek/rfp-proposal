import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { fetchTenders, toggleBookmark, createProposalFromTender } from '~/server/tenders'
import type { Tender, TenderPlatform, TenderSector, TenderCompetitionType } from '~/lib/types'

export const Route = createFileRoute('/tenders/')({
  loader: () => fetchTenders(),
  component: TendersMarketplace,
})

function getDaysRemaining(deadline: string): number {
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-SA', { style: 'decimal' }).format(amount) + ' ريال'
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })
}

function MatchBadge({ score }: { score: number }) {
  let bg: string, text: string, label: string, glow: string
  if (score >= 90) {
    bg = 'bg-green-100 text-green-800 border-green-300'
    glow = 'shadow-[0_0_12px_rgba(34,197,94,0.3)]'
    label = 'مطابقة عالية'
  } else if (score >= 70) {
    bg = 'bg-yellow-100 text-yellow-800 border-yellow-300'
    glow = ''
    label = 'مطابقة جيدة'
  } else if (score >= 50) {
    bg = 'bg-gray-100 text-gray-600 border-gray-300'
    glow = ''
    label = 'مطابقة جزئية'
  } else {
    bg = 'bg-gray-50 text-gray-400 border-gray-200'
    glow = ''
    label = ''
  }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${bg} ${glow}`}>
      {score}%
      {label && <span className="font-medium">— {label}</span>}
    </span>
  )
}

function PlatformChip({ platform }: { platform: TenderPlatform }) {
  const colors: Record<TenderPlatform, string> = {
    'اعتماد': 'bg-blue-100 text-blue-700',
    'نوبكو': 'bg-purple-100 text-purple-700',
    'أرامكو': 'bg-emerald-100 text-emerald-700',
    'STC': 'bg-indigo-100 text-indigo-700',
    'أخرى': 'bg-gray-100 text-gray-600',
  }
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${colors[platform]}`}>
      {platform}
    </span>
  )
}

function StatusBadge({ status, daysRemaining }: { status: string; daysRemaining?: number }) {
  if (status === 'قيد الإعداد') {
    return <span className="inline-flex items-center rounded-md bg-primary-100 px-2 py-0.5 text-[11px] font-semibold text-primary-700">قيد الإعداد</span>
  }
  if (status === 'منتهية') {
    return <span className="inline-flex items-center rounded-md bg-gray-200 px-2 py-0.5 text-[11px] font-semibold text-gray-500">منتهية</span>
  }
  if (daysRemaining !== undefined && daysRemaining <= 7) {
    return <span className="inline-flex items-center rounded-md bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700 animate-pulse">تنتهي قريباً</span>
  }
  return <span className="inline-flex items-center rounded-md bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-700">مفتوحة</span>
}

function TenderCard({
  tender,
  onBookmark,
  onStartProposal,
}: {
  tender: Tender
  onBookmark: (id: string) => void
  onStartProposal: (tender: Tender) => void
}) {
  const daysRemaining = getDaysRemaining(tender.submissionDeadline)

  return (
    <div className="group relative flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:shadow-md hover:border-gray-300">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <MatchBadge score={tender.matchScore} />
          <PlatformChip platform={tender.platform} />
          <StatusBadge status={tender.status} daysRemaining={daysRemaining} />
        </div>
        <button
          onClick={(e) => { e.preventDefault(); onBookmark(tender.id) }}
          className={`shrink-0 rounded-lg p-1.5 transition-colors ${tender.isBookmarked ? 'text-yellow-500 hover:text-yellow-600' : 'text-gray-300 hover:text-yellow-400'}`}
          title={tender.isBookmarked ? 'إزالة من المحفوظات' : 'حفظ في المراقبة'}
        >
          <svg className="h-5 w-5" fill={tender.isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
          </svg>
        </button>
      </div>

      <p className="mb-1 text-xs text-gray-400">{tender.competitionNumber}</p>
      <Link
        to="/tender/$tenderId"
        params={{ tenderId: tender.id }}
        className="mb-2 text-sm font-bold leading-snug text-gray-900 line-clamp-2 hover:text-primary-700 transition-colors"
      >
        {tender.title}
      </Link>
      <p className="mb-2 flex items-center gap-1.5 text-xs text-gray-500">
        <svg className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
        {tender.entity}
      </p>
      <p className="mb-4 text-xs leading-relaxed text-gray-500 line-clamp-2">{tender.description}</p>

      <div className="mt-auto space-y-2 border-t border-gray-100 pt-3">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          {tender.estimatedValue && (
            <div>
              <span className="text-gray-400">القيمة التقديرية:</span>
              <span className="mr-1 font-semibold text-gray-700">{formatCurrency(tender.estimatedValue)}</span>
            </div>
          )}
          <div>
            <span className="text-gray-400">النوع:</span>
            <span className="mr-1 text-gray-600">{tender.competitionType}</span>
          </div>
          {tender.initialGuarantee && (
            <div>
              <span className="text-gray-400">الضمان:</span>
              <span className="mr-1 text-gray-600">{formatCurrency(tender.initialGuarantee)}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1">
            <svg className="h-3.5 w-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            {daysRemaining > 0 ? (
              <span className={`font-semibold ${daysRemaining <= 3 ? 'text-red-600' : daysRemaining <= 7 ? 'text-yellow-600' : 'text-gray-600'}`}>
                باقي {daysRemaining} يوم
              </span>
            ) : (
              <span className="font-semibold text-gray-400">انتهت</span>
            )}
          </div>
          {tender.envelopeOpenDate && (
            <span className="text-gray-400">فتح المظاريف: {formatDate(tender.envelopeOpenDate)}</span>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <Link
          to="/tender/$tenderId"
          params={{ tenderId: tender.id }}
          className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-center text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          عرض التفاصيل
        </Link>
        {tender.status !== 'قيد الإعداد' && tender.status !== 'منتهية' && (
          <button
            onClick={() => onStartProposal(tender)}
            className="flex-1 rounded-lg bg-primary-600 px-3 py-2 text-center text-xs font-medium text-white transition-colors hover:bg-primary-700"
          >
            تقديم عرض ←
          </button>
        )}
        {tender.status === 'قيد الإعداد' && tender.linkedProposalId && (
          <Link
            to="/proposal/$proposalId"
            params={{ proposalId: tender.linkedProposalId }}
            className="flex-1 rounded-lg bg-primary-100 px-3 py-2 text-center text-xs font-medium text-primary-700 transition-colors hover:bg-primary-200"
          >
            متابعة العرض
          </Link>
        )}
      </div>
    </div>
  )
}

function ConfirmModal({
  tender,
  onConfirm,
  onCancel,
  isLoading,
}: {
  tender: Tender
  onConfirm: () => void
  onCancel: () => void
  isLoading: boolean
}) {
  const daysRemaining = getDaysRemaining(tender.submissionDeadline)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onCancel}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-4 text-lg font-bold text-gray-900">بدء إعداد عرض</h3>
        <div className="mb-4 rounded-lg bg-gray-50 p-4 space-y-2">
          <p className="text-sm font-semibold text-gray-900">{tender.title}</p>
          <p className="text-xs text-gray-500">{tender.entity}</p>
          <div className="flex items-center gap-3">
            <MatchBadge score={tender.matchScore} />
            <span className="text-xs text-gray-500">باقي {daysRemaining} يوم</span>
          </div>
        </div>
        <p className="mb-6 text-sm text-gray-600">هل تريد بدء إعداد عرض لهذه المناقصة؟ سيتم إنشاء مشروع عرض جديد في قسم طلبات العروض.</p>
        <div className="flex items-center gap-3">
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="flex-1 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-700 disabled:opacity-50"
          >
            {isLoading ? 'جارٍ الإنشاء...' : 'نعم، ابدأ الإعداد'}
          </button>
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  )
}

type SortOption = 'matchScore' | 'deadline' | 'publishDate' | 'estimatedValue'
type ViewMode = 'cards' | 'table'
type TabFilter = 'all' | 'bookmarked'

function TendersMarketplace() {
  const tenders = Route.useLoaderData()
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('matchScore')
  const [viewMode, setViewMode] = useState<ViewMode>('cards')
  const [tab, setTab] = useState<TabFilter>('all')
  const [showFilters, setShowFilters] = useState(false)

  const [platformFilter, setPlatformFilter] = useState<TenderPlatform[]>([])
  const [sectorFilter, setSectorFilter] = useState<TenderSector[]>([])
  const [typeFilter, setTypeFilter] = useState<TenderCompetitionType[]>([])
  const [statusFilter, setStatusFilter] = useState<string[]>([])
  const [minMatch, setMinMatch] = useState(0)
  const [quickMatch, setQuickMatch] = useState<'' | '90' | '70'>('')

  const [confirmTender, setConfirmTender] = useState<Tender | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [localTenders, setLocalTenders] = useState(tenders)

  const [page, setPage] = useState(1)
  const PAGE_SIZE = 12

  const handleBookmark = async (id: string) => {
    const result = await toggleBookmark({ data: { tenderId: id } })
    setLocalTenders((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isBookmarked: result.isBookmarked } : t)),
    )
  }

  const handleStartProposal = (tender: Tender) => {
    setConfirmTender(tender)
  }

  const handleConfirmProposal = async () => {
    if (!confirmTender) return
    setIsCreating(true)
    try {
      const result = await createProposalFromTender({ data: { tenderId: confirmTender.id } })
      setLocalTenders((prev) =>
        prev.map((t) =>
          t.id === confirmTender.id ? { ...t, status: 'قيد الإعداد' as const, linkedProposalId: result.proposal.id } : t,
        ),
      )
      setConfirmTender(null)
      navigate({ to: '/proposal/$proposalId', params: { proposalId: result.proposal.id } })
    } finally {
      setIsCreating(false)
    }
  }

  const clearFilters = () => {
    setPlatformFilter([])
    setSectorFilter([])
    setTypeFilter([])
    setStatusFilter([])
    setMinMatch(0)
    setQuickMatch('')
    setSearch('')
  }

  const activeMatchMin = quickMatch === '90' ? 90 : quickMatch === '70' ? 70 : minMatch

  const filtered = useMemo(() => {
    let items = [...localTenders]

    if (tab === 'bookmarked') items = items.filter((t) => t.isBookmarked)

    if (search) {
      const q = search.toLowerCase()
      items = items.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.entity.toLowerCase().includes(q) ||
          t.competitionNumber.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q),
      )
    }
    if (platformFilter.length > 0) items = items.filter((t) => platformFilter.includes(t.platform))
    if (sectorFilter.length > 0) items = items.filter((t) => sectorFilter.includes(t.sector))
    if (typeFilter.length > 0) items = items.filter((t) => typeFilter.includes(t.competitionType))
    if (statusFilter.length > 0) {
      items = items.filter((t) => {
        const days = getDaysRemaining(t.submissionDeadline)
        return statusFilter.some((s) => {
          if (s === 'مفتوحة') return t.status === 'مفتوحة'
          if (s === 'تنتهي قريباً') return days <= 7 && days > 0 && t.status !== 'منتهية'
          if (s === 'منتهية') return t.status === 'منتهية' || days <= 0
          return false
        })
      })
    }
    if (activeMatchMin > 0) items = items.filter((t) => t.matchScore >= activeMatchMin)

    items.sort((a, b) => {
      switch (sortBy) {
        case 'matchScore': return b.matchScore - a.matchScore
        case 'deadline': return new Date(a.submissionDeadline).getTime() - new Date(b.submissionDeadline).getTime()
        case 'publishDate': return new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime()
        case 'estimatedValue': return (b.estimatedValue || 0) - (a.estimatedValue || 0)
        default: return 0
      }
    })

    return items
  }, [localTenders, search, platformFilter, sectorFilter, typeFilter, statusFilter, activeMatchMin, sortBy, tab])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const stats = useMemo(() => {
    const all = localTenders
    const matching = all.filter((t) => t.matchScore >= 70)
    const highMatch = all.filter((t) => t.matchScore >= 90 && t.status !== 'منتهية' && t.status !== 'قيد الإعداد')
    const endingSoon = all.filter((t) => {
      const days = getDaysRemaining(t.submissionDeadline)
      return days > 0 && days <= 7 && t.status !== 'منتهية'
    })
    return { total: all.length, matching: matching.length, highMatch: highMatch.length, endingSoon: endingSoon.length }
  }, [localTenders])

  const toggleChip = <T extends string>(arr: T[], val: T, setter: (v: T[]) => void) => {
    setter(arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val])
  }

  const platforms: TenderPlatform[] = ['اعتماد', 'نوبكو', 'أرامكو', 'STC', 'أخرى']
  const sectors: TenderSector[] = ['تقنية معلومات', 'اتصالات', 'أمن سيبراني', 'تحول رقمي', 'بنية تحتية', 'أخرى']
  const competitionTypes: TenderCompetitionType[] = ['عامة', 'محدودة المدعوين', 'شراء مباشر']

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Stats Bar */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-xs text-gray-500">إجمالي المناقصات</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-xs text-gray-500">مطابقة لك (≥70%)</p>
            <p className="mt-1 text-2xl font-bold text-primary-700">{stats.matching}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs text-emerald-600">تحتاج انتباهك (≥90%)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.highMatch}</p>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-xs text-red-500">تنتهي خلال 7 أيام</p>
            <p className="mt-1 text-2xl font-bold text-red-700">{stats.endingSoon}</p>
          </div>
        </div>

        {/* Tab, Search, Sort, View */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
              <button
                onClick={() => { setTab('all'); setPage(1) }}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${tab === 'all' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                الكل ({localTenders.length})
              </button>
              <button
                onClick={() => { setTab('bookmarked'); setPage(1) }}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${tab === 'bookmarked' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
              >
                المحفوظات ({localTenders.filter((t) => t.isBookmarked).length})
              </button>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700"
              >
                <option value="matchScore">الأكثر مطابقة</option>
                <option value="deadline">الأقرب موعداً</option>
                <option value="publishDate">الأحدث نشراً</option>
                <option value="estimatedValue">الأعلى قيمة</option>
              </select>
              <div className="flex rounded-lg border border-gray-200 bg-white">
                <button
                  onClick={() => setViewMode('cards')}
                  className={`rounded-r-lg px-2.5 py-2 ${viewMode === 'cards' ? 'bg-gray-100 text-gray-900' : 'text-gray-400'}`}
                  title="عرض بطاقات"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                </button>
                <button
                  onClick={() => setViewMode('table')}
                  className={`rounded-l-lg px-2.5 py-2 ${viewMode === 'table' ? 'bg-gray-100 text-gray-900' : 'text-gray-400'}`}
                  title="عرض جدول"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <svg className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              <input
                type="text"
                placeholder="ابحث بالاسم، الجهة، رقم المنافسة..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                className="w-full rounded-lg border border-gray-200 bg-white py-2.5 pr-10 pl-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary-300 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${showFilters ? 'border-primary-300 bg-primary-50 text-primary-700' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'}`}
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
              فلاتر
            </button>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900">فلاتر متقدمة</h3>
                <button onClick={clearFilters} className="text-xs text-red-500 hover:text-red-700">مسح الفلاتر</button>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-gray-600">المنصة المصدر</label>
                <div className="flex flex-wrap gap-2">
                  {platforms.map((p) => (
                    <button key={p} onClick={() => { toggleChip(platformFilter, p, setPlatformFilter); setPage(1) }} className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${platformFilter.includes(p) ? 'border-primary-300 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{p}</button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-gray-600">نسبة المطابقة</label>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => { setQuickMatch(quickMatch === '90' ? '' : '90'); setPage(1) }} className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${quickMatch === '90' ? 'border-green-300 bg-green-50 text-green-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>مطابقة عالية ≥90%</button>
                  <button onClick={() => { setQuickMatch(quickMatch === '70' ? '' : '70'); setPage(1) }} className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${quickMatch === '70' ? 'border-yellow-300 bg-yellow-50 text-yellow-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>مطابقة متوسطة ≥70%</button>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-gray-600">القطاع</label>
                <div className="flex flex-wrap gap-2">
                  {sectors.map((s) => (
                    <button key={s} onClick={() => { toggleChip(sectorFilter, s, setSectorFilter); setPage(1) }} className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${sectorFilter.includes(s) ? 'border-primary-300 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{s}</button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-gray-600">نوع المنافسة</label>
                <div className="flex flex-wrap gap-2">
                  {competitionTypes.map((t) => (
                    <button key={t} onClick={() => { toggleChip(typeFilter, t, setTypeFilter); setPage(1) }} className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${typeFilter.includes(t) ? 'border-primary-300 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{t}</button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-gray-600">الحالة</label>
                <div className="flex flex-wrap gap-2">
                  {['مفتوحة', 'تنتهي قريباً', 'منتهية'].map((s) => (
                    <button key={s} onClick={() => { toggleChip(statusFilter, s, setStatusFilter); setPage(1) }} className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${statusFilter.includes(s) ? 'border-primary-300 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{s}</button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <p className="text-xs text-gray-500">{filtered.length} مناقصة</p>

        {/* Cards View */}
        {viewMode === 'cards' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {paginated.map((tender) => (
              <TenderCard
                key={tender.id}
                tender={tender}
                onBookmark={handleBookmark}
                onStartProposal={handleStartProposal}
              />
            ))}
          </div>
        )}

        {/* Table View */}
        {viewMode === 'table' && (
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">المطابقة</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">المنافسة</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">الجهة</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">المنصة</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">القيمة</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">الموعد</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">الحالة</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginated.map((tender) => {
                  const days = getDaysRemaining(tender.submissionDeadline)
                  return (
                    <tr key={tender.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3"><MatchBadge score={tender.matchScore} /></td>
                      <td className="px-4 py-3">
                        <Link to="/tender/$tenderId" params={{ tenderId: tender.id }} className="font-medium text-gray-900 hover:text-primary-700 line-clamp-1">{tender.title}</Link>
                        <p className="text-[11px] text-gray-400">{tender.competitionNumber}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">{tender.entity}</td>
                      <td className="px-4 py-3"><PlatformChip platform={tender.platform} /></td>
                      <td className="px-4 py-3 text-xs text-gray-600">{tender.estimatedValue ? formatCurrency(tender.estimatedValue) : '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold ${days <= 3 ? 'text-red-600' : days <= 7 ? 'text-yellow-600' : 'text-gray-600'}`}>
                          {days > 0 ? `باقي ${days} يوم` : 'انتهت'}
                        </span>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={tender.status} daysRemaining={days} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {tender.status !== 'قيد الإعداد' && tender.status !== 'منتهية' && (
                            <button onClick={() => handleStartProposal(tender)} className="rounded-md bg-primary-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-primary-700">عرض ←</button>
                          )}
                          <button onClick={() => handleBookmark(tender.id)} className={`rounded-md p-1 ${tender.isBookmarked ? 'text-yellow-500' : 'text-gray-300 hover:text-yellow-400'}`}>
                            <svg className="h-4 w-4" fill={tender.isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 py-16 text-gray-400">
            <svg className="mb-3 h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <p className="text-sm">لا توجد مناقصات مطابقة للبحث</p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              السابق
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${p === page ? 'bg-primary-600 text-white' : 'border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              التالي
            </button>
          </div>
        )}
      </div>

      {confirmTender && (
        <ConfirmModal
          tender={confirmTender}
          onConfirm={handleConfirmProposal}
          onCancel={() => setConfirmTender(null)}
          isLoading={isCreating}
        />
      )}
    </AppLayout>
  )
}
