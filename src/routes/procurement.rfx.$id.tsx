import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '~/components/PlaceholderPage'

export const Route = createFileRoute('/procurement/rfx/$id')({
  component: ProcurementRfxDetail,
})

function ProcurementRfxDetail() {
  const { id } = Route.useParams()
  return <PlaceholderPage title="تفاصيل طلب العرض" icon="📨" breadcrumbLabel={`RFx #${id}`} />
}
