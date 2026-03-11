import { createFileRoute, Link } from '@tanstack/react-router'
import { AppLayout } from '~/components/AppLayout'
import { fetchRfps } from '~/server/rfps'

export const Route = createFileRoute('/rfps/')({
  loader: () => fetchRfps(),
  component: RfpsPage,
})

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
              className="group block rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:border-primary-200 hover:shadow-md"
            >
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
            </Link>
          ))}
        </div>
      </div>
    </AppLayout>
  )
}
