import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '~/components/PlaceholderPage'

export const Route = createFileRoute('/procurement/contracts/$id')({
  component: ProcurementContractDetail,
})

function ProcurementContractDetail() {
  const { id } = Route.useParams()
  return <PlaceholderPage title="تفاصيل العقد" icon="📝" breadcrumbLabel={`عقد #${id}`} />
}
