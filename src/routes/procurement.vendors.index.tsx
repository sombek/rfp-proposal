import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '~/components/PlaceholderPage'

export const Route = createFileRoute('/procurement/vendors/')({
  component: () => <PlaceholderPage title="الموردون" icon="🏢" />,
})
