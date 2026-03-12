import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { fetchRfpById, fetchRfpEstimateAI, fetchRfpsWithEstimates } from '~/server/rfps'
import { createProposal } from '~/server/proposals'
import type { RfpTimeEstimate, EstimateDifficulty } from '~/lib/types'

export const Route = createFileRoute('/rfp/$rfpId')({
  loader: async ({ params }) => {
    const [rfp, rfpsWithEstimates] = await Promise.all([
      fetchRfpById({ data: { id: params.rfpId } }),
      fetchRfpsWithEstimates(),
    ])
    const match = rfpsWithEstimates.find((r) => r.id === params.rfpId)
    return { rfp, timeEstimate: match?.timeEstimate ?? null }
  },
  component: RfpDetailPage,
})

const difficultyConfig: Record<
  EstimateDifficulty,
  { label: string; color: string; bgColor: string; borderColor: string; textColor: string; icon: string }
> = {
  easy: { label: 'سهلة', color: 'text-green-700', bgColor: 'bg-green-50', borderColor: 'border-green-200', textColor: 'text-green-600', icon: '⚡' },
  medium: { label: 'متوسطة', color: 'text-yellow-700', bgColor: 'bg-yellow-50', borderColor: 'border-yellow-200', textColor: 'text-yellow-600', icon: '⏱️' },
  hard: { label: 'صعبة', color: 'text-orange-700', bgColor: 'bg-orange-50', borderColor: 'border-orange-200', textColor: 'text-orange-600', icon: '🔧' },
  complex: { label: 'معقدة', color: 'text-red-700', bgColor: 'bg-red-50', borderColor: 'border-red-200', textColor: 'text-red-600', icon: '🏗️' },
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-gray-400">{label}</dt>
      <dd className="mt-0.5 text-sm text-gray-900">{value}</dd>
    </div>
  )
}

function DetailedEstimatePanel({
  estimate,
  onRequestAI,
  loadingAI,
}: {
  estimate: RfpTimeEstimate
  onRequestAI: () => void
  loadingAI: boolean
}) {
  const config = difficultyConfig[estimate.difficulty]

  return (
    <div className={`rounded-xl border-2 ${config.borderColor} ${config.bgColor} shadow-sm overflow-hidden`}>
      <div className={`px-5 py-3 border-b ${config.borderColor} flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <span className="text-lg">{config.icon}</span>
          <h3 className={`text-sm font-bold ${config.color}`}>
            التقدير الزمني لدراسة الكراسة
          </h3>
        </div>
        {estimate.aiEnhanced && (
          <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 border border-purple-200 px-2 py-0.5 text-[10px] font-bold text-purple-700">
            🤖 محسّن بالذكاء الاصطناعي
          </span>
        )}
      </div>

      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-4xl font-bold ${config.color}`}>
                {estimate.totalDays}
              </span>
              <span className={`text-sm font-medium ${config.color}`}>يوم عمل</span>
            </div>
            <span className={`inline-flex items-center rounded-full border ${config.borderColor} px-2.5 py-0.5 text-xs font-bold ${config.color} mt-1`}>
              صعوبة {config.label}
            </span>
          </div>
          <div className="text-center">
            <div className="relative h-14 w-14">
              <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56">
                <circle cx="28" cy="28" r="24" fill="none" stroke="currentColor" strokeWidth="4" className="text-gray-200" />
                <circle
                  cx="28" cy="28" r="24" fill="none" stroke="currentColor" strokeWidth="4"
                  strokeDasharray={`${(estimate.confidencePercent / 100) * 150.8} 150.8`}
                  strokeLinecap="round"
                  className={config.textColor}
                />
              </svg>
              <span className={`absolute inset-0 flex items-center justify-center text-xs font-bold ${config.color}`}>
                {estimate.confidencePercent}%
              </span>
            </div>
            <p className="text-[10px] text-gray-500 mt-0.5">دقة التقدير</p>
          </div>
        </div>

        <div className="mb-4">
          <h4 className="text-xs font-bold text-gray-700 mb-2">تحليل العوامل</h4>
          <div className="space-y-1.5">
            {estimate.factors.map((factor, i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg bg-white/60 px-3 py-2">
                <span className={`mt-0.5 shrink-0 text-sm ${
                  factor.impact === 'positive' ? 'text-green-500' :
                  factor.impact === 'negative' ? 'text-red-500' : 'text-gray-400'
                }`}>
                  {factor.impact === 'positive' ? '✓' : factor.impact === 'negative' ? '✗' : '–'}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-gray-800">{factor.name}</p>
                  <p className="text-[11px] text-gray-500 leading-relaxed">{factor.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <h4 className="text-xs font-bold text-gray-700 mb-2">توزيع الوقت المقدر</h4>
          <div className="space-y-2">
            {estimate.breakdown.map((phase, i) => {
              const percent = Math.round((phase.days / estimate.totalDays) * 100)
              return (
                <div key={i}>
                  <div className="flex items-center justify-between text-xs mb-0.5">
                    <span className="font-medium text-gray-700">{phase.phase}</span>
                    <span className={`font-bold ${config.color}`}>{phase.days} يوم</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                    <div
                      className={`h-full rounded-full transition-all ${
                        estimate.difficulty === 'easy' ? 'bg-green-400' :
                        estimate.difficulty === 'medium' ? 'bg-yellow-400' :
                        estimate.difficulty === 'hard' ? 'bg-orange-400' : 'bg-red-400'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <p className="text-xs text-gray-600 leading-relaxed mb-3 p-2 rounded-lg bg-white/50">
          {estimate.summary}
        </p>

        {!estimate.aiEnhanced && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onRequestAI()
            }}
            disabled={loadingAI}
            className="w-full rounded-lg border border-purple-300 bg-white px-3 py-2 text-xs font-medium text-purple-700 hover:bg-purple-50 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5"
          >
            {loadingAI ? (
              <>
                <span className="animate-spin">⏳</span>
                جاري التحليل بالذكاء الاصطناعي...
              </>
            ) : (
              <>
                <span>🤖</span>
                تحسين التقدير بالذكاء الاصطناعي
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
}

function RfpDetailPage() {
  const { rfp, timeEstimate: initialEstimate } = Route.useLoaderData()
  const router = useRouter()
  const [creating, setCreating] = useState(false)
  const [estimate, setEstimate] = useState<RfpTimeEstimate | null>(initialEstimate)
  const [loadingAI, setLoadingAI] = useState(false)

  const handleAIEstimate = async () => {
    setLoadingAI(true)
    try {
      const result = await fetchRfpEstimateAI({ data: { rfpId: rfp.id } })
      setEstimate(result)
    } catch (err) {
      console.error(err)
    }
    setLoadingAI(false)
  }

  const handleCreateProposal = async () => {
    setCreating(true)
    try {
      const proposal = await createProposal({ data: { rfpId: rfp.id } })
      router.navigate({
        to: '/proposal-draft/$proposalId',
        params: { proposalId: proposal.id },
      })
    } catch (err) {
      console.error(err)
      setCreating(false)
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/rfps" className="hover:text-primary-600 transition-colors">
            طلبات العروض
          </Link>
          <span>/</span>
          <span className="text-gray-900">{rfp.title}</span>
        </div>

        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-medium text-blue-700">
                {rfp.category}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${
                  rfp.status === 'open'
                    ? 'bg-green-50 text-green-700 border-green-200'
                    : 'bg-gray-100 text-gray-600 border-gray-200'
                }`}
              >
                {rfp.status === 'open' ? 'مفتوح' : 'مغلق'}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{rfp.title}</h1>
            <p className="mt-1 text-base text-primary-600 font-medium">
              {rfp.entity}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCreateProposal}
            disabled={creating || rfp.status === 'closed'}
            className="rounded-lg bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 disabled:opacity-50 transition-colors"
          >
            {creating ? 'جاري الإنشاء...' : 'إنشاء مقترح'}
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-3 text-lg font-bold text-gray-900">الوصف</h2>
              <p className="text-sm leading-relaxed text-gray-600">
                {rfp.description}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-gray-900">
                المتطلبات
              </h2>
              <ul className="space-y-2">
                {rfp.requirements.map((req, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-gray-600">
                    <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
                      {i + 1}
                    </span>
                    {req}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-gray-900">
                المخرجات المطلوبة
              </h2>
              <ul className="space-y-2">
                {rfp.deliverables.map((del, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-gray-600">
                    <span className="mt-0.5 text-primary-500">◆</span>
                    {del}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-gray-900">
                معايير التقييم
              </h2>
              <div className="space-y-3">
                {rfp.evaluationCriteria.map((ec, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">{ec.criterion}</span>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-32 overflow-hidden rounded-full bg-gray-200">
                        <div
                          className="h-full rounded-full bg-primary-500"
                          style={{ width: `${ec.weight}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-gray-700 w-10 text-left">
                        {ec.weight}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {estimate && <DetailedEstimatePanel estimate={estimate} onRequestAI={handleAIEstimate} loadingAI={loadingAI} />}

            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-gray-900">
                معلومات عامة
              </h2>
              <dl className="space-y-4">
                <InfoItem label="رقم المرجع" value={rfp.referenceNumber} />
                <InfoItem label="الجهة" value={rfp.entity} />
                <InfoItem label="الميزانية التقديرية" value={rfp.budget} />
                <InfoItem
                  label="تاريخ النشر"
                  value={new Date(rfp.publishDate).toLocaleDateString('ar-SA')}
                />
                <InfoItem
                  label="الموعد النهائي"
                  value={new Date(rfp.deadline).toLocaleDateString('ar-SA')}
                />
                <InfoItem label="الفئة" value={rfp.category} />
              </dl>
            </div>

            <div className="rounded-xl border border-primary-200 bg-primary-50 p-6">
              <h3 className="font-bold text-primary-900 mb-2">
                هل تريد التقدم لهذا العرض؟
              </h3>
              <p className="text-sm text-primary-700 mb-4">
                أنشئ مقترحاً واستخدم الذكاء الاصطناعي لتوليد مسودة احترافية.
              </p>
              <button
                type="button"
                onClick={handleCreateProposal}
                disabled={creating || rfp.status === 'closed'}
                className="w-full rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
              >
                {creating ? 'جاري الإنشاء...' : 'إنشاء مقترح الآن'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
