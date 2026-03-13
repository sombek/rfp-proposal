import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '~/components/PlaceholderPage'

export const Route = createFileRoute('/procurement/rfx/')({
  component: () => <PlaceholderPage title="طلبات العروض — RFx" icon="📨" />,
})
