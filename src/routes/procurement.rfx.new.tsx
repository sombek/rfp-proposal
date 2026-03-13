import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '~/components/PlaceholderPage'

export const Route = createFileRoute('/procurement/rfx/new')({
  component: () => (
    <PlaceholderPage title="طلب عرض جديد — RFx" icon="📨" breadcrumbLabel="طلب عرض جديد" />
  ),
})
