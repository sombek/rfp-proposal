import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '~/components/PlaceholderPage'

export const Route = createFileRoute('/procurement/contracts/')({
  component: () => <PlaceholderPage title="العقود" icon="📝" />,
})
