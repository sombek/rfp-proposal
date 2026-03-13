import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '~/components/PlaceholderPage'

export const Route = createFileRoute('/procurement/approvals')({
  component: () => <PlaceholderPage title="الموافقات" icon="✅" />,
})
