import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useMemo, useCallback } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { procurementRFxList, procurementVendors } from '~/lib/procurement-data'
import type { RFxType } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/evaluation/$id')({
  component: EvaluationDetailPage,
})

type EvalStatus = 'not_started' | 'technical' | 'financial' | 'completed'
type TabKey = 'bids' | 'technical' | 'financial' | 'results' | 'ai'

interface MockBid {
  vendorId: string
  vendorName: string
  totalPrice: number
  technicalScore: number
  submissionDate: string
  documents: { technical: boolean; financial: boolean; qualification: boolean; guarantee: boolean }
}

const mockBids: MockBid[] = [
  { vendorId: 'v-1', vendorName: 'شركة الرياض للتقنية', totalPrice: 720000, technicalScore: 0, submissionDate: '2024-03-15', documents: { technical: true, financial: true, qualification: true, guarantee: true } },
  { vendorId: 'v-2', vendorName: 'مؤسسة الخليج للحلول', totalPrice: 680000, technicalScore: 0, submissionDate: '2024-03-14', documents: { technical: true, financial: true, qualification: true, guarantee: false } },
  { vendorId: 'v-3', vendorName: 'شركة نجد للاستشارات', totalPrice: 850000, technicalScore: 0, submissionDate: '2024-03-16', documents: { technical: true, financial: true, qualification: false, guarantee: true } },
  { vendorId: 'v-4', vendorName: 'مجموعة الشرق للتجارة', totalPrice: 790000, technicalScore: 0, submissionDate: '2024-03-13', documents: { technical: true, financial: true, qualification: true, guarantee: true } },
]

const criteria = [
  { id: 'price', label: 'السعر', weight: 30 },
  { id: 'solution', label: 'الحل التقني', weight: 25 },
  { id: 'experience', label: 'الخبرة السابقة', weight: 20 },
  { id: 'team', label: 'الفريق', weight: 15 },
  { id: 'local', label: 'المحتوى المحلي', weight: 10 },
]

const mockAI: Record<string, { strengths: string[]; weaknesses: string[] }> = {
  'v-1': {
    strengths: ['خبرة واسعة في مشاريع مماثلة بالقطاع الحكومي', 'فريق فني معتمد من الشركات العالمية', 'التزام بنسبة محتوى محلي عالية'],
    weaknesses: ['السعر أعلى من المتوسط بنسبة 5%', 'الجدول الزمني المقترح طويل نسبياً'],
  },
  'v-2': {
    strengths: ['أقل سعر مقدم في المنافسة', 'سرعة التنفيذ والالتزام بالمواعيد', 'دعم فني على مدار الساعة'],
    weaknesses: ['خطاب ضمان مفقود', 'عدد المشاريع المرجعية محدود'],
  },
  'v-3': {
    strengths: ['جودة عالية في الحلول التقنية المقترحة', 'شهادات اعتماد دولية متعددة', 'خطة تدريب شاملة'],
    weaknesses: ['أعلى سعر في العروض المقدمة', 'وثائق التأهيل غير مكتملة', 'فريق العمل صغير نسبياً'],
  },
  'v-4': {
    strengths: ['توازن جيد بين السعر والجودة', 'جميع الوثائق مكتملة', 'خبرة في مشاريع مشابهة في المنطقة'],
    weaknesses: ['المحتوى المحلي أقل من المطلوب', 'الدعم الفني محدود بساعات العمل'],
  },
}

const evalStatusConfig: Record<EvalStatus, { label: string; classes: string }> = {
  not_started: { label: 'لم يبدأ', classes: 'bg-gray-100 text-gray-600' },
  technical: { label: 'قيد التقييم الفني', classes: 'bg-blue-100 text-blue-700' },
  financial: { label: 'قيد التقييم المالي', classes: 'bg-orange-100 text-orange-700' },
  completed: { label: 'مكتمل', classes: 'bg-green-100 text-green-700' },
}

const tabs: { key: TabKey; label: string; icon: string }[] = [
  { key: 'bids', label: 'العروض المستلمة', icon: '📨' },
  { key: 'technical', label: 'التقييم الفني', icon: '⚙️' },
  { key: 'financial', label: 'التقييم المالي', icon: '💰' },
  { key: 'results', label: 'النتائج والترسية', icon: '🏆' },
  { key: 'ai', label: 'تحليل ذكي', icon: '🤖' },
]

function formatCurrency(v: number) {
  return v.toLocaleString('ar-SA') + ' ر.س'
}

function TypeBadge({ type }: { type: RFxType }) {
  const config: Record<RFxType, string> = {
    RFP: 'bg-blue-100 text-blue-700 border-blue-200',
    RFQ: 'bg-green-100 text-green-700 border-green-200',
    RFI: 'bg-gray-100 text-gray-600 border-gray-200',
    'مزاد عكسي': 'bg-purple-100 text-purple-700 border-purple-200',
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${config[type]}`}>
      {type}
    </span>
  )
}

function DocIcon({ ok }: { ok: boolean }) {
  return ok
    ? <span className="text-green-600">✅</span>
    : <span className="text-red-500">❌</span>
}

// ─── Bids Tab ───

function BidsTab() {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-gray-900">العروض المستلمة</h3>
      <div className="overflow-hidden rounded-xl border border-gray-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 text-right font-medium text-gray-500">المورد</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">تاريخ التقديم</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">العرض الفني</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">العرض المالي</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">وثائق التأهيل</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">خطاب الضمان</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">الحالة</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">ملاحظات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {mockBids.map((bid) => {
              const allDocs = bid.documents.technical && bid.documents.financial && bid.documents.qualification && bid.documents.guarantee
              return (
                <tr key={bid.vendorId} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{bid.vendorName}</td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {new Date(bid.submissionDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </td>
                  <td className="px-4 py-3 text-center"><DocIcon ok={bid.documents.technical} /></td>
                  <td className="px-4 py-3 text-center"><DocIcon ok={bid.documents.financial} /></td>
                  <td className="px-4 py-3 text-center"><DocIcon ok={bid.documents.qualification} /></td>
                  <td className="px-4 py-3 text-center"><DocIcon ok={bid.documents.guarantee} /></td>
                  <td className="px-4 py-3 text-center">
                    {allDocs ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-green-50 border border-green-200 px-2 py-0.5 text-[11px] font-bold text-green-700">مكتمل</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-yellow-50 border border-yellow-200 px-2 py-0.5 text-[11px] font-bold text-yellow-700">ناقص</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {!allDocs && 'يوجد نقص في الوثائق المطلوبة'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── Technical Evaluation Tab ───

function TechnicalTab({ scores, setScores }: {
  scores: Record<string, Record<string, number>>
  setScores: React.Dispatch<React.SetStateAction<Record<string, Record<string, number>>>>
}) {
  const [showAI, setShowAI] = useState<string | null>(null)

  const updateScore = (vendorId: string, criterionId: string, value: number) => {
    setScores((prev) => ({
      ...prev,
      [vendorId]: { ...prev[vendorId], [criterionId]: Math.min(100, Math.max(0, value)) },
    }))
  }

  const getWeightedScore = (vendorId: string, criterionId: string) => {
    const raw = scores[vendorId]?.[criterionId] || 0
    const weight = criteria.find((c) => c.id === criterionId)!.weight
    return (raw * weight) / 100
  }

  const getTotalWeighted = (vendorId: string) =>
    criteria.reduce((sum, c) => sum + getWeightedScore(vendorId, c.id), 0)

  const getMaxScoreForCriterion = (criterionId: string) =>
    Math.max(...mockBids.map((b) => scores[b.vendorId]?.[criterionId] || 0))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900">التقييم الفني</h3>
        <button
          type="button"
          onClick={() => alert('تم حفظ التقييم الفني بنجاح')}
          className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
        >
          حفظ التقييم الفني
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-right font-medium text-gray-500 min-w-[180px]">المعيار</th>
                <th className="px-4 py-3 text-center font-medium text-gray-500 w-16">الوزن</th>
                {mockBids.map((b) => (
                  <th key={b.vendorId} className="px-4 py-3 text-center font-medium text-gray-700 min-w-[130px]">
                    {b.vendorName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {criteria.map((c) => {
                const maxScore = getMaxScoreForCriterion(c.id)
                return (
                  <tr key={c.id} className="hover:bg-gray-50/50">
                    <td className="px-4 py-3 font-medium text-gray-900">{c.label}</td>
                    <td className="px-4 py-3 text-center text-gray-500">{c.weight}%</td>
                    {mockBids.map((b) => {
                      const raw = scores[b.vendorId]?.[c.id] || 0
                      const isMax = raw > 0 && raw === maxScore
                      const isLow = raw > 0 && raw < 60
                      return (
                        <td key={b.vendorId} className="px-4 py-2 text-center">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={raw}
                            onChange={(e) => updateScore(b.vendorId, c.id, Number(e.target.value))}
                            className={`w-20 rounded-lg border px-2 py-1.5 text-center text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                              isMax ? 'border-green-300 bg-green-50 text-green-700' :
                              isLow ? 'border-red-300 bg-red-50 text-red-700' :
                              'border-gray-200 bg-white text-gray-900'
                            }`}
                          />
                        </td>
                      )
                    })}
                  </tr>
                )
              })}

              <tr className="border-t-2 border-gray-200 bg-gray-50/80">
                <td className="px-4 py-3 font-bold text-gray-700">الدرجة الموزونة</td>
                <td className="px-4 py-3 text-center font-bold text-gray-500">100%</td>
                {mockBids.map((b) => (
                  <td key={b.vendorId} className="px-4 py-3 text-center font-bold text-gray-900">
                    {getTotalWeighted(b.vendorId).toFixed(1)}
                  </td>
                ))}
              </tr>

              <tr className="bg-emerald-50/50">
                <td className="px-4 py-3 font-bold text-emerald-800">المجموع النهائي</td>
                <td className="px-4 py-3" />
                {mockBids.map((b) => {
                  const total = getTotalWeighted(b.vendorId)
                  const maxTotal = Math.max(...mockBids.map((bb) => getTotalWeighted(bb.vendorId)))
                  return (
                    <td key={b.vendorId} className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-bold ${
                        total === maxTotal && total > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {total.toFixed(1)}
                      </span>
                    </td>
                  )
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Analysis */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-gray-700">تحليل ذكي للعروض</h4>
        <div className="grid gap-3 md:grid-cols-2">
          {mockBids.map((b) => {
            const ai = mockAI[b.vendorId]
            const isOpen = showAI === b.vendorId
            return (
              <div key={b.vendorId} className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowAI(isOpen ? null : b.vendorId)}
                  className="flex w-full items-center justify-between px-4 py-3 text-right hover:bg-gray-50 transition-colors"
                >
                  <span className="text-sm font-bold text-gray-900">ملخص عرض {b.vendorName}</span>
                  <span className="text-gray-400">{isOpen ? '▲' : '▼'}</span>
                </button>
                {isOpen && ai && (
                  <div className="border-t border-gray-100 px-4 py-3 space-y-3">
                    <div>
                      <p className="text-xs font-bold text-green-700 mb-1">نقاط القوة:</p>
                      <ul className="space-y-1">
                        {ai.strengths.map((s, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-xs text-gray-600">
                            <span className="mt-0.5 text-green-500">●</span>{s}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-red-600 mb-1">نقاط الضعف:</p>
                      <ul className="space-y-1">
                        {ai.weaknesses.map((w, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-xs text-gray-600">
                            <span className="mt-0.5 text-red-400">●</span>{w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ─── Financial Evaluation Tab ───

function FinancialTab({ scores, estimatedValue }: {
  scores: Record<string, Record<string, number>>
  estimatedValue: number
}) {
  const getTechnicalTotal = (vendorId: string) =>
    criteria.reduce((sum, c) => {
      const raw = scores[vendorId]?.[c.id] || 0
      return sum + (raw * c.weight) / 100
    }, 0)

  const sorted = [...mockBids].sort((a, b) => a.totalPrice - b.totalPrice)
  const avgPrice = mockBids.reduce((s, b) => s + b.totalPrice, 0) / mockBids.length

  const bestValue = useMemo(() => {
    return [...mockBids]
      .map((b) => {
        const techScore = getTechnicalTotal(b.vendorId)
        const lowestPrice = Math.min(...mockBids.map((bb) => bb.totalPrice))
        const financialScore = lowestPrice > 0 ? (lowestPrice / b.totalPrice) * 100 : 0
        const combinedScore = techScore * 0.7 + financialScore * 0.3
        return { ...b, techScore, financialScore, combinedScore }
      })
      .sort((a, b) => b.combinedScore - a.combinedScore)
  }, [scores])

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold text-gray-900">التقييم المالي</h3>

      {/* Price Comparison */}
      <div className="overflow-hidden rounded-xl border border-gray-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 text-right font-medium text-gray-500">المورد</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">السعر الإجمالي</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">الانحراف عن التقدير</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">السعر لكل نقطة فنية</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">تنبيهات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sorted.map((bid, idx) => {
              const deviation = ((bid.totalPrice - estimatedValue) / estimatedValue * 100)
              const techTotal = getTechnicalTotal(bid.vendorId)
              const pricePerPoint = techTotal > 0 ? bid.totalPrice / techTotal : 0
              const isAbnormallyLow = bid.totalPrice < avgPrice * 0.7
              return (
                <tr key={bid.vendorId} className={`hover:bg-gray-50 transition-colors ${idx === 0 ? 'bg-green-50/30' : ''}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {idx === 0 && <span className="text-xs">🏷️</span>}
                      <span className="font-medium text-gray-900">{bid.vendorName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-900 whitespace-nowrap">
                    {formatCurrency(bid.totalPrice)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`font-medium ${deviation < 0 ? 'text-green-600' : deviation > 20 ? 'text-red-600' : 'text-gray-700'}`}>
                      {deviation > 0 ? '+' : ''}{deviation.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                    {techTotal > 0 ? formatCurrency(Math.round(pricePerPoint)) : '—'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {isAbnormallyLow && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2 py-0.5 text-[11px] font-bold text-red-600">
                        ⚠️ سعر منخفض بشكل غير طبيعي
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Best Value */}
      <div>
        <h4 className="mb-3 text-sm font-bold text-gray-700">أفضل قيمة (فني + مالي)</h4>
        <div className="overflow-hidden rounded-xl border border-gray-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 text-right font-medium text-gray-500">المورد</th>
                <th className="px-4 py-3 text-center font-medium text-gray-500">الدرجة الفنية (70%)</th>
                <th className="px-4 py-3 text-center font-medium text-gray-500">الدرجة المالية (30%)</th>
                <th className="px-4 py-3 text-center font-medium text-gray-500">الدرجة المجمعة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {bestValue.map((bv, idx) => (
                <tr key={bv.vendorId} className={`hover:bg-gray-50 transition-colors ${idx === 0 ? 'bg-emerald-50/40' : ''}`}>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {idx === 0 && <span className="ml-1">⭐</span>}
                    {bv.vendorName}
                  </td>
                  <td className="px-4 py-3 text-center font-medium text-gray-700">{bv.techScore.toFixed(1)}</td>
                  <td className="px-4 py-3 text-center font-medium text-gray-700">{bv.financialScore.toFixed(1)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-bold ${
                      idx === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {bv.combinedScore.toFixed(1)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ─── Results Tab ───

function ResultsTab({ scores }: { scores: Record<string, Record<string, number>> }) {
  const [showReport, setShowReport] = useState(false)

  const getTechnicalTotal = (vendorId: string) =>
    criteria.reduce((sum, c) => {
      const raw = scores[vendorId]?.[c.id] || 0
      return sum + (raw * c.weight) / 100
    }, 0)

  const rankings = useMemo(() => {
    const lowestPrice = Math.min(...mockBids.map((b) => b.totalPrice))
    return [...mockBids]
      .map((b) => {
        const techScore = getTechnicalTotal(b.vendorId)
        const financialScore = lowestPrice > 0 ? (lowestPrice / b.totalPrice) * 100 : 0
        const totalScore = techScore * 0.7 + financialScore * 0.3
        return { ...b, techScore, financialScore, totalScore }
      })
      .sort((a, b) => b.totalScore - a.totalScore)
  }, [scores])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900">النتائج والترسية</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => alert('جاري تصدير ملف PDF...')}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
          >
            تصدير PDF
          </button>
          <button
            type="button"
            onClick={() => alert('تم إرسال الطلب للاعتماد')}
            className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 transition-colors"
          >
            إرسال للاعتماد
          </button>
        </div>
      </div>

      {/* Rankings Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 text-center font-medium text-gray-500 w-16">الترتيب</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">المورد</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">الدرجة الفنية</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">الدرجة المالية</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">المجموع</th>
              <th className="px-4 py-3 text-center font-medium text-gray-500">التوصية</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rankings.map((r, idx) => (
              <tr key={r.vendorId} className={`hover:bg-gray-50 transition-colors ${idx === 0 ? 'bg-emerald-50/40' : ''}`}>
                <td className="px-4 py-3 text-center">
                  <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                    idx === 0 ? 'bg-emerald-600 text-white' :
                    idx === 1 ? 'bg-gray-200 text-gray-700' :
                    'bg-gray-100 text-gray-500'
                  }`}>
                    {idx + 1}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">{r.vendorName}</td>
                <td className="px-4 py-3 text-center font-medium text-gray-700">{r.techScore.toFixed(1)}</td>
                <td className="px-4 py-3 text-center font-medium text-gray-700">{r.financialScore.toFixed(1)}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-bold ${
                    idx === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {r.totalScore.toFixed(1)}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  {idx === 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-700">
                      🏆 يُوصى بالترسية
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Generate Report */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setShowReport(!showReport)}
          className="rounded-lg bg-gray-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-gray-900 transition-colors"
        >
          {showReport ? 'إخفاء المحضر' : 'توليد محضر التقييم'}
        </button>
        <button
          type="button"
          onClick={() => alert('تم إرسال قرار الترسية للموافقة')}
          className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
        >
          إرسال قرار الترسية للموافقة
        </button>
      </div>

      {/* Mock Report */}
      {showReport && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
          <div className="border-b border-gray-200 pb-4">
            <h4 className="text-lg font-bold text-gray-900 text-center">محضر لجنة فتح المظاريف والتقييم</h4>
            <p className="text-center text-sm text-gray-500 mt-1">التاريخ: {new Date().toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
          <div className="space-y-3 text-sm text-gray-700 leading-relaxed">
            <p>بناءً على قرار لجنة المشتريات بتاريخ {new Date().toLocaleDateString('ar-SA')}، تم الاجتماع لفتح مظاريف المنافسة وتقييم العروض المقدمة.</p>
            <p><strong>عدد العروض المستلمة:</strong> {mockBids.length} عروض</p>
            <p><strong>المتقدمون:</strong></p>
            <ul className="list-disc list-inside space-y-1 pr-4">
              {rankings.map((r, i) => (
                <li key={r.vendorId}>
                  {r.vendorName} — الدرجة الإجمالية: {r.totalScore.toFixed(1)} — السعر: {formatCurrency(r.totalPrice)}
                </li>
              ))}
            </ul>
            <p>بعد إجراء التقييم الفني والمالي وفقاً للمعايير المعتمدة، توصي اللجنة بترسية المنافسة على <strong>{rankings[0]?.vendorName}</strong> بمبلغ إجمالي <strong>{rankings[0] ? formatCurrency(rankings[0].totalPrice) : '—'}</strong>، وذلك لحصوله على أعلى درجة تقييم مجمعة.</p>
            <div className="mt-4 grid grid-cols-3 gap-4 pt-4 border-t border-gray-200">
              <div className="text-center">
                <p className="text-xs text-gray-400">رئيس اللجنة</p>
                <div className="mt-6 border-t border-gray-300 pt-1 text-xs text-gray-500">التوقيع</div>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-400">عضو اللجنة</p>
                <div className="mt-6 border-t border-gray-300 pt-1 text-xs text-gray-500">التوقيع</div>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-400">أمين السر</p>
                <div className="mt-6 border-t border-gray-300 pt-1 text-xs text-gray-500">التوقيع</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── AI Analysis Types & Fallback ───

interface AIAnalysis {
  executiveSummary: string
  vendorAnalyses: {
    vendorId: string
    vendorName: string
    technicalSummary: string
    financialSummary: string
    strengths: string[]
    weaknesses: string[]
    riskFlags: string[]
    thingsToWatch: string[]
  }[]
  comparison: {
    dimensions: { dimension: string; winner: string; reasoning: string }[]
    overallRanking: { rank: number; vendorName: string; justification: string }[]
  }
  vendorReputation: {
    vendorName: string
    reputationScore: string
    trackRecord: string
    concerns: string[]
  }[]
  riskAlerts: {
    severity: 'high' | 'medium' | 'low'
    title: string
    description: string
    affectedVendor: string
    recommendation: string
  }[]
  negotiationInsights: {
    vendorName: string
    leveragePoints: string[]
    priceNegotiationPotential: string
    nonPriceConcessions: string[]
  }[]
  awardRecommendation: {
    recommendedVendor: string
    reasoning: string
    alternativeScenarios: { scenario: string; recommendation: string; reasoning: string }[]
    nextSteps: string[]
  }
}

const fallbackAnalysis: AIAnalysis = {
  executiveSummary: 'تم استلام 4 عروض من موردين متنوعين. يتراوح نطاق الأسعار بين 680,000 و 850,000 ريال سعودي، مما يشير إلى سوق تنافسي مع فروقات سعرية معقولة تبلغ حوالي 25%. جميع الموردين قدموا عروضاً فنية ومالية، لكن هناك نقص في الوثائق لدى اثنين من الموردين مما قد يؤثر على تأهيلهم.\n\nمن حيث الجودة الفنية، تتفاوت العروض بشكل ملحوظ. شركة الرياض للتقنية ومجموعة الشرق للتجارة قدمتا وثائق مكتملة، بينما مؤسسة الخليج للحلول تفتقر لخطاب الضمان وشركة نجد للاستشارات تفتقر لوثائق التأهيل.\n\nيُنصح بمراجعة النواقص مع الموردين المعنيين قبل اتخاذ القرار النهائي، والتركيز على التوازن بين السعر والجودة الفنية وسمعة المورد.',
  vendorAnalyses: [
    {
      vendorId: 'v-1', vendorName: 'شركة الرياض للتقنية',
      technicalSummary: 'قدمت عرضاً فنياً شاملاً يغطي جميع المتطلبات. المنهجية المقترحة واضحة ومبنية على خبرة سابقة في مشاريع مشابهة بالقطاع الحكومي. فريق العمل المقترح يضم كوادر معتمدة من الشركات العالمية.',
      financialSummary: 'السعر الإجمالي 720,000 ريال — أعلى من المتوسط بنسبة 5.6% لكنه يعكس جودة الحل المقترح. هيكل التسعير واضح ومفصّل مع فصل واضح بين التكاليف المباشرة وغير المباشرة.',
      strengths: ['خبرة واسعة في مشاريع مماثلة بالقطاع الحكومي', 'فريق فني معتمد من الشركات العالمية', 'التزام بنسبة محتوى محلي عالية (72%)', 'جميع الوثائق مكتملة بما فيها خطاب الضمان', 'سجل أداء موثوق في المنصة'],
      weaknesses: ['السعر أعلى من المتوسط بنسبة 5.6%', 'الجدول الزمني المقترح طويل نسبياً مقارنة بالمنافسين'],
      riskFlags: ['الجدول الزمني قد لا يتوافق مع الاحتياج الفعلي إذا كان هناك استعجال'],
      thingsToWatch: ['التحقق من توفر الفريق المقترح فعلياً وعدم ارتباطه بمشاريع أخرى', 'مراجعة بنود الجدول الزمني والتأكد من إمكانية تسريعه عند الحاجة'],
    },
    {
      vendorId: 'v-2', vendorName: 'مؤسسة الخليج للحلول',
      technicalSummary: 'عرض فني مختصر لكنه يغطي المتطلبات الأساسية. الحل المقترح يعتمد على تقنيات حديثة مع وعد بسرعة التنفيذ. حجم الفريق أصغر من المتوقع لمشروع بهذا الحجم.',
      financialSummary: 'أقل سعر مقدم في المنافسة: 680,000 ريال. السعر أقل من المتوسط بنسبة 0.3% وأقل من التقدير الأولي. هيكل التسعير بسيط لكنه لا يوضح تفاصيل التكاليف الفرعية.',
      strengths: ['أقل سعر مقدم في المنافسة', 'سرعة التنفيذ والالتزام بالمواعيد بناءً على السجل السابق', 'دعم فني على مدار الساعة', 'أسعار تنافسية تعكس كفاءة تشغيلية'],
      weaknesses: ['خطاب ضمان مفقود — مخالفة جوهرية', 'فريق عمل صغير نسبياً (5 أشخاص فقط)', 'عدد المشاريع المرجعية محدود', 'شركة ناشئة بخبرة محدودة في المشاريع الكبيرة'],
      riskFlags: ['غياب خطاب الضمان الابتدائي قد يستوجب الاستبعاد حسب المادة 47 من اللائحة التنفيذية', 'قدرة الفريق على إدارة مشروع بهذا الحجم غير مؤكدة'],
      thingsToWatch: ['مطالبة المورد بتقديم خطاب الضمان خلال مهلة محددة', 'التحقق من القدرة على تكبير الفريق عند الحاجة', 'طلب مراجع عملاء إضافية'],
    },
    {
      vendorId: 'v-3', vendorName: 'شركة نجد للاستشارات',
      technicalSummary: 'عرض فني متميز من الناحية التقنية مع حلول مبتكرة وشهادات اعتماد دولية متعددة. خطة تدريب شاملة ومفصلة. المنهجية تعتمد على أفضل الممارسات العالمية.',
      financialSummary: 'أعلى سعر في العروض: 850,000 ريال — أعلى من المتوسط بنسبة 24.7%. السعر يعكس الجودة العالية لكنه قد يتجاوز الميزانية المرصودة. هيكل التسعير مفصل جداً.',
      strengths: ['جودة عالية في الحلول التقنية المقترحة', 'شهادات اعتماد دولية متعددة (ISO 27001, CMMI)', 'خطة تدريب شاملة تغطي جميع المستويات', 'منهجية واضحة مبنية على معايير عالمية'],
      weaknesses: ['أعلى سعر في العروض — فرق 25% عن الأقل', 'وثائق التأهيل غير مكتملة', 'فريق العمل صغير نسبياً رغم خبرته العالية', 'سجل أداء يظهر تأخيرات في بعض المشاريع السابقة'],
      riskFlags: ['غياب وثائق التأهيل قد يؤثر على القبول الشكلي للعرض', 'السعر المرتفع قد يتجاوز الميزانية المعتمدة', 'تاريخ تأخر في مشروع سابق (شركة المياه)'],
      thingsToWatch: ['طلب وثائق التأهيل المفقودة خلال مهلة محددة', 'التفاوض على السعر — هناك هامش للتخفيض', 'التأكد من عدم تكرار مشاكل التأخير السابقة'],
    },
    {
      vendorId: 'v-4', vendorName: 'مجموعة الشرق للتجارة',
      technicalSummary: 'عرض فني متوازن يغطي المتطلبات الرئيسية بشكل جيد. الحل المقترح عملي وقابل للتنفيذ. خبرة في مشاريع مشابهة في المنطقة مع فريق عمل متمرس.',
      financialSummary: 'سعر متوسط: 790,000 ريال — يمثل توازناً بين الجودة والتكلفة. هيكل التسعير واضح ومعقول. يتضمن بنود صيانة ودعم لمدة سنة.',
      strengths: ['توازن جيد بين السعر والجودة', 'جميع الوثائق مكتملة بدون استثناء', 'خبرة في مشاريع مشابهة في المنطقة', 'عرض يتضمن صيانة ودعم لسنة كاملة'],
      weaknesses: ['المحتوى المحلي أقل من المستهدف (55% مقابل 70% المطلوب)', 'الدعم الفني محدود بساعات العمل الرسمية فقط', 'سجل أداء متفاوت — ممتاز في بعض المشاريع ودون المستوى في أخرى'],
      riskFlags: ['نسبة المحتوى المحلي قد لا تحقق الحد الأدنى المطلوب', 'الدعم الفني محدود بساعات العمل — لا يوجد دعم طوارئ'],
      thingsToWatch: ['التفاوض على رفع نسبة المحتوى المحلي', 'طلب خطة دعم فني خارج ساعات العمل', 'مراجعة المشاريع التي كان أداؤها دون المستوى وفهم الأسباب'],
    },
  ],
  comparison: {
    dimensions: [
      { dimension: 'السعر', winner: 'مؤسسة الخليج للحلول', reasoning: 'أقل سعر (680,000 ريال) — أقل من المنافسين بنسبة 5.6%-25%' },
      { dimension: 'الجودة التقنية', winner: 'شركة نجد للاستشارات', reasoning: 'أعلى جودة فنية مع شهادات دولية ومنهجية عالمية' },
      { dimension: 'اكتمال الوثائق', winner: 'شركة الرياض للتقنية', reasoning: 'جميع الوثائق مكتملة مع مجموعة الشرق' },
      { dimension: 'الخبرة السابقة', winner: 'شركة الرياض للتقنية', reasoning: '8 عقود سابقة بقيمة إجمالية 3.2 مليون ريال وسجل أداء موثوق' },
      { dimension: 'المحتوى المحلي', winner: 'شركة الرياض للتقنية', reasoning: 'أعلى نسبة محتوى محلي (72%) وأكبر عدد كوادر سعودية' },
      { dimension: 'الدعم والصيانة', winner: 'مؤسسة الخليج للحلول', reasoning: 'دعم 24/7 مقابل دعم محدود بساعات العمل لدى المنافسين' },
    ],
    overallRanking: [
      { rank: 1, vendorName: 'شركة الرياض للتقنية', justification: 'أفضل توازن شامل — وثائق مكتملة وخبرة واسعة ومحتوى محلي مرتفع مع سعر معقول' },
      { rank: 2, vendorName: 'مجموعة الشرق للتجارة', justification: 'عرض متوازن مع وثائق مكتملة لكن المحتوى المحلي دون المطلوب' },
      { rank: 3, vendorName: 'مؤسسة الخليج للحلول', justification: 'سعر ممتاز لكن غياب خطاب الضمان مشكلة جوهرية' },
      { rank: 4, vendorName: 'شركة نجد للاستشارات', justification: 'جودة فنية عالية لكن السعر المرتفع ونقص الوثائق يضعفان الموقف' },
    ],
  },
  vendorReputation: [
    { vendorName: 'شركة الرياض للتقنية', reputationScore: 'ممتاز', trackRecord: 'مورد موثوق مع 8 عقود ناجحة. تأخير واحد فقط خلال أزمة سلاسل التوريد العالمية. تقييم 4.5/5 في المنصة.', concerns: [] },
    { vendorName: 'مؤسسة الخليج للحلول', reputationScore: 'جيد', trackRecord: 'شركة ناشئة بـ 5 عقود. أداء جيد في المشاريع الصغيرة لكن لم تُختبر في مشاريع كبيرة. تقييم 4.2/5.', concerns: ['فريق صغير قد لا يتناسب مع حجم المشروع', 'دعم فني محدود بعد التسليم في مشروع سابق'] },
    { vendorName: 'شركة نجد للاستشارات', reputationScore: 'مقبول', trackRecord: 'أداء متفاوت — مشاريع ممتازة وأخرى دون المستوى. تأخر شهرين في مشروع شركة المياه. تقييم 4.3/5 لكنه لا يعكس التفاوت.', concerns: ['تأخير شهرين في مشروع سابق', 'جودة متفاوتة تحتاج متابعة مستمرة'] },
    { vendorName: 'مجموعة الشرق للتجارة', reputationScore: 'جيد', trackRecord: '4 عقود بقيمة إجمالية 2.1 مليون ريال. أداء جيد في أغلب المشاريع مع بعض الملاحظات. تقييم 4.3/5.', concerns: ['أداء متفاوت في بعض المشاريع', 'المحتوى المحلي أقل من المستهدف'] },
  ],
  riskAlerts: [
    { severity: 'high', title: 'غياب خطاب الضمان — مؤسسة الخليج', description: 'مؤسسة الخليج للحلول لم تقدم خطاب ضمان ابتدائي. حسب المادة 47 من اللائحة التنفيذية لنظام المنافسات، يُعد خطاب الضمان شرطاً أساسياً وقد يستوجب الاستبعاد.', affectedVendor: 'مؤسسة الخليج للحلول', recommendation: 'منح مهلة 5 أيام عمل لتقديم الخطاب، وفي حال عدم التقديم يتم الاستبعاد' },
    { severity: 'high', title: 'نقص وثائق التأهيل — شركة نجد', description: 'شركة نجد للاستشارات لم تقدم وثائق التأهيل المطلوبة. هذا النقص يمنع التحقق من أهليتها الرسمية للمنافسة.', affectedVendor: 'شركة نجد للاستشارات', recommendation: 'طلب الوثائق خلال 3 أيام عمل أو النظر في الاستبعاد من التقييم النهائي' },
    { severity: 'medium', title: 'سعر مرتفع يتجاوز التقدير', description: 'عرض شركة نجد (850,000 ريال) يتجاوز القيمة التقديرية بنسبة كبيرة. يجب التأكد من توفر الميزانية الكافية.', affectedVendor: 'شركة نجد للاستشارات', recommendation: 'التفاوض على تخفيض السعر أو التأكد من الاعتماد المالي الكافي' },
    { severity: 'medium', title: 'المحتوى المحلي دون المستهدف', description: 'مجموعة الشرق للتجارة تقدم نسبة محتوى محلي 55% مقابل المستهدف 70%. هذا قد يؤثر على الدرجة في معيار المحتوى المحلي.', affectedVendor: 'مجموعة الشرق للتجارة', recommendation: 'طلب خطة لزيادة المحتوى المحلي كشرط تعاقدي' },
    { severity: 'low', title: 'الدعم الفني المحدود', description: 'مجموعة الشرق وشركة الرياض يقدمان دعماً فنياً محدوداً بساعات العمل فقط. هذا قد يمثل مشكلة للأنظمة الحرجة.', affectedVendor: 'عام', recommendation: 'التفاوض على خطة دعم 24/7 أو على الأقل دعم طوارئ خارج ساعات العمل' },
  ],
  negotiationInsights: [
    { vendorName: 'شركة الرياض للتقنية', leveragePoints: ['السعر أعلى من المتوسط — هامش للتفاوض 5-8%', 'المنافسة قوية من مؤسسة الخليج بسعر أقل بكثير'], priceNegotiationPotential: 'متوسط', nonPriceConcessions: ['تقليص الجدول الزمني المقترح', 'إضافة دعم فني خارج ساعات العمل', 'ضمان إضافي على جودة المخرجات'] },
    { vendorName: 'مؤسسة الخليج للحلول', leveragePoints: ['غياب خطاب الضمان يضعف موقفها التفاوضي', 'الفريق الصغير نقطة قلق مشروعة'], priceNegotiationPotential: 'منخفض', nonPriceConcessions: ['تعزيز الفريق بكوادر إضافية', 'تمديد فترة الدعم الفني بعد التسليم', 'إضافة بنود جزائية على التأخير'] },
    { vendorName: 'شركة نجد للاستشارات', leveragePoints: ['أعلى سعر مقدم — هامش كبير للتفاوض 15-20%', 'نقص الوثائق يضعف الموقف التفاوضي', 'تاريخ تأخير سابق'], priceNegotiationPotential: 'مرتفع', nonPriceConcessions: ['ضمانات إضافية على الالتزام بالمواعيد', 'خطة تسليم تدريجية مع نقاط فحص', 'تخفيض على التجديدات المستقبلية'] },
    { vendorName: 'مجموعة الشرق للتجارة', leveragePoints: ['المحتوى المحلي دون المستهدف يمكن استخدامه كأداة تفاوض', 'الدعم الفني المحدود'], priceNegotiationPotential: 'متوسط', nonPriceConcessions: ['رفع نسبة المحتوى المحلي كشرط تعاقدي', 'إضافة دعم طوارئ خارج أوقات العمل', 'تمديد فترة الضمان'] },
  ],
  awardRecommendation: {
    recommendedVendor: 'شركة الرياض للتقنية',
    reasoning: 'بعد تحليل جميع الأبعاد، تُوصي اللجنة بترسية المنافسة على شركة الرياض للتقنية. العرض يحقق أفضل توازن بين الجودة الفنية (فريق معتمد ومنهجية واضحة) والموثوقية (وثائق مكتملة وسجل أداء قوي) والمحتوى المحلي (72%). السعر أعلى قليلاً من المتوسط لكنه يعكس جودة الحل ويظل ضمن الميزانية المعتمدة. سجل المورد في المنصة يؤكد الالتزام والجودة.',
    alternativeScenarios: [
      { scenario: 'في حال إعطاء أولوية مطلقة للسعر', recommendation: 'مؤسسة الخليج للحلول', reasoning: 'أقل سعر (680,000 ريال) لكن بشرط تقديم خطاب الضمان المفقود وتعزيز الفريق. المخاطر أعلى بسبب صغر حجم الشركة وقلة الخبرة في المشاريع الكبيرة.' },
      { scenario: 'في حال إعطاء أولوية للجودة التقنية بغض النظر عن السعر', recommendation: 'شركة نجد للاستشارات', reasoning: 'أعلى جودة فنية مع شهادات دولية لكن السعر مرتفع جداً (850,000 ريال) ويجب التفاوض على تخفيض 15-20% وطلب ضمانات على الالتزام بالمواعيد.' },
    ],
    nextSteps: [
      'منح مؤسسة الخليج وشركة نجد مهلة 5 أيام عمل لاستكمال الوثائق الناقصة',
      'التفاوض مع شركة الرياض للتقنية على تخفيض السعر 5% وتقليص الجدول الزمني',
      'إعداد محضر التقييم النهائي وإرساله للجنة الاعتماد',
      'التأكد من الاعتماد المالي الكافي قبل الترسية',
    ],
  },
}

// ─── AI Analysis Tab ───

function AITab({ rfx, scores }: {
  rfx: { title: string; referenceNumber: string; type: RFxType; estimatedValue: number; description: string }
  scores: Record<string, Record<string, number>>
}) {
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['executive']))
  const [expandedVendors, setExpandedVendors] = useState<Set<string>>(new Set())

  const toggleSection = (key: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  const toggleVendor = (id: string) => {
    setExpandedVendors(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const relevantVendors = procurementVendors.filter(v =>
    mockBids.some(b => b.vendorId === v.id)
  )

  const runAnalysis = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/analyze-bids', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rfx: { title: rfx.title, referenceNumber: rfx.referenceNumber, type: rfx.type, estimatedValue: rfx.estimatedValue, description: rfx.description },
          bids: mockBids.map(b => ({ ...b })),
          vendors: relevantVendors.map(v => ({ name: v.name, classification: v.classification, region: v.region, rating: v.rating, contractsCount: v.contractsCount, totalContractsValue: v.totalContractsValue, reputationNotes: v.reputationNotes || '', performanceHistory: v.performanceHistory || [] })),
          criteria,
          scores,
        }),
      })
      const data = await res.json()
      if (data.error === 'NO_API_KEY') {
        setAnalysis(fallbackAnalysis)
      } else if (data.analysis) {
        setAnalysis(data.analysis)
      } else {
        setError('حدث خطأ في تحليل العروض')
      }
    } catch {
      setAnalysis(fallbackAnalysis)
    } finally {
      setLoading(false)
      setExpandedSections(new Set(['executive', 'comparison', 'risks', 'recommendation']))
    }
  }, [rfx, scores])

  if (!analysis && !loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 space-y-6">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-4xl shadow-lg">
          🤖
        </div>
        <div className="text-center">
          <h3 className="text-xl font-bold text-gray-900">التحليل الذكي للعروض</h3>
          <p className="mt-2 max-w-lg text-sm text-gray-500 leading-relaxed">
            سيقوم الذكاء الاصطناعي بتحليل جميع العروض المقدمة تحليلاً شاملاً يشمل: التقييم الفني والمالي، المقارنة المحايدة، سمعة الموردين، تنبيهات المخاطر، نصائح التفاوض، وتوصية الترسية.
          </p>
        </div>
        <button
          type="button"
          onClick={runAnalysis}
          className="rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 px-8 py-3 text-sm font-bold text-white shadow-lg hover:from-emerald-700 hover:to-teal-700 transition-all hover:shadow-xl"
        >
          🤖 بدء التحليل الذكي
        </button>
        <p className="text-[11px] text-gray-400">يستغرق التحليل 15-30 ثانية تقريباً</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="space-y-4 py-8">
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-3xl animate-pulse">🤖</div>
          <p className="text-sm font-bold text-gray-700">جارٍ تحليل العروض بالذكاء الاصطناعي...</p>
          <p className="text-xs text-gray-400">يتم تحليل 4 عروض مع بيانات الموردين ومعايير التقييم</p>
        </div>
        <div className="mx-auto max-w-2xl space-y-3 pt-4">
          {['تحليل العروض الفنية...', 'مقارنة الأسعار والتكاليف...', 'مراجعة سمعة الموردين...', 'تحديد المخاطر والتنبيهات...', 'إعداد التوصيات...'].map((step, i) => (
            <div key={i} className="flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-3 animate-pulse" style={{ animationDelay: `${i * 200}ms` }}>
              <div className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" style={{ animationDelay: `${i * 300}ms` }} />
              <span className="text-xs text-gray-500">{step}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-3xl">⚠️</div>
        <p className="text-sm font-bold text-red-700">{error}</p>
        <button type="button" onClick={runAnalysis} className="rounded-lg bg-emerald-600 px-6 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors">
          إعادة المحاولة
        </button>
      </div>
    )
  }

  if (!analysis) return null

  const severityConfig = {
    high: { label: 'عالي', classes: 'bg-red-100 text-red-700 border-red-200', icon: '🔴' },
    medium: { label: 'متوسط', classes: 'bg-yellow-100 text-yellow-700 border-yellow-200', icon: '🟡' },
    low: { label: 'منخفض', classes: 'bg-blue-100 text-blue-700 border-blue-200', icon: '🔵' },
  }

  const reputationColors: Record<string, string> = {
    'ممتاز': 'bg-green-100 text-green-700 border-green-200',
    'جيد': 'bg-blue-100 text-blue-700 border-blue-200',
    'مقبول': 'bg-yellow-100 text-yellow-700 border-yellow-200',
    'ضعيف': 'bg-red-100 text-red-700 border-red-200',
  }

  const negotiationPotentialColors: Record<string, string> = {
    'مرتفع': 'text-green-700 bg-green-50',
    'متوسط': 'text-yellow-700 bg-yellow-50',
    'منخفض': 'text-red-700 bg-red-50',
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🤖</span>
          <div>
            <h3 className="text-lg font-bold text-gray-900">التحليل الذكي للعروض</h3>
            <p className="text-xs text-gray-400">تم التحليل بواسطة الذكاء الاصطناعي — يُنصح بمراجعة التوصيات مع فريق التقييم</p>
          </div>
        </div>
        <button type="button" onClick={runAnalysis} className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors">
          إعادة التحليل ↻
        </button>
      </div>

      {/* Section 1: Executive Summary */}
      <SectionCard
        title="الملخص التنفيذي"
        icon="📋"
        color="emerald"
        expanded={expandedSections.has('executive')}
        onToggle={() => toggleSection('executive')}
      >
        <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed whitespace-pre-line">
          {analysis.executiveSummary}
        </div>
      </SectionCard>

      {/* Section 2: Per-Vendor Deep Analysis */}
      <SectionCard
        title="تحليل تفصيلي لكل عرض"
        icon="🔍"
        color="blue"
        expanded={expandedSections.has('vendors')}
        onToggle={() => toggleSection('vendors')}
      >
        <div className="space-y-3">
          {analysis.vendorAnalyses.map((va) => (
            <div key={va.vendorId} className="rounded-xl border border-gray-200 overflow-hidden">
              <button
                type="button"
                onClick={() => toggleVendor(va.vendorId)}
                className="flex w-full items-center justify-between px-5 py-4 text-right hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-sm font-bold text-blue-700">
                    {va.vendorName.charAt(0)}
                  </div>
                  <div>
                    <span className="text-sm font-bold text-gray-900">{va.vendorName}</span>
                    <div className="flex gap-2 mt-0.5">
                      <span className="text-[10px] text-green-600">{va.strengths.length} نقاط قوة</span>
                      <span className="text-[10px] text-red-500">{va.weaknesses.length} نقاط ضعف</span>
                      {va.riskFlags.length > 0 && <span className="text-[10px] text-orange-500">{va.riskFlags.length} تنبيهات</span>}
                    </div>
                  </div>
                </div>
                <span className="text-gray-400 text-sm">{expandedVendors.has(va.vendorId) ? '▲' : '▼'}</span>
              </button>
              {expandedVendors.has(va.vendorId) && (
                <div className="border-t border-gray-100 p-5 space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-lg bg-blue-50/50 p-4">
                      <h5 className="text-xs font-bold text-blue-700 mb-2">التحليل الفني</h5>
                      <p className="text-xs text-gray-600 leading-relaxed">{va.technicalSummary}</p>
                    </div>
                    <div className="rounded-lg bg-purple-50/50 p-4">
                      <h5 className="text-xs font-bold text-purple-700 mb-2">التحليل المالي</h5>
                      <p className="text-xs text-gray-600 leading-relaxed">{va.financialSummary}</p>
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <h5 className="text-xs font-bold text-green-700 mb-2">نقاط القوة</h5>
                      <ul className="space-y-1.5">
                        {va.strengths.map((s, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-gray-600">
                            <span className="mt-0.5 text-green-500 shrink-0">✓</span>{s}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-red-600 mb-2">نقاط الضعف</h5>
                      <ul className="space-y-1.5">
                        {va.weaknesses.map((w, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-gray-600">
                            <span className="mt-0.5 text-red-400 shrink-0">✗</span>{w}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  {va.riskFlags.length > 0 && (
                    <div className="rounded-lg bg-orange-50 border border-orange-200 p-3">
                      <h5 className="text-xs font-bold text-orange-700 mb-1.5">تنبيهات مخاطر</h5>
                      <ul className="space-y-1">
                        {va.riskFlags.map((r, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-orange-800">
                            <span className="mt-0.5 shrink-0">⚠️</span>{r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {va.thingsToWatch.length > 0 && (
                    <div className="rounded-lg bg-gray-50 p-3">
                      <h5 className="text-xs font-bold text-gray-700 mb-1.5">أشياء يجب التحقق منها</h5>
                      <ul className="space-y-1">
                        {va.thingsToWatch.map((t, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-gray-600">
                            <span className="mt-0.5 shrink-0">👁️</span>{t}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Section 3: Head-to-Head Comparison */}
      <SectionCard
        title="المقارنة المحايدة"
        icon="⚖️"
        color="indigo"
        expanded={expandedSections.has('comparison')}
        onToggle={() => toggleSection('comparison')}
      >
        <div className="space-y-5">
          <div>
            <h5 className="text-sm font-bold text-gray-800 mb-3">المقارنة حسب الأبعاد</h5>
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="px-4 py-3 text-right font-medium text-gray-500">البُعد</th>
                    <th className="px-4 py-3 text-right font-medium text-gray-500">الأفضل</th>
                    <th className="px-4 py-3 text-right font-medium text-gray-500">السبب</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {analysis.comparison.dimensions.map((d, i) => (
                    <tr key={i} className="hover:bg-gray-50/50">
                      <td className="px-4 py-3 font-medium text-gray-900">{d.dimension}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          {d.winner}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">{d.reasoning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h5 className="text-sm font-bold text-gray-800 mb-3">الترتيب العام</h5>
            <div className="space-y-2">
              {analysis.comparison.overallRanking.map((r) => (
                <div key={r.rank} className={`flex items-start gap-4 rounded-xl border p-4 ${r.rank === 1 ? 'border-emerald-200 bg-emerald-50/30' : 'border-gray-200 bg-white'}`}>
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    r.rank === 1 ? 'bg-emerald-600 text-white' : r.rank === 2 ? 'bg-gray-300 text-gray-700' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {r.rank}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">
                      {r.vendorName}
                      {r.rank === 1 && <span className="mr-2 text-emerald-600 text-xs">— الموصى به</span>}
                    </p>
                    <p className="mt-1 text-xs text-gray-600">{r.justification}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Section 4: Vendor Reputation */}
      <SectionCard
        title="سمعة الموردين وسجل الأداء"
        icon="⭐"
        color="amber"
        expanded={expandedSections.has('reputation')}
        onToggle={() => toggleSection('reputation')}
      >
        <div className="grid gap-3 md:grid-cols-2">
          {analysis.vendorReputation.map((vr, i) => (
            <div key={i} className="rounded-xl border border-gray-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-gray-900">{vr.vendorName}</span>
                <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${reputationColors[vr.reputationScore] || 'bg-gray-100 text-gray-600'}`}>
                  {vr.reputationScore}
                </span>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">{vr.trackRecord}</p>
              {vr.concerns.length > 0 && (
                <div className="rounded-lg bg-red-50 px-3 py-2">
                  <p className="text-[10px] font-bold text-red-600 mb-1">مخاوف:</p>
                  <ul className="space-y-0.5">
                    {vr.concerns.map((c, j) => (
                      <li key={j} className="text-[11px] text-red-700 flex items-start gap-1">
                        <span className="shrink-0">•</span>{c}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Section 5: Risk Alerts */}
      <SectionCard
        title="تنبيهات المخاطر والعلامات الحمراء"
        icon="🚨"
        color="red"
        expanded={expandedSections.has('risks')}
        onToggle={() => toggleSection('risks')}
      >
        <div className="space-y-3">
          {analysis.riskAlerts.map((alert, i) => {
            const cfg = severityConfig[alert.severity] || severityConfig.low
            return (
              <div key={i} className={`rounded-xl border p-4 ${cfg.classes.replace('text-', 'border-').split(' ')[0]} bg-white`}>
                <div className="flex items-start gap-3">
                  <span className="text-lg shrink-0">{cfg.icon}</span>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-bold text-gray-900">{alert.title}</h5>
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${cfg.classes}`}>
                        {cfg.label}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">{alert.description}</p>
                    {alert.affectedVendor !== 'عام' && (
                      <p className="text-[11px] text-gray-500">المورد المتأثر: <span className="font-medium text-gray-700">{alert.affectedVendor}</span></p>
                    )}
                    <div className="rounded-lg bg-emerald-50 px-3 py-2">
                      <p className="text-[11px] text-emerald-800"><span className="font-bold">التوصية:</span> {alert.recommendation}</p>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </SectionCard>

      {/* Section 6: Negotiation Insights */}
      <SectionCard
        title="نصائح ورؤى التفاوض"
        icon="🤝"
        color="yellow"
        expanded={expandedSections.has('negotiation')}
        onToggle={() => toggleSection('negotiation')}
      >
        <div className="space-y-3">
          {analysis.negotiationInsights.map((ni, i) => (
            <div key={i} className="rounded-xl border border-gray-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-gray-900">{ni.vendorName}</span>
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold ${negotiationPotentialColors[ni.priceNegotiationPotential] || 'bg-gray-50 text-gray-600'}`}>
                  فرصة التفاوض السعري: {ni.priceNegotiationPotential}
                </span>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold text-gray-500 mb-1.5">نقاط القوة التفاوضية لديك</p>
                  <ul className="space-y-1">
                    {ni.leveragePoints.map((lp, j) => (
                      <li key={j} className="flex items-start gap-1.5 text-xs text-gray-600">
                        <span className="mt-0.5 text-emerald-500 shrink-0">▸</span>{lp}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-gray-500 mb-1.5">تنازلات غير سعرية يمكن طلبها</p>
                  <ul className="space-y-1">
                    {ni.nonPriceConcessions.map((nc, j) => (
                      <li key={j} className="flex items-start gap-1.5 text-xs text-gray-600">
                        <span className="mt-0.5 text-blue-500 shrink-0">▸</span>{nc}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Section 7: Award Recommendation */}
      <SectionCard
        title="توصية الترسية"
        icon="🏆"
        color="emerald"
        expanded={expandedSections.has('recommendation')}
        onToggle={() => toggleSection('recommendation')}
      >
        <div className="space-y-5">
          <div className="rounded-xl bg-gradient-to-l from-emerald-50 to-teal-50 border border-emerald-200 p-5">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-2xl">🏆</span>
              <div>
                <p className="text-xs text-emerald-600 font-medium">المورد الموصى به</p>
                <p className="text-lg font-bold text-emerald-900">{analysis.awardRecommendation.recommendedVendor}</p>
              </div>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">{analysis.awardRecommendation.reasoning}</p>
          </div>

          {analysis.awardRecommendation.alternativeScenarios.length > 0 && (
            <div>
              <h5 className="text-sm font-bold text-gray-800 mb-3">سيناريوهات بديلة</h5>
              <div className="grid gap-3 md:grid-cols-2">
                {analysis.awardRecommendation.alternativeScenarios.map((s, i) => (
                  <div key={i} className="rounded-xl border border-gray-200 p-4 space-y-2">
                    <p className="text-xs font-bold text-gray-500">{s.scenario}</p>
                    <p className="text-sm font-bold text-gray-900">{s.recommendation}</p>
                    <p className="text-xs text-gray-600">{s.reasoning}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h5 className="text-sm font-bold text-gray-800 mb-3">الخطوات التالية</h5>
            <div className="space-y-2">
              {analysis.awardRecommendation.nextSteps.map((step, i) => (
                <div key={i} className="flex items-start gap-3 rounded-lg bg-gray-50 px-4 py-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">{i + 1}</span>
                  <p className="text-sm text-gray-700">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  )
}

function SectionCard({ title, icon, color, expanded, onToggle, children }: {
  title: string
  icon: string
  color: string
  expanded: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  const borderColors: Record<string, string> = {
    emerald: 'border-emerald-200 hover:border-emerald-300',
    blue: 'border-blue-200 hover:border-blue-300',
    indigo: 'border-indigo-200 hover:border-indigo-300',
    amber: 'border-amber-200 hover:border-amber-300',
    red: 'border-red-200 hover:border-red-300',
    yellow: 'border-yellow-200 hover:border-yellow-300',
  }
  const bgColors: Record<string, string> = {
    emerald: 'bg-emerald-50',
    blue: 'bg-blue-50',
    indigo: 'bg-indigo-50',
    amber: 'bg-amber-50',
    red: 'bg-red-50',
    yellow: 'bg-yellow-50',
  }

  return (
    <div className={`rounded-xl border ${borderColors[color] || 'border-gray-200'} bg-white overflow-hidden transition-colors`}>
      <button
        type="button"
        onClick={onToggle}
        className={`flex w-full items-center justify-between px-5 py-4 text-right transition-colors ${expanded ? bgColors[color] || 'bg-gray-50' : 'hover:bg-gray-50/50'}`}
      >
        <div className="flex items-center gap-3">
          <span className="text-xl">{icon}</span>
          <span className="text-sm font-bold text-gray-900">{title}</span>
        </div>
        <span className="text-gray-400 text-sm">{expanded ? '▲' : '▼'}</span>
      </button>
      {expanded && (
        <div className="border-t border-gray-100 p-5">
          {children}
        </div>
      )}
    </div>
  )
}

// ─── Main Page ───

function EvaluationDetailPage() {
  const { id } = Route.useParams()
  const rfx = procurementRFxList.find((r) => r.id === id)
  const [activeTab, setActiveTab] = useState<TabKey>('bids')
  const [evalStatus, setEvalStatus] = useState<EvalStatus>('technical')

  const [scores, setScores] = useState<Record<string, Record<string, number>>>(() => {
    const init: Record<string, Record<string, number>> = {}
    for (const bid of mockBids) {
      init[bid.vendorId] = {}
      for (const c of criteria) {
        init[bid.vendorId][c.id] = 0
      }
    }
    return init
  })

  if (!rfx) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-20">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-3xl">
            ⚠️
          </div>
          <h2 className="text-xl font-bold text-gray-900">المنافسة غير موجودة</h2>
          <p className="mt-1 text-sm text-gray-500">لم يتم العثور على المنافسة المطلوبة</p>
          <Link
            to="/procurement/evaluation"
            className="mt-4 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            العودة لقائمة التقييم
          </Link>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Top Bar */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link
                to="/procurement/evaluation"
                className="rounded-lg border border-gray-200 p-2 text-gray-400 hover:bg-gray-50 hover:text-gray-600 transition-colors"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold text-gray-900">{rfx.title}</h1>
                  <TypeBadge type={rfx.type} />
                </div>
                <p className="mt-0.5 text-xs text-gray-400 font-mono">{rfx.referenceNumber}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2">
                <span className="text-xs text-gray-500">العروض:</span>
                <span className="text-sm font-bold text-gray-900">{rfx.responsesReceived}</span>
              </div>
              <select
                value={evalStatus}
                onChange={(e) => setEvalStatus(e.target.value as EvalStatus)}
                className={`rounded-lg border-0 px-3 py-2 text-xs font-bold ${evalStatusConfig[evalStatus].classes}`}
              >
                {(Object.keys(evalStatusConfig) as EvalStatus[]).map((s) => (
                  <option key={s} value={s}>{evalStatusConfig[s].label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                activeTab === t.key
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <span>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          {activeTab === 'bids' && <BidsTab />}
          {activeTab === 'technical' && <TechnicalTab scores={scores} setScores={setScores} />}
          {activeTab === 'financial' && <FinancialTab scores={scores} estimatedValue={rfx.estimatedValue} />}
          {activeTab === 'results' && <ResultsTab scores={scores} />}
          {activeTab === 'ai' && <AITab rfx={rfx} scores={scores} />}
        </div>
      </div>
    </AppLayout>
  )
}
