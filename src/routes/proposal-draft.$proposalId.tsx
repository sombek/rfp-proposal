import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useState, useRef, useEffect } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { MarkdownRenderer } from '~/components/MarkdownRenderer'
import { ProposalStatusBadge } from '~/components/StatusBadge'
import {
  fetchProposalById,
  saveDraftContent,
  updateProposalContent,
  submitForReview,
  startWorkflow,
  saveRiskSummary,
} from '~/server/proposals'
import type { RiskItem } from '~/lib/types'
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

type ChatMessage = { role: 'user' | 'assistant'; content: string }

function ProposalDraftPage() {
  const { proposal: initialProposal, workflowConfigs } = Route.useLoaderData()
  const router = useRouter()
  const [content, setContent] = useState(initialProposal.content)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showWorkflowModal, setShowWorkflowModal] = useState(false)
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>(
    initialProposal.content ? 'preview' : 'edit',
  )
  const [selectedConfig, setSelectedConfig] = useState(
    workflowConfigs[0]?.id || '',
  )

  const [riskSummary, setRiskSummary] = useState<RiskItem[]>(initialProposal.riskSummary || [])
  const [analyzingRisks, setAnalyzingRisks] = useState(false)
  const [riskCollapsed, setRiskCollapsed] = useState(false)

  const [chatOpen, setChatOpen] = useState(false)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const chatInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, chatLoading])

  async function readStream(
    response: Response,
    onChunk: (text: string) => void,
  ): Promise<string> {
    if (!response.ok || !response.body) throw new Error('Stream failed')

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let fullContent = ''
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || !trimmed.startsWith('data: ')) continue
        const payload = trimmed.slice(6)
        if (payload === '[DONE]') continue

        try {
          const parsed = JSON.parse(payload) as { text?: string; error?: string }
          if (parsed.error) {
            console.error(parsed.error)
            continue
          }
          if (parsed.text) {
            fullContent += parsed.text
            onChunk(fullContent)
          }
        } catch {
          // skip malformed chunks
        }
      }
    }

    return fullContent
  }

  const analyzeRisks = async () => {
    setAnalyzingRisks(true)
    setRiskCollapsed(false)
    try {
      const res = await fetch('/api/analyze-risks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposalId: initialProposal.id }),
      })
      const data = await res.json()
      if (data.risks && Array.isArray(data.risks)) {
        setRiskSummary(data.risks)
        await saveRiskSummary({
          data: { proposalId: initialProposal.id, riskSummary: data.risks },
        })
      }
    } catch (err) {
      console.error('Risk analysis error:', err)
    }
    setAnalyzingRisks(false)
  }

  const handleGenerate = async () => {
    setGenerating(true)
    setContent('')
    setRiskSummary([])
    setViewMode('preview')

    try {
      const response = await fetch('/api/stream-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proposalId: initialProposal.id }),
      })

      const fullContent = await readStream(response, setContent)

      await saveDraftContent({
        data: { proposalId: initialProposal.id, content: fullContent, isAiGenerated: true },
      })

      setGenerating(false)
      analyzeRisks()
    } catch (err) {
      console.error('Stream error:', err)
      setGenerating(false)
    }
  }

  const handleChatSend = async () => {
    const instruction = chatInput.trim()
    if (!instruction || chatLoading) return
    if (!content.trim()) {
      setChatMessages((prev) => [
        ...prev,
        { role: 'user', content: instruction },
        { role: 'assistant', content: 'لا يوجد محتوى للتعديل. يرجى توليد المسودة أولاً باستخدام زر "توليد بالذكاء الاصطناعي".' },
      ])
      setChatInput('')
      return
    }

    setChatMessages((prev) => [...prev, { role: 'user', content: instruction }])
    setChatInput('')
    setChatLoading(true)
    setViewMode('preview')

    const previousContent = content

    try {
      const response = await fetch('/api/edit-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentContent: previousContent,
          instruction,
          chatHistory: chatMessages.slice(-6),
        }),
      })

      let receivedFirstChunk = false
      const fullContent = await readStream(response, (streamedContent) => {
        if (!receivedFirstChunk) {
          receivedFirstChunk = true
        }
        setContent(streamedContent)
      })

      if (!fullContent.trim()) {
        setContent(previousContent)
        setChatMessages((prev) => [
          ...prev,
          { role: 'assistant', content: 'لم يتم إرجاع محتوى. تم الاحتفاظ بالمسودة الأصلية.' },
        ])
      } else {
        setChatMessages((prev) => [
          ...prev,
          { role: 'assistant', content: 'تم تعديل المسودة بنجاح حسب طلبك.' },
        ])

        await saveDraftContent({
          data: { proposalId: initialProposal.id, content: fullContent },
        })
      }
    } catch (err) {
      console.error('Edit stream error:', err)
      setContent(previousContent)
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'عذراً، حدث خطأ أثناء التعديل. تم الاحتفاظ بالمسودة الأصلية.' },
      ])
    }

    setChatLoading(false)
    chatInputRef.current?.focus()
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

        {/* Risk Summary Card */}
        {(analyzingRisks || riskSummary.length > 0) && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setRiskCollapsed(!riskCollapsed)}
              className="flex w-full items-center justify-between px-6 py-4 text-right"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-lg">⚠️</span>
                <div>
                  <h3 className="text-sm font-bold text-amber-900">ملخص المخاطر</h3>
                  <p className="text-xs text-amber-600">
                    {analyzingRisks
                      ? 'جاري تحليل المخاطر...'
                      : `${riskSummary.length} مخاطر تم رصدها`}
                  </p>
                </div>
              </div>
              <span className={`text-amber-400 transition-transform ${riskCollapsed ? 'rotate-180' : ''}`}>
                ▲
              </span>
            </button>
            {!riskCollapsed && (
              <div className="border-t border-amber-200 px-6 py-4">
                {analyzingRisks ? (
                  <div className="flex items-center justify-center gap-3 py-6">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                    <span className="text-sm text-amber-700">جاري تحليل المقترح واستخراج المخاطر...</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {riskSummary.map((risk, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-amber-100 bg-white p-4"
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              risk.severity === 'high'
                                ? 'bg-red-100 text-red-700'
                                : risk.severity === 'medium'
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-green-100 text-green-700'
                            }`}
                          >
                            {risk.severity === 'high' ? 'عالي' : risk.severity === 'medium' ? 'متوسط' : 'منخفض'}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900">{risk.title}</p>
                            <p className="mt-1 text-sm text-gray-600 leading-relaxed">{risk.description}</p>
                            <div className="mt-2 flex items-start gap-1.5 rounded-md bg-blue-50 px-3 py-2">
                              <span className="text-blue-500 shrink-0 mt-0.5 text-xs">💡</span>
                              <p className="text-xs text-blue-700 leading-relaxed">{risk.mitigation}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex gap-6">
          {/* Main Editor Area */}
          <div className={`space-y-4 transition-all ${chatOpen ? 'flex-1 min-w-0' : 'w-full'}`}>
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
              <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 rounded-lg bg-gray-200 p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode('edit')}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        viewMode === 'edit'
                          ? 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      تحرير
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('preview')}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        viewMode === 'preview'
                          ? 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      معاينة
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setChatOpen(!chatOpen)
                      if (!chatOpen) setTimeout(() => chatInputRef.current?.focus(), 100)
                    }}
                    className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors flex items-center gap-2 ${
                      chatOpen
                        ? 'bg-purple-100 text-purple-700 border border-purple-300'
                        : 'bg-purple-600 text-white hover:bg-purple-700'
                    }`}
                  >
                    <span>💬</span>
                    {chatOpen ? 'إخفاء المحادثة' : 'تعديل بالمحادثة'}
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={generating || chatLoading}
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
                        توليد جديد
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
              {viewMode === 'edit' ? (
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="محتوى المقترح سيظهر هنا... استخدم زر 'توليد جديد' لإنشاء مسودة تلقائياً أو اكتب يدوياً."
                  className="w-full min-h-[600px] p-6 text-sm leading-relaxed text-gray-800 focus:outline-none resize-none font-mono"
                  dir="rtl"
                />
              ) : (
                <div className="min-h-[600px] p-6 overflow-y-auto max-h-[75vh]">
                  {content ? (
                    <MarkdownRenderer content={content} />
                  ) : (
                    <p className="text-sm text-gray-400">
                      لا يوجد محتوى للمعاينة
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <span>المالك: {initialProposal.owner}</span>
                <span>•</span>
                <Link
                  to="/rfp/$rfpId"
                  params={{ rfpId: initialProposal.rfpId }}
                  className="text-primary-600 hover:text-primary-700"
                >
                  {initialProposal.rfpTitle}
                </Link>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!content.trim()) {
                    alert('يجب كتابة محتوى المقترح أولاً')
                    return
                  }
                  setShowWorkflowModal(true)
                }}
                className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-700 transition-colors"
              >
                إرسال لسير العمل
              </button>
            </div>
          </div>

          {/* AI Chat Sidebar */}
          {chatOpen && (
            <div className="w-96 shrink-0">
              <div className="sticky top-6 rounded-xl border border-purple-200 bg-white shadow-sm flex flex-col" style={{ height: 'calc(100vh - 220px)' }}>
                <div className="border-b border-purple-100 bg-purple-50 px-4 py-3 rounded-t-xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-purple-900 flex items-center gap-2">
                        <span>🤖</span>
                        مساعد التعديل
                      </h3>
                      <p className="text-xs text-purple-600 mt-0.5">
                        اطلب تعديلات على المسودة وسيقوم الذكاء الاصطناعي بتنفيذها
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setChatOpen(false)}
                      className="rounded-lg p-1.5 text-purple-400 hover:text-purple-600 hover:bg-purple-100 transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {chatMessages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center px-4">
                      <div className="text-4xl mb-3">✨</div>
                      <p className="text-sm font-medium text-gray-700 mb-2">
                        كيف يمكنني مساعدتك؟
                      </p>
                      <p className="text-xs text-gray-400 leading-relaxed mb-4">
                        اكتب تعليماتك وسأقوم بتعديل المسودة مباشرة
                      </p>
                      <div className="space-y-2 w-full">
                        {[
                          'اجعل الملخص التنفيذي أكثر تفصيلاً',
                          'أضف جدول زمني تفصيلي للمراحل',
                          'حسّن قسم العرض المالي',
                        ].map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => {
                              setChatInput(suggestion)
                              chatInputRef.current?.focus()
                            }}
                            className="w-full text-right rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-600 hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 transition-colors"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {chatMessages.map((msg, i) => (
                    <div
                      key={i}
                      className={`rounded-lg p-3 text-sm ${
                        msg.role === 'user'
                          ? 'bg-purple-50 text-purple-900 mr-6 border border-purple-100'
                          : 'bg-gray-50 text-gray-800 ml-6 border border-gray-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-xs font-medium">
                          {msg.role === 'user' ? '👤 أنت' : '🤖 المساعد'}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">
                        {msg.content}
                      </p>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="bg-gray-50 rounded-lg p-3 ml-6 border border-gray-100">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-xs font-medium">🤖 المساعد</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex gap-1">
                          <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                        <span className="text-xs text-gray-500">جاري تعديل المسودة...</span>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="border-t border-purple-100 p-3">
                  <div className="flex gap-2">
                    <input
                      ref={chatInputRef}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault()
                          handleChatSend()
                        }
                      }}
                      placeholder="اكتب تعديلاتك هنا..."
                      disabled={chatLoading || generating}
                      className="flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={handleChatSend}
                      disabled={chatLoading || generating || !chatInput.trim()}
                      className="rounded-lg bg-purple-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50 transition-colors"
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
