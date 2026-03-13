import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '~/components/PlaceholderPage'

export const Route = createFileRoute('/procurement/evaluation/$id')({
  component: ProcurementEvaluationDetail,
})

function ProcurementEvaluationDetail() {
  const { id } = Route.useParams()
  return <PlaceholderPage title="تفاصيل تقييم العرض" icon="⚖️" breadcrumbLabel={`تقييم #${id}`} />
}
