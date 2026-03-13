import { Link } from '@tanstack/react-router'
import { AppLayout } from './AppLayout'

interface PlaceholderPageProps {
  title: string
  icon: string
  breadcrumbLabel?: string
}

export function PlaceholderPage({ title, icon, breadcrumbLabel }: PlaceholderPageProps) {
  return (
    <AppLayout>
      <div className="space-y-8">
        <nav className="flex items-center gap-2 text-sm text-gray-500">
          <Link
            to="/procurement/dashboard"
            className="hover:text-primary-600 transition-colors"
          >
            إدارة المشتريات
          </Link>
          <span>‹</span>
          <span className="text-gray-900 font-medium">{breadcrumbLabel ?? title}</span>
        </nav>

        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white py-24 shadow-sm">
          <span className="text-7xl">{icon}</span>
          <h1 className="mt-6 text-2xl font-bold text-gray-900">{title}</h1>
          <p className="mt-3 text-base text-gray-500">
            قيد الإنشاء — المرحلة التالية
          </p>
        </div>
      </div>
    </AppLayout>
  )
}
