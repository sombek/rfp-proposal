import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { fetchRfpById } from '~/server/rfps'
import { createProposal } from '~/server/proposals'

export const Route = createFileRoute('/rfp/$rfpId')({
  loader: ({ params }) => fetchRfpById({ data: { id: params.rfpId } }),
  component: RfpDetailPage,
})

function RfpDetailPage() {
  const rfp = Route.useLoaderData()
  const router = useRouter()
  const [creating, setCreating] = useState(false)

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
          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
            >
              طباعة
            </button>
            <button
              type="button"
              onClick={handleCreateProposal}
              disabled={creating || rfp.status === 'closed'}
              className="rounded-lg bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-primary-700 disabled:opacity-50 transition-colors"
            >
              {creating ? 'جاري الإنشاء...' : 'إنشاء مقترح'}
            </button>
          </div>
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

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-gray-400">{label}</dt>
      <dd className="mt-0.5 text-sm text-gray-900">{value}</dd>
    </div>
  )
}
