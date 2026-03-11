import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { fetchCompany, updateCompany, companyChatAI } from '~/server/company'
import type { CompanyProfile, PreviousProject } from '~/lib/types'

export const Route = createFileRoute('/company')({
  loader: () => fetchCompany(),
  component: CompanyPage,
})

function CompanyPage() {
  const initialData = Route.useLoaderData()
  const router = useRouter()
  const [form, setForm] = useState<CompanyProfile>(initialData)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [chatMessages, setChatMessages] = useState<
    { role: 'user' | 'assistant'; content: string }[]
  >([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'form' | 'chat'>('form')

  const handleSave = async () => {
    setSaving(true)
    await updateCompany({ data: form })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleChat = async () => {
    if (!chatInput.trim()) return
    const userMsg = chatInput.trim()
    setChatMessages((prev) => [...prev, { role: 'user', content: userMsg }])
    setChatInput('')
    setChatLoading(true)

    try {
      const result = await companyChatAI({ data: { message: userMsg } })
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', content: result.response },
      ])

      try {
        const parsed = JSON.parse(result.response)
        if (parsed.name) {
          setForm((prev) => ({ ...prev, ...parsed }))
        }
      } catch {
        // Response was plain text, not JSON
      }
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'عذراً، حدث خطأ. يرجى المحاولة مرة أخرى.' },
      ])
    }
    setChatLoading(false)
  }

  const updateCapability = (index: number, value: string) => {
    const updated = [...form.capabilities]
    updated[index] = value
    setForm({ ...form, capabilities: updated })
  }

  const addCapability = () => {
    setForm({ ...form, capabilities: [...form.capabilities, ''] })
  }

  const removeCapability = (index: number) => {
    setForm({
      ...form,
      capabilities: form.capabilities.filter((_, i) => i !== index),
    })
  }

  const updateCertification = (index: number, value: string) => {
    const updated = [...form.certifications]
    updated[index] = value
    setForm({ ...form, certifications: updated })
  }

  const addCertification = () => {
    setForm({ ...form, certifications: [...form.certifications, ''] })
  }

  const removeCertification = (index: number) => {
    setForm({
      ...form,
      certifications: form.certifications.filter((_, i) => i !== index),
    })
  }

  const updateProject = (
    index: number,
    field: keyof PreviousProject,
    value: string,
  ) => {
    const updated = [...form.previousProjects]
    updated[index] = { ...updated[index], [field]: value }
    setForm({ ...form, previousProjects: updated })
  }

  const addProject = () => {
    setForm({
      ...form,
      previousProjects: [
        ...form.previousProjects,
        { name: '', client: '', year: '', description: '' },
      ],
    })
  }

  const removeProject = (index: number) => {
    setForm({
      ...form,
      previousProjects: form.previousProjects.filter((_, i) => i !== index),
    })
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              بنك معلومات الشركة
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              إدارة بيانات الشركة والقدرات والمشاريع السابقة
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex rounded-lg border border-gray-200 bg-white">
              <button
                type="button"
                onClick={() => setActiveTab('form')}
                className={`px-4 py-2 text-sm font-medium rounded-r-lg transition-colors ${
                  activeTab === 'form'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                النموذج
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={`px-4 py-2 text-sm font-medium rounded-l-lg transition-colors ${
                  activeTab === 'chat'
                    ? 'bg-primary-600 text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                المساعد الذكي
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className={activeTab === 'chat' ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <div className="space-y-6">
              <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-bold text-gray-900">
                  المعلومات الأساسية
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label="اسم الشركة"
                    value={form.name}
                    onChange={(v) => setForm({ ...form, name: v })}
                  />
                  <FormField
                    label="القطاع"
                    value={form.sector}
                    onChange={(v) => setForm({ ...form, sector: v })}
                  />
                  <FormField
                    label="سنة التأسيس"
                    value={form.founded}
                    onChange={(v) => setForm({ ...form, founded: v })}
                  />
                  <FormField
                    label="عدد الموظفين"
                    value={String(form.employees)}
                    onChange={(v) =>
                      setForm({ ...form, employees: parseInt(v) || 0 })
                    }
                    type="number"
                  />
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      الوصف
                    </label>
                    <textarea
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                      rows={3}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-bold text-gray-900">
                  معلومات الاتصال
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label="البريد الإلكتروني"
                    value={form.email}
                    onChange={(v) => setForm({ ...form, email: v })}
                    type="email"
                  />
                  <FormField
                    label="الهاتف"
                    value={form.phone}
                    onChange={(v) => setForm({ ...form, phone: v })}
                  />
                  <FormField
                    label="الموقع الإلكتروني"
                    value={form.website}
                    onChange={(v) => setForm({ ...form, website: v })}
                  />
                  <FormField
                    label="العنوان"
                    value={form.address}
                    onChange={(v) => setForm({ ...form, address: v })}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-gray-900">القدرات</h2>
                  <button
                    type="button"
                    onClick={addCapability}
                    className="rounded-lg bg-primary-50 px-3 py-1.5 text-sm font-medium text-primary-700 hover:bg-primary-100 transition-colors"
                  >
                    + إضافة
                  </button>
                </div>
                <div className="space-y-2">
                  {form.capabilities.map((cap, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        value={cap}
                        onChange={(e) => updateCapability(i, e.target.value)}
                        className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      />
                      <button
                        type="button"
                        onClick={() => removeCapability(i)}
                        className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                      >
                        حذف
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-gray-900">الشهادات</h2>
                  <button
                    type="button"
                    onClick={addCertification}
                    className="rounded-lg bg-primary-50 px-3 py-1.5 text-sm font-medium text-primary-700 hover:bg-primary-100 transition-colors"
                  >
                    + إضافة
                  </button>
                </div>
                <div className="space-y-2">
                  {form.certifications.map((cert, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        value={cert}
                        onChange={(e) => updateCertification(i, e.target.value)}
                        className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      />
                      <button
                        type="button"
                        onClick={() => removeCertification(i)}
                        className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                      >
                        حذف
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-gray-900">
                    المشاريع السابقة
                  </h2>
                  <button
                    type="button"
                    onClick={addProject}
                    className="rounded-lg bg-primary-50 px-3 py-1.5 text-sm font-medium text-primary-700 hover:bg-primary-100 transition-colors"
                  >
                    + إضافة مشروع
                  </button>
                </div>
                <div className="space-y-4">
                  {form.previousProjects.map((proj, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-gray-100 bg-gray-50 p-4"
                    >
                      <div className="grid gap-3 sm:grid-cols-3">
                        <input
                          value={proj.name}
                          onChange={(e) =>
                            updateProject(i, 'name', e.target.value)
                          }
                          placeholder="اسم المشروع"
                          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                        />
                        <input
                          value={proj.client}
                          onChange={(e) =>
                            updateProject(i, 'client', e.target.value)
                          }
                          placeholder="العميل"
                          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                        />
                        <input
                          value={proj.year}
                          onChange={(e) =>
                            updateProject(i, 'year', e.target.value)
                          }
                          placeholder="السنة"
                          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                        />
                      </div>
                      <textarea
                        value={proj.description}
                        onChange={(e) =>
                          updateProject(i, 'description', e.target.value)
                        }
                        placeholder="وصف المشروع"
                        rows={2}
                        className="mt-3 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                      />
                      <div className="mt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeProject(i)}
                          className="text-sm text-red-600 hover:text-red-700"
                        >
                          حذف المشروع
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="rounded-lg bg-primary-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 disabled:opacity-50 transition-colors"
                >
                  {saving ? 'جاري الحفظ...' : saved ? 'تم الحفظ ✓' : 'حفظ التغييرات'}
                </button>
              </div>
            </div>
          </div>

          {activeTab === 'chat' && (
            <div className="lg:col-span-1">
              <div className="sticky top-24 rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="border-b border-gray-200 px-4 py-3">
                  <h3 className="font-bold text-gray-900">المساعد الذكي</h3>
                  <p className="text-xs text-gray-500">
                    صف شركتك وسيقوم الذكاء الاصطناعي بملء البيانات تلقائياً
                  </p>
                </div>
                <div className="h-96 overflow-y-auto p-4 space-y-3">
                  {chatMessages.length === 0 && (
                    <div className="flex h-full items-center justify-center">
                      <p className="text-center text-sm text-gray-400">
                        ابدأ بوصف شركتك وسأساعدك في ملء البيانات
                      </p>
                    </div>
                  )}
                  {chatMessages.map((msg, i) => (
                    <div
                      key={i}
                      className={`rounded-lg p-3 text-sm ${
                        msg.role === 'user'
                          ? 'bg-primary-50 text-primary-900 mr-4'
                          : 'bg-gray-100 text-gray-800 ml-4'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="bg-gray-100 rounded-lg p-3 ml-4">
                      <p className="text-sm text-gray-500 animate-pulse">
                        جاري التفكير...
                      </p>
                    </div>
                  )}
                </div>
                <div className="border-t border-gray-200 p-3">
                  <div className="flex gap-2">
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleChat()}
                      placeholder="صف شركتك هنا..."
                      className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    />
                    <button
                      type="button"
                      onClick={handleChat}
                      disabled={chatLoading || !chatInput.trim()}
                      className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
                    >
                      إرسال
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}

function FormField({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
      />
    </div>
  )
}
