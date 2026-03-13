import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { procurementUsers } from '~/lib/procurement-data'

export const Route = createFileRoute('/procurement/settings')({
  component: SettingsPage,
})

type Tab = 'policies' | 'templates' | 'classifications' | 'users'

interface AuthorityRow {
  role: string
  approvalLimit: string
  endorsementLimit: string
}

interface CategoryNode {
  name: string
  children: string[]
}

const tabs: { id: Tab; label: string }[] = [
  { id: 'policies', label: 'السياسات' },
  { id: 'templates', label: 'القوالب' },
  { id: 'classifications', label: 'التصنيفات' },
  { id: 'users', label: 'المستخدمون والصلاحيات' },
]

const initialAuthority: AuthorityRow[] = [
  { role: 'مدير القسم', approvalLimit: '50,000', endorsementLimit: '—' },
  { role: 'مدير المشتريات', approvalLimit: '500,000', endorsementLimit: '100,000' },
  { role: 'المدير المالي', approvalLimit: '2,000,000', endorsementLimit: '500,000' },
  { role: 'المدير العام', approvalLimit: '5,000,000', endorsementLimit: '2,000,000' },
  { role: 'مجلس الإدارة', approvalLimit: 'غير محدود', endorsementLimit: '5,000,000' },
]

const routingRules = [
  'إذا القيمة > 500,000 AND النوع = مشروع → يتطلب موافقة القانونية',
  'إذا القيمة > 2,000,000 → يتطلب موافقة المدير العام',
  'إذا النوع = تجديد عقد AND القيمة لم تتغير → مسار موافقة مختصر',
  'إذا الأولوية = طارئة → إشعار فوري لجميع الموافقين',
  'إذا المورد غير مؤهل مسبقاً → يتطلب تأهيل قبل التعاقد',
]

const specTemplates = [
  { name: 'كراسة شروط منافسة عامة', type: 'منافسة عامة', date: '2024-01-15' },
  { name: 'كراسة شروط منافسة محدودة', type: 'منافسة محدودة', date: '2024-02-20' },
  { name: 'كراسة شروط شراء مباشر', type: 'شراء مباشر', date: '2024-03-01' },
]

const contractTemplates = [
  { name: 'عقد توريد معدات', type: 'توريد', date: '2024-01-10' },
  { name: 'عقد خدمات استشارية', type: 'خدمات', date: '2024-02-05' },
  { name: 'اتفاقية إطارية', type: 'إطارية', date: '2024-03-08' },
]

const initialCategories: CategoryNode[] = [
  { name: 'تقنية المعلومات', children: ['أجهزة', 'برمجيات', 'خدمات سحابية', 'استشارات تقنية'] },
  { name: 'الخدمات المهنية', children: ['استشارات إدارية', 'خدمات قانونية', 'تدريب'] },
  { name: 'التوريدات', children: ['مستلزمات مكتبية', 'أثاث', 'معدات'] },
  { name: 'الصيانة والتشغيل', children: ['صيانة مباني', 'صيانة أنظمة', 'نظافة وأمن'] },
]

const roleDescriptions = [
  { role: 'طالب شراء', permissions: 'إنشاء طلبات شراء، متابعة الحالة' },
  { role: 'مشتري', permissions: 'إدارة RFx، تقييم العروض، إعداد العقود' },
  { role: 'موافِق', permissions: 'مراجعة وموافقة الطلبات' },
  { role: 'قانوني', permissions: 'مراجعة العقود والكراسات' },
  { role: 'مالي', permissions: 'مراجعة مالية، اعتماد الميزانيات' },
  { role: 'مدير', permissions: 'صلاحيات كاملة + إدارة المستخدمين' },
]

// --- Tab Components ---

function PoliciesTab() {
  const [authority, setAuthority] = useState<AuthorityRow[]>(initialAuthority)
  const [saved, setSaved] = useState(false)

  const updateCell = (index: number, field: 'approvalLimit' | 'endorsementLimit', value: string) => {
    setSaved(false)
    setAuthority((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)))
  }

  return (
    <div className="space-y-8">
      {/* Financial authority limits */}
      <section>
        <h3 className="text-lg font-bold text-gray-900 mb-1">حدود الصلاحيات المالية</h3>
        <p className="text-sm text-gray-500 mb-4">تحديد حدود الموافقة والاعتماد لكل دور وظيفي</p>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">الدور</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">حد الموافقة</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">حد الاعتماد</th>
              </tr>
            </thead>
            <tbody>
              {authority.map((row, i) => (
                <tr key={row.role} className="border-t border-gray-100">
                  <td className="px-4 py-3 font-medium text-gray-900">{row.role}</td>
                  <td className="px-4 py-2">
                    <input
                      type="text"
                      value={row.approvalLimit}
                      onChange={(e) => updateCell(i, 'approvalLimit', e.target.value)}
                      className="input-field text-center"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="text"
                      value={row.endorsementLimit}
                      onChange={(e) => updateCell(i, 'endorsementLimit', e.target.value)}
                      className="input-field text-center"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={() => setSaved(true)}
            className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
          >
            حفظ التغييرات
          </button>
          {saved && (
            <span className="text-sm text-emerald-600 font-medium">تم الحفظ بنجاح ✓</span>
          )}
        </div>
      </section>

      {/* Routing rules */}
      <section>
        <h3 className="text-lg font-bold text-gray-900 mb-1">قواعد التوجيه</h3>
        <p className="text-sm text-gray-500 mb-4">القواعد المطبقة على مسارات الموافقة تلقائياً</p>

        <div className="space-y-2">
          {routingRules.map((rule, i) => (
            <div
              key={i}
              className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                {i + 1}
              </span>
              <p className="text-sm text-gray-800 leading-relaxed font-mono" dir="rtl">
                {rule}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-gray-400 italic">
          {/* TODO: Build no-code rule editor */}
          قريباً: محرر قواعد بدون كود لإنشاء وتعديل القواعد بصرياً
        </p>
      </section>
    </div>
  )
}

function TemplatesTab() {
  const renderTemplateTable = (
    title: string,
    templates: { name: string; type: string; date: string }[],
  ) => (
    <section>
      <h3 className="text-lg font-bold text-gray-900 mb-4">{title}</h3>
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">اسم القالب</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">النوع</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">آخر تحديث</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {templates.map((t) => (
              <tr key={t.name} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{t.name}</td>
                <td className="px-4 py-3">
                  <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    {t.type}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500">
                  {new Date(t.date).toLocaleDateString('ar-SA')}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                      معاينة
                    </button>
                    <button className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition-colors">
                      تعديل
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )

  return (
    <div className="space-y-8">
      {renderTemplateTable('قوالب كراسات الشروط', specTemplates)}
      {renderTemplateTable('قوالب العقود', contractTemplates)}
    </div>
  )
}

function ClassificationsTab() {
  const [categories, setCategories] = useState<CategoryNode[]>(initialCategories)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [editingCategory, setEditingCategory] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [newChildInputs, setNewChildInputs] = useState<Record<string, string>>({})
  const [showNewChild, setShowNewChild] = useState<Record<string, boolean>>({})
  const [newCategoryName, setNewCategoryName] = useState('')
  const [showNewCategory, setShowNewCategory] = useState(false)

  const toggle = (name: string) => {
    setExpanded((prev) => ({ ...prev, [name]: !prev[name] }))
  }

  const startEditCategory = (name: string) => {
    setEditingCategory(name)
    setEditValue(name)
  }

  const saveEditCategory = (oldName: string) => {
    if (editValue.trim() && editValue !== oldName) {
      setCategories((prev) =>
        prev.map((c) => (c.name === oldName ? { ...c, name: editValue.trim() } : c)),
      )
      setExpanded((prev) => {
        const next = { ...prev }
        if (oldName in next) {
          next[editValue.trim()] = next[oldName]
          delete next[oldName]
        }
        return next
      })
    }
    setEditingCategory(null)
  }

  const deleteCategory = (name: string) => {
    setCategories((prev) => prev.filter((c) => c.name !== name))
  }

  const deleteChild = (catName: string, child: string) => {
    setCategories((prev) =>
      prev.map((c) => (c.name === catName ? { ...c, children: c.children.filter((ch) => ch !== child) } : c)),
    )
  }

  const addChild = (catName: string) => {
    const val = (newChildInputs[catName] || '').trim()
    if (!val) return
    setCategories((prev) =>
      prev.map((c) => (c.name === catName ? { ...c, children: [...c.children, val] } : c)),
    )
    setNewChildInputs((prev) => ({ ...prev, [catName]: '' }))
    setShowNewChild((prev) => ({ ...prev, [catName]: false }))
  }

  const addCategory = () => {
    const val = newCategoryName.trim()
    if (!val) return
    setCategories((prev) => [...prev, { name: val, children: [] }])
    setNewCategoryName('')
    setShowNewCategory(false)
    setExpanded((prev) => ({ ...prev, [val]: true }))
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900">شجرة التصنيفات</h3>
          <p className="text-sm text-gray-500 mt-1">تنظيم تصنيفات المشتريات بشكل هرمي</p>
        </div>
        <button
          onClick={() => setShowNewCategory(true)}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
        >
          + إضافة تصنيف رئيسي
        </button>
      </div>

      {showNewCategory && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addCategory()}
            placeholder="اسم التصنيف الجديد..."
            className="input-field flex-1"
            autoFocus
          />
          <button
            onClick={addCategory}
            className="rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            إضافة
          </button>
          <button
            onClick={() => { setShowNewCategory(false); setNewCategoryName('') }}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
          >
            إلغاء
          </button>
        </div>
      )}

      <div className="space-y-2">
        {categories.map((cat) => {
          const isExpanded = expanded[cat.name]
          const isEditing = editingCategory === cat.name
          return (
            <div key={cat.name} className="rounded-xl border border-gray-200 bg-white overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-3">
                <button
                  onClick={() => toggle(cat.name)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                >
                  <svg
                    className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-90' : 'rotate-180'}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                {isEditing ? (
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={() => saveEditCategory(cat.name)}
                    onKeyDown={(e) => e.key === 'Enter' && saveEditCategory(cat.name)}
                    className="input-field flex-1"
                    autoFocus
                  />
                ) : (
                  <span className="flex-1 text-sm font-bold text-gray-900">{cat.name}</span>
                )}

                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
                  {cat.children.length}
                </span>

                <div className="flex gap-1">
                  <button
                    onClick={() => startEditCategory(cat.name)}
                    className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                    title="تعديل"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => deleteCategory(cat.name)}
                    className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                    title="حذف"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-gray-100 bg-gray-50/50 px-4 py-2">
                  <ul className="space-y-1">
                    {cat.children.map((child) => (
                      <li key={child} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-white transition-colors group">
                        <span className="text-gray-300">├──</span>
                        <span className="flex-1 text-sm text-gray-700">{child}</span>
                        <button
                          onClick={() => deleteChild(cat.name, child)}
                          className="rounded-md p-1 text-gray-300 opacity-0 group-hover:opacity-100 hover:bg-red-50 hover:text-red-500 transition-all"
                          title="حذف"
                        >
                          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </li>
                    ))}
                  </ul>

                  {showNewChild[cat.name] ? (
                    <div className="mt-2 flex items-center gap-2 px-3">
                      <span className="text-gray-300">├──</span>
                      <input
                        type="text"
                        value={newChildInputs[cat.name] || ''}
                        onChange={(e) => setNewChildInputs((prev) => ({ ...prev, [cat.name]: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Enter' && addChild(cat.name)}
                        placeholder="اسم التصنيف الفرعي..."
                        className="input-field flex-1 text-sm"
                        autoFocus
                      />
                      <button
                        onClick={() => addChild(cat.name)}
                        className="rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
                      >
                        إضافة
                      </button>
                      <button
                        onClick={() => setShowNewChild((prev) => ({ ...prev, [cat.name]: false }))}
                        className="rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-500 hover:bg-gray-50 transition-colors"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setShowNewChild((prev) => ({ ...prev, [cat.name]: true }))
                      }}
                      className="mt-2 mr-3 flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-emerald-600 hover:bg-emerald-50 transition-colors"
                    >
                      <span>+</span> إضافة تصنيف فرعي
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function UsersTab() {
  const usersWithStatus = procurementUsers.map((u) => ({
    ...u,
    status: u.id === 'pu-4' ? ('suspended' as const) : ('active' as const),
  }))

  return (
    <div className="space-y-8">
      {/* Users table */}
      <section>
        <h3 className="text-lg font-bold text-gray-900 mb-1">المستخدمون</h3>
        <p className="text-sm text-gray-500 mb-4">قائمة مستخدمي نظام المشتريات وأدوارهم</p>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">الاسم</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">البريد</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">الدور</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">القسم</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {usersWithStatus.map((user) => (
                <tr key={user.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-700">
                        {user.avatar}
                      </div>
                      <span className="font-medium text-gray-900">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs" dir="ltr">{user.email}</td>
                  <td className="px-4 py-3">
                    <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      {user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{user.department}</td>
                  <td className="px-4 py-3">
                    {user.status === 'active' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                        نشط
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                        معلّق
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Role descriptions */}
      <section>
        <h3 className="text-lg font-bold text-gray-900 mb-1">وصف الأدوار والصلاحيات</h3>
        <p className="text-sm text-gray-500 mb-4">الصلاحيات المتاحة لكل دور في النظام</p>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 w-40">الدور</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600">الصلاحيات</th>
              </tr>
            </thead>
            <tbody>
              {roleDescriptions.map((rd) => (
                <tr key={rd.role} className="border-t border-gray-100">
                  <td className="px-4 py-3 font-semibold text-gray-900">{rd.role}</td>
                  <td className="px-4 py-3 text-gray-600">{rd.permissions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

// --- Main Page ---

function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('policies')

  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">الإعدادات</h1>
          <p className="mt-1 text-sm text-gray-500">
            إدارة سياسات المشتريات والقوالب والتصنيفات والمستخدمين
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex gap-1 rounded-lg bg-gray-100 p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors ${
                activeTab === t.id
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === 'policies' && <PoliciesTab />}
        {activeTab === 'templates' && <TemplatesTab />}
        {activeTab === 'classifications' && <ClassificationsTab />}
        {activeTab === 'users' && <UsersTab />}
      </div>
    </AppLayout>
  )
}
