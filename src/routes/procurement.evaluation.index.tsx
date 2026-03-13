import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '~/components/PlaceholderPage'

export const Route = createFileRoute('/procurement/evaluation/')({
  component: () => <PlaceholderPage title="تقييم العروض" icon="⚖️" />,
})
