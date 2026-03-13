import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '~/components/PlaceholderPage'

export const Route = createFileRoute('/procurement/settings')({
  component: () => <PlaceholderPage title="الإعدادات" icon="⚙️" />,
})
