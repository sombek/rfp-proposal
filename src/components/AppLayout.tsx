import { Link, useLocation } from '@tanstack/react-router'
import { type ReactNode, useState, useEffect, useCallback } from 'react'
import '~/styles/app.css'
import { fetchNotifications, markNotificationsRead, getHighMatchCount } from '~/server/tenders'
import type { TenderNotification } from '~/lib/types'
import { procurementApprovals } from '~/lib/procurement-data'

const proposalNavItems = [
  { path: '/tenders', label: 'سوق المناقصات', icon: '🏪', hasDynamicBadge: true },
  { path: '/dashboard', label: 'لوحة التحكم', icon: '📊' },
  { path: '/executive-kpis', label: 'المؤشرات التنفيذية', icon: '📈' },
  { path: '/rfps', label: 'طلبات العروض', icon: '📋' },
  { path: '/proposals', label: 'المقترحات', icon: '📝' },
  { path: '/escalations', label: 'التصعيدات', icon: '🔔', badge: true },
  { path: '/company', label: 'بيانات الشركة', icon: '🏢' },
  { path: '/workflow-config', label: 'إعدادات سير العمل', icon: '⚙️' },
]

const pendingApprovalCount = procurementApprovals.filter(a => a.status === 'pending').length

const procurementNavItems = [
  { path: '/procurement/dashboard', label: 'لوحة التحكم', icon: '📊' },
  { path: '/procurement/requests', label: 'طلبات الشراء', icon: '📋' },
  { path: '/procurement/rfx', label: 'طلبات العروض — RFx', icon: '📨' },
  { path: '/procurement/evaluation', label: 'تقييم العروض', icon: '⚖️' },
  { path: '/procurement/contracts', label: 'العقود', icon: '📝' },
  { path: '/procurement/approvals', label: 'الموافقات', icon: '✅', approvalBadge: pendingApprovalCount },
  { path: '/procurement/vendors', label: 'الموردون', icon: '🏢' },
  { path: '/procurement/reports', label: 'التقارير', icon: '📈' },
  { path: '/procurement/settings', label: 'الإعدادات', icon: '⚙️' },
]

function NotificationBell() {
  const [notifications, setNotifications] = useState<TenderNotification[]>([])
  const [isOpen, setIsOpen] = useState(false)

  const load = useCallback(async () => {
    try {
      const data = await fetchNotifications()
      setNotifications(data)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { load() }, [load])

  const unreadCount = notifications.filter((n) => !n.isRead).length

  const handleMarkAllRead = async () => {
    const updated = await markNotificationsRead()
    setNotifications(updated)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -left-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 top-full z-50 mt-2 w-96 rounded-xl border border-gray-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <h3 className="text-sm font-bold text-gray-900">الإشعارات</h3>
              {unreadCount > 0 && (
                <button onClick={handleMarkAllRead} className="text-xs text-primary-600 hover:text-primary-700">
                  تعيين الكل كمقروء
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.length > 0 ? (
                notifications.map((notif) => (
                  <Link
                    key={notif.id}
                    to="/tender/$tenderId"
                    params={{ tenderId: notif.tenderId }}
                    onClick={() => setIsOpen(false)}
                    className={`block border-b border-gray-50 px-4 py-3 text-sm transition-colors hover:bg-gray-50 ${!notif.isRead ? 'bg-primary-50/50' : ''}`}
                  >
                    <p className={`leading-relaxed ${!notif.isRead ? 'font-medium text-gray-900' : 'text-gray-600'}`}>
                      {notif.message}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">
                      {new Date(notif.createdAt).toLocaleDateString('ar-SA', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </Link>
                ))
              ) : (
                <div className="py-8 text-center text-sm text-gray-400">لا توجد إشعارات</div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function ApprovalBell() {
  const [isOpen, setIsOpen] = useState(false)
  const pending = procurementApprovals.filter(a => a.status === 'pending')
  const top5 = pending.slice(0, 5)
  const entityTypeLabel = (t: string) => t === 'purchase_request' ? 'طلب شراء' : t === 'rfx' ? 'RFx' : 'عقد'

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative rounded-lg p-2 text-gray-500 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
      >
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        {pending.length > 0 && (
          <span className="absolute -top-0.5 -left-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {pending.length}
          </span>
        )}
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 top-full z-50 mt-2 w-96 rounded-xl border border-gray-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <h3 className="text-sm font-bold text-gray-900">الموافقات المعلّقة</h3>
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">{pending.length}</span>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {top5.map(a => (
                <Link
                  key={a.id}
                  to="/procurement/approvals"
                  onClick={() => setIsOpen(false)}
                  className="block border-b border-gray-50 px-4 py-3 text-sm transition-colors hover:bg-emerald-50/50"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">{entityTypeLabel(a.entityType)}</span>
                    <span className="font-medium text-gray-900">{a.entityRef}</span>
                  </div>
                  <p className="mt-1 text-gray-600 truncate">{a.entityTitle}</p>
                  <p className="mt-1 text-[11px] text-gray-400">{a.amount.toLocaleString('ar-SA')} ر.س</p>
                </Link>
              ))}
            </div>
            <div className="border-t border-gray-100 p-2">
              <Link
                to="/procurement/approvals"
                onClick={() => setIsOpen(false)}
                className="block w-full rounded-lg py-2 text-center text-sm font-medium text-emerald-600 hover:bg-emerald-50 transition-colors"
              >
                عرض الكل
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export function AppLayout({ children }: { children: ReactNode }) {
  const location = useLocation()
  const [highMatchCount, setHighMatchCount] = useState(0)

  const isProcurement = location.pathname.startsWith('/procurement')

  useEffect(() => {
    if (!isProcurement) {
      getHighMatchCount().then(setHighMatchCount).catch(() => {})
    }
  }, [isProcurement])

  const navItems = isProcurement ? procurementNavItems : proposalNavItems
  const systemTitle = isProcurement ? 'إدارة المشتريات' : 'إدارة العروض'
  const accentColor = isProcurement ? 'emerald' : 'primary'
  const homeLink = isProcurement ? '/procurement/dashboard' : '/dashboard'
  const switchLabel = isProcurement ? '← الانتقال لنظام العروض' : '← الانتقال لنظام المشتريات'
  const switchLink = isProcurement ? '/dashboard' : '/procurement/dashboard'

  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="fixed right-0 top-0 z-40 flex h-screen w-64 flex-col border-l border-gray-200 bg-white shadow-sm">
        {/* Accent top bar */}
        <div className={`h-1 ${isProcurement ? 'bg-emerald-600' : 'bg-primary-600'}`} />

        <div className="flex h-16 items-center gap-3 border-b border-gray-200 px-6">
          <Link to={homeLink as any} className="flex items-center gap-3">
            <div className={`flex h-9 w-9 items-center justify-center rounded-lg text-white font-bold text-base ${isProcurement ? 'bg-emerald-600' : 'bg-primary-600'}`}>
              {isProcurement ? 'م' : 'ع'}
            </div>
            <span className="text-lg font-bold text-gray-900">{systemTitle}</span>
          </Link>
          <Link
            to="/"
            className="mr-auto rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            title="الصفحة الرئيسية"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto p-4">
          <div>
            <p className={`mb-2 px-4 text-[11px] font-semibold uppercase tracking-wider ${isProcurement ? 'text-emerald-500' : 'text-gray-400'}`}>
              {systemTitle}
            </p>
            <ul className="space-y-1">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path ||
                  (item.path !== '/dashboard' && item.path !== '/procurement/dashboard' && location.pathname.startsWith(item.path))
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      className={`flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? isProcurement
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-primary-50 text-primary-700'
                          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                      }`}
                    >
                      <span className="text-lg">{item.icon}</span>
                      <span className="flex-1">{item.label}</span>
                      {'hasDynamicBadge' in item && item.hasDynamicBadge && highMatchCount > 0 && (
                        <span className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-green-500 px-1.5 text-[10px] font-bold text-white">
                          {highMatchCount}
                        </span>
                      )}
                      {'badge' in item && item.badge && !('hasDynamicBadge' in item) && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                          !
                        </span>
                      )}
                      {'approvalBadge' in item && (item as any).approvalBadge > 0 && (
                        <span className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                          {(item as any).approvalBadge}
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </nav>

        {/* Cross-system navigation */}
        <div className="border-t border-gray-200 px-4 py-3">
          <Link
            to={switchLink as any}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium transition-colors ${
              isProcurement
                ? 'text-primary-600 hover:bg-primary-50'
                : 'text-emerald-600 hover:bg-emerald-50'
            }`}
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
            {switchLabel}
          </Link>
        </div>

        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-3">
            <div className={`flex h-8 w-8 items-center justify-center rounded-full font-bold text-sm ${isProcurement ? 'bg-emerald-100 text-emerald-700' : 'bg-primary-100 text-primary-700'}`}>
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
        <header className={`sticky top-0 z-30 flex h-16 items-center border-b border-gray-200 bg-white/80 px-8 backdrop-blur-sm`}>
          <div className={`absolute top-0 right-0 left-0 h-0.5 ${isProcurement ? 'bg-emerald-500' : 'bg-primary-500'}`} />
          <div className="flex w-full items-center justify-between">
            <div className="flex items-center gap-2">
              <NotificationBell />
              {isProcurement && <ApprovalBell />}
            </div>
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
