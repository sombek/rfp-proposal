import { createFileRoute, Link } from '@tanstack/react-router'
import { AppLayout } from '~/components/AppLayout'
import { fetchRfpsWithEstimates } from '~/server/rfps'
import type { RfpTimeEstimate, EstimateDifficulty } from '~/lib/types'

export const Route = createFileRoute('/rfps/')({
  loader: () => fetchRfpsWithEstimates(),
  component: RfpsPage,
})

const difficultyConfig: Record<
  EstimateDifficulty,
  { label: string; color: string; bgColor: string; borderColor: string; icon: string }
> = {
  easy: { label: 'سهلة', color: 'text-green-700', bgColor: 'bg-green-50', borderColor: 'border-green-200', icon: '⚡' },
  medium: { label: 'متوسطة', color: 'text-yellow-700', bgColor: 'bg-yellow-50', borderColor: 'border-yellow-200', icon: '⏱️' },
  hard: { label: 'صعبة', color: 'text-orange-700', bgColor: 'bg-orange-50', borderColor: 'border-orange-200', icon: '🔧' },
  complex: { label: 'معقدة', color: 'text-red-700', bgColor: 'bg-red-50', borderColor: 'border-red-200', icon: '🏗️' },
}

function RfpsPage() {
  const rfps = Route.useLoaderData()

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            طلبات العروض من الجهات الحكومية
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            تصفح طلبات العروض المتاحة من مختلف الجهات الحكومية
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rfps.map((rfp) => (
            <Link
              key={rfp.id}
              to="/rfp/$rfpId"
              params={{ rfpId: rfp.id }}
              className="group block rounded-xl border border-gray-200 bg-white shadow-sm transition-all hover:border-primary-200 hover:shadow-md"
            >
              <div className="p-6 pb-0">
                <div className="flex items-start justify-between mb-3">
                  <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                    {rfp.category}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                      rfp.status === 'open'
                        ? 'bg-green-50 text-green-700 border-green-200'
                        : 'bg-gray-100 text-gray-600 border-gray-200'
                    }`}
                  >
                    {rfp.status === 'open' ? 'مفتوح' : 'مغلق'}
                  </span>
                </div>

                <h3 className="text-base font-bold text-gray-900 group-hover:text-primary-700 transition-colors">
                  {rfp.title}
                </h3>
                <p className="mt-1 text-sm text-primary-600 font-medium">
                  {rfp.entity}
                </p>
                <p className="mt-2 text-sm text-gray-500 line-clamp-2">
                  {rfp.description}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
                  <div className="text-xs text-gray-400">
                    <span>الميزانية: </span>
                    <span className="font-medium text-gray-600">{rfp.budget}</span>
                  </div>
                  <div className="text-xs text-gray-400">
                    <span>الموعد: </span>
                    <span className="font-medium text-gray-600">
                      {new Date(rfp.deadline).toLocaleDateString('ar-SA')}
                    </span>
                  </div>
                </div>

                <div className="mt-3 text-xs text-gray-400">
                  رقم المرجع: {rfp.referenceNumber}
                </div>
              </div>

              <TimeEstimateCard estimate={rfp.timeEstimate} />
            </Link>
          ))}
        </div>
      </div>
    </AppLayout>
  )
}

function TimeEstimateCard({ estimate }: { estimate: RfpTimeEstimate }) {
  const config = difficultyConfig[estimate.difficulty]
  const positiveCount = estimate.factors.filter((f) => f.impact === 'positive').length
  const negativeCount = estimate.factors.filter((f) => f.impact === 'negative').length

  return (
    <div className={`m-3 rounded-lg border ${config.borderColor} ${config.bgColor} p-3`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <span className="text-base">{config.icon}</span>
          <span className={`text-xs font-bold ${config.color}`}>
            الوقت التقديري للدراسة
          </span>
        </div>
        <span className={`inline-flex items-center rounded-full border ${config.borderColor} px-2 py-0.5 text-[10px] font-bold ${config.color} ${config.bgColor}`}>
          {config.label}
        </span>
      </div>

      <div className="flex items-baseline gap-1 mb-2">
        <span className={`text-2xl font-bold ${config.color}`}>
          {estimate.totalDays}
        </span>
        <span className={`text-xs ${config.color}`}>يوم عمل</span>
      </div>

      <div className="flex items-center gap-3 text-[11px]">
        {positiveCount > 0 && (
          <span className="flex items-center gap-0.5 text-green-600">
            <span>✓</span> {positiveCount} نقاط قوة
          </span>
        )}
        {negativeCount > 0 && (
          <span className="flex items-center gap-0.5 text-red-600">
            <span>!</span> {negativeCount} تحديات
          </span>
        )}
      </div>

      <div className="mt-2 space-y-1">
        {estimate.factors
          .filter((f) => f.impact === 'negative')
          .slice(0, 2)
          .map((factor, i) => (
            <p key={i} className="text-[11px] text-gray-600 leading-relaxed flex items-start gap-1">
              <span className="text-orange-500 mt-px shrink-0">●</span>
              <span className="line-clamp-1">{factor.description}</span>
            </p>
          ))}
        {estimate.factors
          .filter((f) => f.impact === 'positive')
          .slice(0, 1)
          .map((factor, i) => (
            <p key={`p-${i}`} className="text-[11px] text-gray-600 leading-relaxed flex items-start gap-1">
              <span className="text-green-500 mt-px shrink-0">●</span>
              <span className="line-clamp-1">{factor.description}</span>
            </p>
          ))}
      </div>
    </div>
  )
}
