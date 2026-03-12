import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import {
  fetchEscalations,
  acknowledgeEscalation,
  resolveEscalation,
  addEscalationComment,
} from '~/server/escalations'
import type { Escalation, EscalationPriority, EscalationStatus } from '~/lib/types'

export const Route = createFileRoute('/escalations')({
  loader: () => fetchEscalations(),
  component: EscalationsPage,
})

const PRIORITY_CONFIG: Record<
  EscalationPriority,
  { label: string; classes: string; dot: string }
> = {
  low: {
    label: 'منخفضة',
    classes: 'bg-gray-100 text-gray-600 border-gray-200',
    dot: 'bg-gray-400',
  },
  medium: {
    label: 'متوسطة',
    classes: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    dot: 'bg-yellow-500',
  },
  high: {
    label: 'عالية',
    classes: 'bg-orange-100 text-orange-700 border-orange-200',
    dot: 'bg-orange-500',
  },
  critical: {
    label: 'حرجة',
    classes: 'bg-red-100 text-red-700 border-red-200',
    dot: 'bg-red-500',
  },
}

const STATUS_CONFIG: Record<
  EscalationStatus,
  { label: string; classes: string }
> = {
  open: { label: 'مفتوح', classes: 'bg-red-100 text-red-700 border-red-200' },
  acknowledged: {
    label: 'تم الاستلام',
    classes: 'bg-blue-100 text-blue-700 border-blue-200',
  },
  resolved: {
    label: 'تم الحل',
    classes: 'bg-green-100 text-green-700 border-green-200',
  },
  closed: {
    label: 'مغلق',
    classes: 'bg-gray-100 text-gray-600 border-gray-200',
  },
}

function EscalationsPage() {
  const initialEscalations = Route.useLoaderData()
  const [escalations, setEscalations] =
    useState<Escalation[]>(initialEscalations)
  const [filterStatus, setFilterStatus] = useState<EscalationStatus | 'all'>(
    'all',
  )
  const [filterPriority, setFilterPriority] = useState<
    EscalationPriority | 'all'
  >('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [resolveModal, setResolveModal] = useState<string | null>(null)
  const [resolution, setResolution] = useState('')
  const [commentText, setCommentText] = useState('')

  const filtered = escalations.filter((e) => {
    if (filterStatus !== 'all' && e.status !== filterStatus) return false
    if (filterPriority !== 'all' && e.priority !== filterPriority) return false
    return true
  })

  const openCount = escalations.filter(
    (e) => e.status === 'open',
  ).length
  const acknowledgedCount = escalations.filter(
    (e) => e.status === 'acknowledged',
  ).length
  const resolvedCount = escalations.filter(
    (e) => e.status === 'resolved',
  ).length

  const handleAcknowledge = async (id: string) => {
    setProcessing(true)
    try {
      const updated = await acknowledgeEscalation({ data: { escalationId: id } })
      setEscalations((prev) =>
        prev.map((e) => (e.id === id ? updated : e)),
      )
    } catch (err) {
      console.error(err)
    }
    setProcessing(false)
  }

  const handleResolve = async () => {
    if (!resolveModal || !resolution.trim()) return
    setProcessing(true)
    try {
      const updated = await resolveEscalation({
        data: { escalationId: resolveModal, resolution },
      })
      setEscalations((prev) =>
        prev.map((e) => (e.id === resolveModal ? updated : e)),
      )
      setResolveModal(null)
      setResolution('')
    } catch (err) {
      console.error(err)
    }
    setProcessing(false)
  }

  const handleAddComment = async (escalationId: string) => {
    if (!commentText.trim()) return
    setProcessing(true)
    try {
      const updated = await addEscalationComment({
        data: {
          escalationId,
          user: 'أحمد المطيري',
          department: 'إدارة المقترحات',
          content: commentText,
        },
      })
      setEscalations((prev) =>
        prev.map((e) => (e.id === escalationId ? updated : e)),
      )
      setCommentText('')
    } catch (err) {
      console.error(err)
    }
    setProcessing(false)
  }

  function timeAgo(dateStr: string) {
    const diff = Date.now() - new Date(dateStr).getTime()
    const hours = Math.floor(diff / (1000 * 60 * 60))
    if (hours < 1) return 'أقل من ساعة'
    if (hours < 24) return `${hours} ساعة`
    const days = Math.floor(hours / 24)
    return `${days} يوم`
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              نظام الدعم والتصعيد
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              متابعة وإدارة التصعيدات بين الإدارات
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-red-600">مفتوحة</span>
              <span className="text-2xl font-bold text-red-700">
                {openCount}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-blue-600">
                تم الاستلام
              </span>
              <span className="text-2xl font-bold text-blue-700">
                {acknowledgedCount}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-green-200 bg-green-50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-green-600">
                تم الحل
              </span>
              <span className="text-2xl font-bold text-green-700">
                {resolvedCount}
              </span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-600">الحالة:</span>
            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(e.target.value as EscalationStatus | 'all')
              }
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            >
              <option value="all">الكل</option>
              <option value="open">مفتوح</option>
              <option value="acknowledged">تم الاستلام</option>
              <option value="resolved">تم الحل</option>
              <option value="closed">مغلق</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-600">
              الأولوية:
            </span>
            <select
              value={filterPriority}
              onChange={(e) =>
                setFilterPriority(
                  e.target.value as EscalationPriority | 'all',
                )
              }
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            >
              <option value="all">الكل</option>
              <option value="critical">حرجة</option>
              <option value="high">عالية</option>
              <option value="medium">متوسطة</option>
              <option value="low">منخفضة</option>
            </select>
          </div>
        </div>

        {/* Escalations List */}
        <div className="space-y-4">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white py-12 text-center shadow-sm">
              <span className="text-4xl">✅</span>
              <p className="mt-3 text-sm text-gray-500">
                لا توجد تصعيدات مطابقة
              </p>
            </div>
          ) : (
            filtered.map((esc) => {
              const priorityCfg = PRIORITY_CONFIG[esc.priority]
              const statusCfg = STATUS_CONFIG[esc.status]
              const isExpanded = expandedId === esc.id

              return (
                <div
                  key={esc.id}
                  className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden"
                >
                  {/* Header */}
                  <div
                    className="flex items-start justify-between px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : esc.id)
                    }
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${priorityCfg.dot}`}
                        />
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${priorityCfg.classes}`}
                        >
                          {priorityCfg.label}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusCfg.classes}`}
                        >
                          {statusCfg.label}
                        </span>
                        <span className="text-xs text-gray-400">
                          منذ {timeAgo(esc.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-gray-900 mb-1">
                        {esc.reason}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span>
                          المقترح:{' '}
                          <Link
                            to="/proposal/$proposalId"
                            params={{ proposalId: esc.proposalId }}
                            className="text-primary-600 hover:text-primary-700"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {esc.proposalTitle}
                          </Link>
                        </span>
                        <span>
                          من: {esc.fromUser} ({esc.fromDepartment})
                        </span>
                        <span>
                          إلى: {esc.toUser} ({esc.toDepartment})
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mr-4 shrink-0">
                      {esc.status === 'open' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleAcknowledge(esc.id)
                          }}
                          disabled={processing}
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
                        >
                          تأكيد الاستلام
                        </button>
                      )}
                      {(esc.status === 'open' ||
                        esc.status === 'acknowledged') && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setResolveModal(esc.id)
                          }}
                          className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 transition-colors"
                        >
                          حل التصعيد
                        </button>
                      )}
                      <span className="text-gray-400 text-sm">
                        {isExpanded ? '▲' : '▼'}
                      </span>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="border-t border-gray-200 px-6 py-4 bg-gray-50">
                      {esc.resolution && (
                        <div className="mb-4 rounded-lg bg-green-50 border border-green-200 p-3">
                          <p className="text-xs font-medium text-green-600 mb-1">
                            الحل:
                          </p>
                          <p className="text-sm text-green-800">
                            {esc.resolution}
                          </p>
                        </div>
                      )}

                      <h4 className="text-sm font-bold text-gray-700 mb-3">
                        المحادثة ({esc.comments.length})
                      </h4>
                      <div className="space-y-3 mb-4 max-h-64 overflow-y-auto">
                        {esc.comments.map((comment) => (
                          <div
                            key={comment.id}
                            className="rounded-lg bg-white border border-gray-200 p-3"
                          >
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-900">
                                  {comment.user}
                                </span>
                                <span className="text-xs text-gray-400">
                                  {comment.department}
                                </span>
                              </div>
                              <span className="text-xs text-gray-400">
                                {new Date(comment.timestamp).toLocaleString(
                                  'ar-SA',
                                )}
                              </span>
                            </div>
                            <p className="text-sm text-gray-700">
                              {comment.content}
                            </p>
                          </div>
                        ))}
                      </div>

                      {esc.status !== 'resolved' &&
                        esc.status !== 'closed' && (
                          <div className="flex gap-2">
                            <input
                              value={commentText}
                              onChange={(e) => setCommentText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault()
                                  handleAddComment(esc.id)
                                }
                              }}
                              placeholder="أضف تعليقاً..."
                              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddComment(esc.id)}
                              disabled={processing || !commentText.trim()}
                              className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
                            >
                              إرسال
                            </button>
                          </div>
                        )}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Resolve Modal */}
      {resolveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              حل التصعيد
            </h3>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                وصف الحل *
              </label>
              <textarea
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                rows={3}
                placeholder="اذكر كيف تم حل المشكلة..."
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setResolveModal(null)
                  setResolution('')
                }}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleResolve}
                disabled={processing || !resolution.trim()}
                className="flex-1 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {processing ? 'جاري المعالجة...' : 'تأكيد الحل'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}
