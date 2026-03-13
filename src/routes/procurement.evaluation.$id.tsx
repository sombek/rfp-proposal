import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { procurementRFxList } from '~/lib/procurement-data'
import type { RFxType } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/evaluation/$id')({
  component: EvaluationDetailPage,
})

type EvalStatus = 'not_started' | 'technical' | 'financial' | 'completed'
type TabKey = 'bids' | 'technical' | 'financial' | 'results'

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
        </div>
      </div>
    </AppLayout>
  )
}
