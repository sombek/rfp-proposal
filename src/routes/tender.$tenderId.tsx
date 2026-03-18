import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState, useMemo, useRef, useEffect } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { fetchTenderById, toggleBookmark, createProposalFromTender } from '~/server/tenders'
import type { Tender, RequirementMatch } from '~/lib/types'

export const Route = createFileRoute('/tender/$tenderId')({
  loader: ({ params }) => fetchTenderById({ data: { id: params.tenderId } }),
  component: TenderDetailPage,
})

function getDaysRemaining(deadline: string): number {
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
}

function exportBOQToExcel(boqItems: Tender['boqItems'], tenderTitle: string) {
  const headers = ['البند', 'الكمية', 'الوحدة', 'حالة التغطية', 'منتج/خدمة مطابقة أو مورد']
  const rows = boqItems.map((item) => [
    item.description,
    item.quantity,
    item.unit,
    item.coverageStatus,
    item.matchedCapability ?? item.suggestedSupplier ?? '',
  ])
  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','),
      )
      .join('\r\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `جدول-الكميات-${tenderTitle.replace(/\s+/g, '-')}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-SA', { style: 'decimal' }).format(amount) + ' ريال'
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })
}

function MatchBadge({ score, size = 'sm' }: { score: number; size?: 'sm' | 'lg' }) {
  let bg: string, glow: string, label: string
  if (score >= 90) {
    bg = 'bg-green-100 text-green-800 border-green-300'
    glow = 'shadow-[0_0_16px_rgba(34,197,94,0.3)]'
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
    label = 'مطابقة منخفضة'
  }
  const sizeClass = size === 'lg' ? 'px-4 py-2 text-sm' : 'px-2.5 py-1 text-xs'
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border font-bold ${bg} ${glow} ${sizeClass}`}>
      {score}%
      <span className="font-medium">— {label}</span>
    </span>
  )
}

function DonutChart({ value }: { value: number }) {
  const radius = 45
  const circumference = 2 * Math.PI * radius
  const filled = (value / 100) * circumference
  const color = value >= 90 ? '#22c55e' : value >= 70 ? '#eab308' : value >= 50 ? '#9ca3af' : '#d1d5db'

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#f3f4f6" strokeWidth="10" />
        <circle
          cx="60" cy="60" r={radius} fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={circumference} strokeDashoffset={circumference - filled}
          strokeLinecap="round" transform="rotate(-90 60 60)"
        />
      </svg>
      <span className="absolute text-2xl font-bold text-gray-900">{value}%</span>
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

function TenderDetailPage() {
  const tender = Route.useLoaderData()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'overview' | 'match' | 'boq' | 'docs'>('overview')
  const [localTender, setLocalTender] = useState(tender)
  const [showConfirm, setShowConfirm] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const tabContentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    tabContentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [activeTab])

  const daysRemaining = getDaysRemaining(localTender.submissionDeadline)
  const match = localTender.matchAnalysis

  const requirementMatches = useMemo((): RequirementMatch[] => {
    if (match.requirementMatches && match.requirementMatches.length > 0) {
      return match.requirementMatches
    }
    const items: RequirementMatch[] = []
    (localTender.boqItems ?? []).forEach((item) => {
      const status = item.coverageStatus === 'مغطى' ? 'مطابق' : item.coverageStatus === 'فجوة' ? 'فجوة' : 'مورد مقترح'
      items.push({
        requirement: item.description,
        source: 'boq',
        matchedCapability: item.matchedCapability ?? item.suggestedSupplier,
        matchStatus: status,
      })
    })
    localTender.qualificationRequirements.forEach((req) => {
      items.push({ requirement: req, source: 'qualification', matchStatus: 'مطابق' })
    })
    return items
  }, [match.requirementMatches, localTender.boqItems, localTender.qualificationRequirements])

  const handleBookmark = async () => {
    const result = await toggleBookmark({ data: { tenderId: localTender.id } })
    setLocalTender((prev) => ({ ...prev, isBookmarked: result.isBookmarked }))
  }

  const handleConfirmProposal = async () => {
    setIsCreating(true)
    try {
      const result = await createProposalFromTender({ data: { tenderId: localTender.id } })
      setLocalTender((prev) => ({ ...prev, status: 'قيد الإعداد' as const, linkedProposalId: result.proposal.id }))
      setShowConfirm(false)
      navigate({ to: '/proposal/$proposalId', params: { proposalId: result.proposal.id } })
    } finally {
      setIsCreating(false)
    }
  }

  const tabs = [
    { id: 'overview' as const, label: 'نظرة عامة' },
    { id: 'match' as const, label: 'تحليل المطابقة' },
    { id: 'boq' as const, label: 'جدول الكميات', count: (localTender.boqItems ?? []).length },
    { id: 'docs' as const, label: 'المستندات', count: localTender.documents.length },
  ]

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/tenders" className="hover:text-primary-600 transition-colors">سوق المناقصات</Link>
          <span>‹</span>
          <span className="text-gray-900 font-medium line-clamp-1">{localTender.title}</span>
        </nav>

        {/* Header */}
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                  localTender.platform === 'اعتماد' ? 'bg-blue-100 text-blue-700' :
                  localTender.platform === 'نوبكو' ? 'bg-purple-100 text-purple-700' :
                  localTender.platform === 'أرامكو' ? 'bg-emerald-100 text-emerald-700' :
                  localTender.platform === 'STC' ? 'bg-indigo-100 text-indigo-700' :
                  'bg-gray-100 text-gray-600'
                }`}>{localTender.platform}</span>
                <span className="text-xs text-gray-400">{localTender.competitionNumber}</span>
              </div>
              <h1 className="text-xl font-bold text-gray-900 leading-snug">{localTender.title}</h1>
              <p className="flex items-center gap-1.5 text-sm text-gray-500">
                <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                {localTender.entity}
              </p>
            </div>
            <div className="flex flex-col items-end gap-3">
              <MatchBadge score={localTender.matchScore} size="lg" />
              <div className="flex items-center gap-2">
                {localTender.status !== 'قيد الإعداد' && localTender.status !== 'منتهية' && (
                  <button
                    onClick={() => setShowConfirm(true)}
                    className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-700"
                  >
                    تقديم عرض ←
                  </button>
                )}
                {localTender.status === 'قيد الإعداد' && localTender.linkedProposalId && (
                  <Link
                    to="/proposal/$proposalId"
                    params={{ proposalId: localTender.linkedProposalId }}
                    className="rounded-lg bg-primary-100 px-5 py-2.5 text-sm font-medium text-primary-700 transition-colors hover:bg-primary-200"
                  >
                    متابعة العرض
                  </Link>
                )}
                <button
                  onClick={handleBookmark}
                  className={`rounded-lg border p-2.5 transition-colors ${localTender.isBookmarked ? 'border-yellow-300 bg-yellow-50 text-yellow-500' : 'border-gray-200 text-gray-400 hover:text-yellow-400'}`}
                >
                  <svg className="h-5 w-5" fill={localTender.isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: 'رقم المنافسة', value: localTender.competitionNumber },
            { label: 'نوع المنافسة', value: localTender.competitionType },
            { label: 'الموعد النهائي', value: formatDate(localTender.submissionDeadline), highlight: daysRemaining <= 7, extra: daysRemaining > 0 ? `باقي ${daysRemaining} يوم` : 'انتهت' },
            ...(localTender.envelopeOpenDate ? [{ label: 'فتح المظاريف', value: formatDate(localTender.envelopeOpenDate) }] : []),
            ...(localTender.estimatedValue ? [{ label: 'القيمة التقديرية', value: formatCurrency(localTender.estimatedValue) }] : []),
            ...(localTender.initialGuarantee ? [{ label: 'الضمان الابتدائي', value: formatCurrency(localTender.initialGuarantee) }] : []),
            ...(localTender.executionDuration ? [{ label: 'مدة التنفيذ', value: localTender.executionDuration }] : []),
            ...(localTender.conditionsBookletPrice ? [{ label: 'قيمة الكراسة', value: formatCurrency(localTender.conditionsBookletPrice) }] : []),
            ...(localTender.conditionsBookletDeadline ? [{ label: 'آخر موعد للكراسة', value: formatDate(localTender.conditionsBookletDeadline) }] : []),
          ].map((item, i) => (
            <div key={i} className="rounded-lg border border-gray-200 bg-white p-3">
              <p className="text-[11px] text-gray-400">{item.label}</p>
              <p className={`mt-0.5 text-sm font-semibold ${(item as any).highlight ? 'text-red-600' : 'text-gray-900'}`}>{item.value}</p>
              {(item as any).extra && (
                <p className={`text-[11px] font-semibold ${daysRemaining <= 3 ? 'text-red-500' : daysRemaining <= 7 ? 'text-yellow-500' : 'text-gray-400'}`}>
                  {(item as any).extra}
                </p>
              )}
            </div>
          ))}
          {localTender.directLink && (
            <div className="rounded-lg border border-gray-200 bg-white p-3">
              <p className="text-[11px] text-gray-400">رابط المنصة</p>
              <a href={localTender.directLink} target="_blank" rel="noopener noreferrer" className="mt-0.5 text-sm font-medium text-primary-600 hover:text-primary-700 underline">
                فتح في المنصة ↗
              </a>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <div className="flex gap-6">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`relative pb-3 text-sm font-medium transition-colors ${
                  activeTab === t.id ? 'text-primary-700' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {t.label}
                {t.count !== undefined && t.count > 0 && (
                  <span className="mr-1 text-[11px] text-gray-400">({t.count})</span>
                )}
                {activeTab === t.id && (
                  <span className="absolute bottom-0 right-0 left-0 h-0.5 rounded-full bg-primary-600" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div ref={tabContentRef} className="pt-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <h3 className="mb-3 text-sm font-bold text-gray-900">ملخص نطاق العمل</h3>
              <p className="text-sm leading-relaxed text-gray-600">{localTender.scopeOfWork}</p>
            </div>
            {localTender.qualificationRequirements.length > 0 && (
              <div className="rounded-xl border border-gray-200 bg-white p-6">
                <h3 className="mb-3 text-sm font-bold text-gray-900">شروط التأهيل</h3>
                <ul className="space-y-2">
                  {localTender.qualificationRequirements.map((req, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                      <svg className="mt-0.5 h-4 w-4 shrink-0 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      {req}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {activeTab === 'match' && (
          <div className="space-y-6">
            {/* Overall Score */}
            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="flex items-center gap-8">
                <DonutChart value={match.overall} />
                <div className="flex-1 space-y-3">
                  <h3 className="text-sm font-bold text-gray-900">نسبة المطابقة الإجمالية</h3>
                  {[
                    { label: 'المنتجات والخدمات', value: match.products },
                    { label: 'الخبرات السابقة', value: match.experience },
                    { label: 'الكفاءات والفريق', value: match.team },
                    { label: 'تغطية الموردين', value: match.suppliers },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-600">{item.label}</span>
                        <span className="font-semibold text-gray-900">{item.value}%</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className={`h-full rounded-full transition-all ${item.value >= 90 ? 'bg-green-500' : item.value >= 70 ? 'bg-yellow-500' : item.value >= 50 ? 'bg-gray-400' : 'bg-gray-300'}`}
                          style={{ width: `${item.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* تقرير مطابقة المتطلبات لمنتجاتنا وخدماتنا */}
            <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
              <h3 className="border-b border-gray-100 px-5 py-4 text-sm font-bold text-gray-900">
                تقرير مطابقة طلب العرض لمنتجاتي وخدماتي
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">المصدر</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">متطلب طلب العرض</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">منتج/خدمة مطابقة لدينا</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">الحالة</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">النسبة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {requirementMatches.map((rm, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            rm.source === 'boq' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            {rm.source === 'boq' ? 'جدول الكميات' : 'شروط التأهيل'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-900">{rm.requirement}</td>
                        <td className="px-4 py-3 text-gray-600">{rm.matchedCapability ?? '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            rm.matchStatus === 'مطابق' ? 'bg-green-100 text-green-700' :
                            rm.matchStatus === 'فجوة' ? 'bg-red-100 text-red-700' :
                            'bg-yellow-100 text-yellow-700'
                          }`}>
                            {rm.matchStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {rm.matchScore != null ? `${rm.matchScore}%` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Strengths & Gaps */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-green-200 bg-green-50 p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-green-800">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  نقاط القوة
                </h3>
                <ul className="space-y-2">
                  {match.strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-green-700">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-green-500" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-red-800">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
                  الفجوات
                </h3>
                {match.gaps.length > 0 ? (
                  <ul className="space-y-2">
                    {match.gaps.map((g, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-red-700">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                        {g}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-green-600">لا توجد فجوات!</p>
                )}
              </div>
            </div>

            {/* AI Recommendation */}
            <div className="rounded-xl border border-primary-200 bg-primary-50 p-5">
              <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-primary-800">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                {/* TODO: Replace with AI matching engine */}
                توصية الإيجنت
              </h3>
              <p className="text-sm leading-relaxed text-primary-700">{match.recommendation}</p>
            </div>
          </div>
        )}

        {activeTab === 'boq' && (
          <div className="rounded-xl border border-gray-200 bg-white">
            {(localTender.boqItems ?? []).length > 0 ? (
              <>
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                  <h3 className="text-sm font-bold text-gray-900">جدول الكميات</h3>
                  <button
                    onClick={() => exportBOQToExcel(localTender.boqItems ?? [], localTender.title)}
                    className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm font-medium text-green-700 transition-colors hover:bg-green-100"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    تحميل Excel
                  </button>
                </div>
                <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">البند</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">الكمية</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">الوحدة</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">حالة التغطية</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">منتج/خدمة مطابقة أو مورد</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {(localTender.boqItems ?? []).map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-900">{item.description}</td>
                      <td className="px-4 py-3 text-gray-600">{item.quantity}</td>
                      <td className="px-4 py-3 text-gray-600">{item.unit}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          item.coverageStatus === 'مغطى' ? 'bg-green-100 text-green-700' :
                          item.coverageStatus === 'فجوة' ? 'bg-red-100 text-red-700' :
                          'bg-yellow-100 text-yellow-700'
                        }`}>
                          {item.coverageStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{item.matchedCapability ?? item.suggestedSupplier ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </>
            ) : (
              <div className="flex flex-col items-center py-12 text-gray-400">
                <svg className="mb-2 h-10 w-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                <p className="text-sm">لا يوجد جدول كميات متاح لهذه المناقصة</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'docs' && (
          <div className="rounded-xl border border-gray-200 bg-white">
            {localTender.documents.length > 0 ? (
              <ul className="divide-y divide-gray-100">
                {localTender.documents.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-lg text-xs font-bold ${
                        doc.type === 'PDF' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
                      }`}>
                        {doc.type}
                      </div>
                      <span className="text-sm font-medium text-gray-900">{doc.name}</span>
                    </div>
                    <button className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                      تحميل
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center py-12 text-gray-400">
                <svg className="mb-2 h-10 w-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                <p className="text-sm">لا توجد مستندات متاحة</p>
              </div>
            )}
          </div>
        )}
        </div>

        {/* Sticky Bottom Bar */}
        {localTender.status !== 'قيد الإعداد' && localTender.status !== 'منتهية' && (
          <div className="sticky bottom-0 -mx-8 -mb-8 border-t border-gray-200 bg-white/95 px-8 py-4 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500">
                {daysRemaining > 0 ? (
                  <span>باقي <span className={`font-bold ${daysRemaining <= 3 ? 'text-red-600' : daysRemaining <= 7 ? 'text-yellow-600' : 'text-gray-900'}`}>{daysRemaining} يوم</span> على الموعد النهائي</span>
                ) : (
                  <span className="text-red-500 font-bold">انتهى الموعد النهائي</span>
                )}
              </div>
              <button
                onClick={() => setShowConfirm(true)}
                className="rounded-lg bg-primary-600 px-8 py-3 text-sm font-bold text-white shadow-lg transition-all hover:bg-primary-700 hover:shadow-xl"
              >
                تقديم عرض على هذه المناقصة ←
              </button>
            </div>
          </div>
        )}
      </div>

      {showConfirm && (
        <ConfirmModal
          tender={localTender}
          onConfirm={handleConfirmProposal}
          onCancel={() => setShowConfirm(false)}
          isLoading={isCreating}
        />
      )}
    </AppLayout>
  )
}
