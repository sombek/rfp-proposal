import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { ProposalStatusBadge } from '~/components/StatusBadge'
import {
  fetchProposalById,
  generateDraft,
  updateProposalContent,
  submitForReview,
  startWorkflow,
} from '~/server/proposals'
import { fetchWorkflowConfigs } from '~/server/workflow'

export const Route = createFileRoute('/proposal-draft/$proposalId')({
  loader: async ({ params }) => {
    const [proposal, workflowConfigs] = await Promise.all([
      fetchProposalById({ data: { id: params.proposalId } }),
      fetchWorkflowConfigs(),
    ])
    return { proposal, workflowConfigs }
  },
  component: ProposalDraftPage,
})

function ProposalDraftPage() {
  const { proposal: initialProposal, workflowConfigs } = Route.useLoaderData()
  const router = useRouter()
  const [content, setContent] = useState(initialProposal.content)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showWorkflowModal, setShowWorkflowModal] = useState(false)
  const [selectedConfig, setSelectedConfig] = useState(
    workflowConfigs[0]?.id || '',
  )

  const handleGenerate = async () => {
    setGenerating(true)
    try {
      const updated = await generateDraft({
        data: { proposalId: initialProposal.id },
      })
      setContent(updated.content)
    } catch (err) {
      console.error(err)
    }
    setGenerating(false)
  }

  const handleSave = async () => {
    setSaving(true)
    await updateProposalContent({
      data: { proposalId: initialProposal.id, content },
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleSubmitForWorkflow = async () => {
    if (!selectedConfig) return
    setSubmitting(true)
    try {
      await startWorkflow({
        data: {
          proposalId: initialProposal.id,
          workflowConfigId: selectedConfig,
        },
      })
      router.navigate({
        to: '/proposal/$proposalId',
        params: { proposalId: initialProposal.id },
      })
    } catch (err) {
      console.error(err)
      setSubmitting(false)
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Link
            to="/proposals"
            className="hover:text-primary-600 transition-colors"
          >
            المقترحات
          </Link>
          <span>/</span>
          <Link
            to="/proposal/$proposalId"
            params={{ proposalId: initialProposal.id }}
            className="hover:text-primary-600 transition-colors"
          >
            {initialProposal.title}
          </Link>
          <span>/</span>
          <span className="text-gray-900">تعديل المسودة</span>
        </div>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              تعديل مسودة المقترح
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {initialProposal.rfpTitle}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ProposalStatusBadge status={initialProposal.status} />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-4">
          <div className="lg:col-span-3 space-y-4">
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
              <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-3">
                <h2 className="text-sm font-bold text-gray-700">
                  محتوى المقترح
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={generating}
                    className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50 transition-colors flex items-center gap-2"
                  >
                    {generating ? (
                      <>
                        <span className="animate-spin">⟳</span>
                        جاري التوليد...
                      </>
                    ) : (
                      <>
                        <span>🤖</span>
                        توليد بالذكاء الاصطناعي
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
                  >
                    {saving ? 'جاري الحفظ...' : saved ? 'تم الحفظ ✓' : 'حفظ'}
                  </button>
                </div>
              </div>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="محتوى المقترح سيظهر هنا... استخدم زر 'توليد بالذكاء الاصطناعي' لإنشاء مسودة تلقائياً أو اكتب يدوياً."
                className="w-full min-h-[600px] p-6 text-sm leading-relaxed text-gray-800 focus:outline-none resize-none font-mono"
                dir="rtl"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 font-bold text-gray-900">إجراءات</h3>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  حفظ المسودة
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!content.trim()) {
                      alert('يجب كتابة محتوى المقترح أولاً')
                      return
                    }
                    setShowWorkflowModal(true)
                  }}
                  className="w-full rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 transition-colors"
                >
                  إرسال لسير العمل
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 font-bold text-gray-900">معلومات</h3>
              <dl className="space-y-3">
                <div>
                  <dt className="text-xs text-gray-400">المالك</dt>
                  <dd className="text-sm text-gray-900">
                    {initialProposal.owner}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-400">تاريخ الإنشاء</dt>
                  <dd className="text-sm text-gray-900">
                    {new Date(initialProposal.createdAt).toLocaleDateString(
                      'ar-SA',
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-gray-400">طلب العرض</dt>
                  <dd className="text-sm text-gray-900">
                    <Link
                      to="/rfp/$rfpId"
                      params={{ rfpId: initialProposal.rfpId }}
                      className="text-primary-600 hover:text-primary-700"
                    >
                      {initialProposal.rfpTitle}
                    </Link>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-purple-200 bg-purple-50 p-5">
              <h3 className="mb-2 font-bold text-purple-900">
                المساعد الذكي
              </h3>
              <p className="text-xs text-purple-700 leading-relaxed">
                اضغط على زر "توليد بالذكاء الاصطناعي" لإنشاء مسودة
                احترافية بناءً على متطلبات طلب العرض وبيانات شركتك. يمكنك
                تعديل المسودة بعد التوليد.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Workflow Selection Modal */}
      {showWorkflowModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              اختيار سير العمل
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              اختر نموذج سير العمل المناسب لهذا المقترح
            </p>
            <div className="space-y-2 mb-6">
              {workflowConfigs.map((config) => (
                <label
                  key={config.id}
                  className={`block cursor-pointer rounded-lg border p-4 transition-colors ${
                    selectedConfig === config.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="workflow"
                      value={config.id}
                      checked={selectedConfig === config.id}
                      onChange={() => setSelectedConfig(config.id)}
                      className="text-primary-600"
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {config.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {config.steps.length} خطوات -{' '}
                        {config.steps.reduce((sum, s) => sum + s.slaDays, 0)}{' '}
                        أيام
                      </p>
                    </div>
                  </div>
                </label>
              ))}
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowWorkflowModal(false)}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSubmitForWorkflow}
                disabled={submitting || !selectedConfig}
                className="flex-1 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {submitting ? 'جاري الإرسال...' : 'إرسال'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}
