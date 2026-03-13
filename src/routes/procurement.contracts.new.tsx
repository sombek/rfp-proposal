import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '~/components/PlaceholderPage'

export const Route = createFileRoute('/procurement/contracts/new')({
  component: () => (
    <PlaceholderPage title="عقد جديد" icon="📝" breadcrumbLabel="عقد جديد" />
  ),
})
