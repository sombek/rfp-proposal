import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '~/components/PlaceholderPage'

export const Route = createFileRoute('/procurement/vendors/$id')({
  component: ProcurementVendorDetail,
})

function ProcurementVendorDetail() {
  const { id } = Route.useParams()
  return <PlaceholderPage title="تفاصيل المورد" icon="🏢" breadcrumbLabel={`مورد #${id}`} />
}
