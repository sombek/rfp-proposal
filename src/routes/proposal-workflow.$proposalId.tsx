import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { MarkdownRenderer } from '~/components/MarkdownRenderer'
import {
  ProposalStatusBadge,
  WorkflowStepStatusBadge,
} from '~/components/StatusBadge'
import { fetchProposalById } from '~/server/proposals'
import { approveWorkflowStep, returnWorkflowStep } from '~/server/workflow'
import { createEscalation } from '~/server/escalations'

export const Route = createFileRoute('/proposal-workflow/$proposalId')({
  loader: ({ params }) =>
    fetchProposalById({ data: { id: params.proposalId } }),
  component: ProposalWorkflowPage,
})

function ProposalWorkflowPage() {
  const initialProposal = Route.useLoaderData()
  const router = useRouter()
  const [proposal, setProposal] = useState(initialProposal)
  const [activeAction, setActiveAction] = useState<{
    stepId: string
    type: 'approve' | 'return'
  } | null>(null)
  const [comments, setComments] = useState('')
  const [edits, setEdits] = useState('')
  const [returnReason, setReturnReason] = useState('')
  const [returnToStep, setReturnToStep] = useState(0)
  const [processing, setProcessing] = useState(false)
  const [showContent, setShowContent] = useState(true)
  const [showEscalateModal, setShowEscalateModal] = useState(false)
  const [escalateForm, setEscalateForm] = useState({
    toDepartment: '',
    toUser: '',
    reason: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'critical',
  })

  const handleApprove = async (stepId: string) => {
    setProcessing(true)
    try {
      const updated = await approveWorkflowStep({
        data: {
          proposalId: proposal.id,
          stepId,
          comments,
          edits: edits || undefined,
        },
      })
      setProposal(updated)
      setActiveAction(null)
      setComments('')
      setEdits('')
    } catch (err) {
      console.error(err)
    }
    setProcessing(false)
  }

  const handleReturn = async (stepId: string) => {
    if (!returnReason.trim()) return
    setProcessing(true)
    try {
      const updated = await returnWorkflowStep({
        data: {
          proposalId: proposal.id,
          stepId,
          reason: returnReason,
          returnToStepIndex: returnToStep,
        },
      })
      setProposal(updated)
      setActiveAction(null)
      setReturnReason('')
      setReturnToStep(0)
    } catch (err) {
      console.error(err)
    }
    setProcessing(false)
  }

  const handleEscalate = async () => {
    if (!escalateForm.reason.trim()) return
    setProcessing(true)
    try {
      await createEscalation({
        data: {
          proposalId: proposal.id,
          toDepartment: escalateForm.toDepartment,
          toUser: escalateForm.toUser,
          reason: escalateForm.reason,
          priority: escalateForm.priority,
          relatedStepId: currentStep?.id,
        },
      })
      setShowEscalateModal(false)
      setEscalateForm({ toDepartment: '', toUser: '', reason: '', priority: 'medium' })
    } catch (err) {
      console.error(err)
    }
    setProcessing(false)
  }

  const currentStep =
    proposal.currentStepIndex >= 0 &&
    proposal.currentStepIndex < proposal.workflowSteps.length
      ? proposal.workflowSteps[proposal.currentStepIndex]
      : null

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
            params={{ proposalId: proposal.id }}
            className="hover:text-primary-600 transition-colors"
          >
            {proposal.title}
          </Link>
          <span>/</span>
          <span className="text-gray-900">سير العمل</span>
        </div>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              سير العمل - {proposal.title}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              متابعة خطوات المراجعة والاعتماد
            </p>
          </div>
          <ProposalStatusBadge status={proposal.status} />
        </div>

        {/* Current Step Highlight */}
        {currentStep && proposal.status === 'in_workflow' && (
          <div className="rounded-xl border-2 border-primary-300 bg-primary-50 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-primary-600 mb-1">
                  المرحلة الحالية
                </p>
                <h2 className="text-xl font-bold text-primary-900">
                  {currentStep.name}
                </h2>
                <p className="mt-1 text-sm text-primary-700">
                  {currentStep.department} - {currentStep.assignee}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setActiveAction({
                      stepId: currentStep.id,
                      type: 'approve',
                    })
                  }
                  className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-700 transition-colors"
                >
                  موافقة
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveAction({
                      stepId: currentStep.id,
                      type: 'return',
                    })
                  }
                  className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-orange-600 transition-colors"
                >
                  إرجاع
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEscalateForm({
                      toDepartment: currentStep.department,
                      toUser: currentStep.assignee,
                      reason: '',
                      priority: 'high',
                    })
                    setShowEscalateModal(true)
                  }}
                  className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700 transition-colors"
                >
                  تصعيد
                </button>
              </div>
            </div>
          </div>
        )}

        {proposal.status === 'approved' && (
          <div className="rounded-xl border-2 border-green-300 bg-green-50 p-6 text-center">
            <span className="text-4xl">✅</span>
            <h2 className="mt-2 text-xl font-bold text-green-900">
              تم اعتماد المقترح نهائياً
            </h2>
            <p className="mt-1 text-sm text-green-700">
              تمت الموافقة على جميع خطوات سير العمل بنجاح
            </p>
          </div>
        )}

        {/* Proposal Content */}
        {proposal.content && (
          <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
              <h2 className="text-lg font-bold text-gray-900">
                محتوى المقترح
              </h2>
              <button
                type="button"
                onClick={() => setShowContent(!showContent)}
                className="text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
              >
                {showContent ? 'إخفاء المحتوى' : 'عرض المحتوى'}
              </button>
            </div>
            {showContent && (
              <div className="p-6">
                <MarkdownRenderer content={proposal.content} />
              </div>
            )}
          </div>
        )}

        {/* Workflow Steps */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-6 py-4">
                <h2 className="text-lg font-bold text-gray-900">
                  خطوات سير العمل
                </h2>
              </div>
              <div className="p-6 space-y-4">
                {proposal.workflowSteps.map((step, i) => (
                  <div
                    key={step.id}
                    className={`rounded-lg border p-5 transition-colors ${
                      step.status === 'in_progress'
                        ? 'border-primary-300 bg-primary-50/50'
                        : step.status === 'approved'
                          ? 'border-green-200 bg-green-50/30'
                          : step.status === 'returned'
                            ? 'border-orange-200 bg-orange-50/30'
                            : 'border-gray-100'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                            step.status === 'approved'
                              ? 'bg-green-100 text-green-700'
                              : step.status === 'in_progress'
                                ? 'bg-primary-100 text-primary-700 animate-pulse'
                                : step.status === 'returned'
                                  ? 'bg-orange-100 text-orange-700'
                                  : 'bg-gray-100 text-gray-400'
                          }`}
                        >
                          {step.status === 'approved' ? '✓' : i + 1}
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900">
                            {step.name}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {step.department}
                          </p>
                          <p className="text-sm text-gray-400">
                            المسؤول: {step.assignee}
                          </p>
                          {step.startedAt && (
                            <p className="mt-1 text-xs text-gray-400">
                              بدأ:{' '}
                              {new Date(step.startedAt).toLocaleString('ar-SA')}
                            </p>
                          )}
                          {step.completedAt && (
                            <p className="text-xs text-gray-400">
                              انتهى:{' '}
                              {new Date(step.completedAt).toLocaleString(
                                'ar-SA',
                              )}
                            </p>
                          )}
                        </div>
                      </div>
                      <WorkflowStepStatusBadge status={step.status} />
                    </div>
                    {step.comments && (
                      <div className="mt-3 rounded-lg bg-white/80 border border-gray-100 p-3">
                        <p className="text-xs font-medium text-gray-500 mb-1">
                          التعليقات:
                        </p>
                        <p className="text-sm text-gray-700">{step.comments}</p>
                      </div>
                    )}
                    {step.returnReason && (
                      <div className="mt-3 rounded-lg bg-orange-100/50 border border-orange-200 p-3">
                        <p className="text-xs font-medium text-orange-600 mb-1">
                          سبب الإرجاع:
                        </p>
                        <p className="text-sm text-orange-800">
                          {step.returnReason}
                        </p>
                      </div>
                    )}
                    {step.edits && (
                      <div className="mt-3 rounded-lg bg-blue-50 border border-blue-200 p-3">
                        <p className="text-xs font-medium text-blue-600 mb-1">
                          التعديلات:
                        </p>
                        <p className="text-sm text-blue-800">{step.edits}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar - History */}
          <div>
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-gray-900">
                سجل الأحداث
              </h2>
              <div className="space-y-4 max-h-[600px] overflow-y-auto">
                {[...proposal.history].reverse().map((entry) => (
                  <div
                    key={entry.id}
                    className="border-b border-gray-100 pb-3 last:border-0"
                  >
                    <p className="text-sm font-medium text-gray-900">
                      {entry.action}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {entry.details}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-gray-400">
                      <span>{entry.user}</span>
                      <span>•</span>
                      <span>
                        {new Date(entry.timestamp).toLocaleString('ar-SA')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Approve Modal */}
      {activeAction?.type === 'approve' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              تأكيد الموافقة
            </h3>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  التعليقات
                </label>
                <textarea
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows={3}
                  placeholder="أضف تعليقاتك هنا..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  التعديلات (اختياري)
                </label>
                <textarea
                  value={edits}
                  onChange={(e) => setEdits(e.target.value)}
                  rows={2}
                  placeholder="أي تعديلات تم إجراؤها..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveAction(null)
                  setComments('')
                  setEdits('')
                }}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => handleApprove(activeAction.stepId)}
                disabled={processing}
                className="flex-1 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {processing ? 'جاري المعالجة...' : 'تأكيد الموافقة'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Escalation Modal */}
      {showEscalateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              إنشاء تصعيد
            </h3>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  القسم المصعّد إليه
                </label>
                <input
                  value={escalateForm.toDepartment}
                  onChange={(e) =>
                    setEscalateForm({ ...escalateForm, toDepartment: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  الشخص المسؤول
                </label>
                <input
                  value={escalateForm.toUser}
                  onChange={(e) =>
                    setEscalateForm({ ...escalateForm, toUser: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  الأولوية
                </label>
                <select
                  value={escalateForm.priority}
                  onChange={(e) =>
                    setEscalateForm({ ...escalateForm, priority: e.target.value as any })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                >
                  <option value="low">منخفضة</option>
                  <option value="medium">متوسطة</option>
                  <option value="high">عالية</option>
                  <option value="critical">حرجة</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  سبب التصعيد *
                </label>
                <textarea
                  value={escalateForm.reason}
                  onChange={(e) =>
                    setEscalateForm({ ...escalateForm, reason: e.target.value })
                  }
                  rows={3}
                  placeholder="اذكر سبب التصعيد بالتفصيل..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowEscalateModal(false)}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleEscalate}
                disabled={processing || !escalateForm.reason.trim()}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {processing ? 'جاري الإرسال...' : 'إرسال التصعيد'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Return Modal */}
      {activeAction?.type === 'return' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              إرجاع المقترح
            </h3>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  سبب الإرجاع *
                </label>
                <textarea
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  rows={3}
                  placeholder="اذكر سبب إرجاع المقترح..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  إرجاع إلى مرحلة
                </label>
                <select
                  value={returnToStep}
                  onChange={(e) => setReturnToStep(Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                >
                  <option value={-1}>إرجاع لصاحب المقترح (المسودة)</option>
                  {proposal.workflowSteps
                    .slice(0, proposal.currentStepIndex)
                    .map((s, i) => (
                      <option key={s.id} value={i}>
                        {s.name} - {s.department}
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveAction(null)
                  setReturnReason('')
                  setReturnToStep(0)
                }}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => handleReturn(activeAction.stepId)}
                disabled={processing || !returnReason.trim()}
                className="flex-1 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-600 disabled:opacity-50 transition-colors"
              >
                {processing ? 'جاري المعالجة...' : 'تأكيد الإرجاع'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}
