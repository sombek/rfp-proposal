import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import {
  fetchWorkflowConfigs,
  saveWorkflowConfig,
  deleteWorkflowConfig,
} from '~/server/workflow'
import type { WorkflowConfig, WorkflowStepConfig } from '~/lib/types'

export const Route = createFileRoute('/workflow-config')({
  loader: () => fetchWorkflowConfigs(),
  component: WorkflowConfigPage,
})

function WorkflowConfigPage() {
  const initialConfigs = Route.useLoaderData()
  const [configs, setConfigs] = useState<WorkflowConfig[]>(initialConfigs)
  const [editingConfig, setEditingConfig] = useState<WorkflowConfig | null>(
    null,
  )
  const [saving, setSaving] = useState(false)

  const handleNewConfig = () => {
    setEditingConfig({
      id: `wf-config-${Date.now()}`,
      name: '',
      steps: [
        { name: '', department: '', assignee: '', slaDays: 2 },
      ],
    })
  }

  const handleEditConfig = (config: WorkflowConfig) => {
    setEditingConfig({ ...config, steps: config.steps.map((s) => ({ ...s })) })
  }

  const handleSave = async () => {
    if (!editingConfig || !editingConfig.name.trim()) return
    setSaving(true)
    const result = await saveWorkflowConfig({ data: editingConfig })
    setConfigs((prev) => {
      const index = prev.findIndex((c) => c.id === result.id)
      if (index >= 0) {
        const updated = [...prev]
        updated[index] = result
        return updated
      }
      return [...prev, result]
    })
    setEditingConfig(null)
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف سير العمل هذا؟')) return
    await deleteWorkflowConfig({ data: { id } })
    setConfigs((prev) => prev.filter((c) => c.id !== id))
  }

  const updateStep = (
    index: number,
    field: keyof WorkflowStepConfig,
    value: string | number,
  ) => {
    if (!editingConfig) return
    const steps = [...editingConfig.steps]
    steps[index] = { ...steps[index], [field]: value }
    setEditingConfig({ ...editingConfig, steps })
  }

  const addStep = () => {
    if (!editingConfig) return
    setEditingConfig({
      ...editingConfig,
      steps: [
        ...editingConfig.steps,
        { name: '', department: '', assignee: '', slaDays: 2 },
      ],
    })
  }

  const removeStep = (index: number) => {
    if (!editingConfig || editingConfig.steps.length <= 1) return
    setEditingConfig({
      ...editingConfig,
      steps: editingConfig.steps.filter((_, i) => i !== index),
    })
  }

  const moveStep = (index: number, direction: 'up' | 'down') => {
    if (!editingConfig) return
    const steps = [...editingConfig.steps]
    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex < 0 || newIndex >= steps.length) return
    ;[steps[index], steps[newIndex]] = [steps[newIndex], steps[index]]
    setEditingConfig({ ...editingConfig, steps })
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              إعدادات سير العمل
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              إدارة وتخصيص نماذج سير العمل للمقترحات
            </p>
          </div>
          <button
            type="button"
            onClick={handleNewConfig}
            className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 transition-colors"
          >
            إنشاء سير عمل جديد
          </button>
        </div>

        {/* Existing Configs */}
        <div className="grid gap-6 sm:grid-cols-2">
          {configs.map((config) => (
            <div
              key={config.id}
              className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {config.name}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {config.steps.length} خطوات •{' '}
                    {config.steps.reduce((sum, s) => sum + s.slaDays, 0)} أيام
                    إجمالية
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEditConfig(config)}
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                  >
                    تعديل
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(config.id)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    حذف
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {config.steps.map((step, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-2.5"
                  >
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        {step.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {step.department} - {step.assignee}
                      </p>
                    </div>
                    <span className="rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-xs text-blue-700">
                      {step.slaDays} أيام
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Edit/Create Modal */}
        {editingConfig && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 overflow-y-auto py-8">
            <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl mx-4">
              <h3 className="text-lg font-bold text-gray-900 mb-6">
                {configs.find((c) => c.id === editingConfig.id)
                  ? 'تعديل سير العمل'
                  : 'إنشاء سير عمل جديد'}
              </h3>

              <div className="space-y-6">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    اسم سير العمل
                  </label>
                  <input
                    value={editingConfig.name}
                    onChange={(e) =>
                      setEditingConfig({
                        ...editingConfig,
                        name: e.target.value,
                      })
                    }
                    placeholder="مثال: سير العمل الافتراضي"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-gray-900">الخطوات</h4>
                    <button
                      type="button"
                      onClick={addStep}
                      className="rounded-lg bg-primary-50 px-3 py-1.5 text-sm font-medium text-primary-700 hover:bg-primary-100 transition-colors"
                    >
                      + إضافة خطوة
                    </button>
                  </div>
                  <div className="space-y-3">
                    {editingConfig.steps.map((step, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
                            {i + 1}
                          </span>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => moveStep(i, 'up')}
                              disabled={i === 0}
                              className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-200 disabled:opacity-30"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              onClick={() => moveStep(i, 'down')}
                              disabled={
                                i === editingConfig.steps.length - 1
                              }
                              className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-200 disabled:opacity-30"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              onClick={() => removeStep(i)}
                              disabled={editingConfig.steps.length <= 1}
                              className="rounded px-2 py-1 text-xs text-red-500 hover:bg-red-50 disabled:opacity-30"
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <input
                            value={step.name}
                            onChange={(e) =>
                              updateStep(i, 'name', e.target.value)
                            }
                            placeholder="اسم الخطوة"
                            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                          />
                          <input
                            value={step.department}
                            onChange={(e) =>
                              updateStep(i, 'department', e.target.value)
                            }
                            placeholder="القسم"
                            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                          />
                          <input
                            value={step.assignee}
                            onChange={(e) =>
                              updateStep(i, 'assignee', e.target.value)
                            }
                            placeholder="المسؤول"
                            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                          />
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              value={step.slaDays}
                              onChange={(e) =>
                                updateStep(
                                  i,
                                  'slaDays',
                                  parseInt(e.target.value) || 1,
                                )
                              }
                              min={1}
                              className="w-20 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                            />
                            <span className="text-sm text-gray-500">
                              أيام SLA
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setEditingConfig(null)}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || !editingConfig.name.trim()}
                  className="flex-1 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
                >
                  {saving ? 'جاري الحفظ...' : 'حفظ'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
