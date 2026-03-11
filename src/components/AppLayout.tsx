import { Link, useLocation } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import '~/styles/app.css'

const navItems = [
  { path: '/dashboard', label: 'لوحة التحكم', icon: '📊' },
  { path: '/rfps', label: 'طلبات العروض', icon: '📋' },
  { path: '/proposals', label: 'المقترحات', icon: '📝' },
  { path: '/company', label: 'بيانات الشركة', icon: '🏢' },
  { path: '/workflow-config', label: 'إعدادات سير العمل', icon: '⚙️' },
]

export function AppLayout({ children }: { children: ReactNode }) {
  const location = useLocation()

  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="fixed right-0 top-0 z-40 flex h-screen w-64 flex-col border-l border-gray-200 bg-white shadow-sm">
        <div className="flex h-16 items-center gap-3 border-b border-gray-200 px-6">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-600 text-white font-bold text-base">
              ع
            </div>
            <span className="text-lg font-bold text-gray-900">نظام العروض</span>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path ||
                (item.path !== '/dashboard' && location.pathname.startsWith(item.path))
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    <span className="text-lg">{item.icon}</span>
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-primary-700 font-bold text-sm">
              أ
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">أحمد المطيري</p>
              <p className="text-xs text-gray-500">مدير المقترحات</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="mr-64 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center border-b border-gray-200 bg-white/80 px-8 backdrop-blur-sm">
          <div className="flex w-full items-center justify-between">
            <div />
            <Link
              to="/"
              className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              الصفحة الرئيسية
            </Link>
          </div>
        </header>
        <div className="p-8">{children}</div>
      </main>
    </div>
  )
}
