import { createServerFn } from '@tanstack/react-start'
import {
  getProposals,
  getProposalById,
  saveProposal,
  getRfpById,
  getCompanyProfile,
  getWorkflowConfigs,
} from '~/lib/storage'
import { generateProposalDraft } from '~/lib/ai'
import type { Proposal, HistoryEntry, WorkflowStep, RiskItem } from '~/lib/types'

export const fetchProposals = createServerFn({ method: 'GET' }).handler(
  async () => {
    return getProposals()
  },
)

export const fetchProposalById = createServerFn({ method: 'GET' })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const proposal = await getProposalById(data.id)
    if (!proposal) throw new Error('Proposal not found')
    return proposal
  })

export const createProposal = createServerFn({ method: 'POST' })
  .inputValidator((data: { rfpId: string }) => data)
  .handler(async ({ data }) => {
    const rfp = await getRfpById(data.rfpId)
    if (!rfp) throw new Error('RFP not found')

    const now = new Date().toISOString()
    const id = `proposal-${Date.now()}`

    const proposal: Proposal = {
      id,
      rfpId: rfp.id,
      rfpTitle: rfp.title,
      title: `عرض فني ومالي - ${rfp.title}`,
      content: '',
      status: 'draft',
      owner: 'أحمد المطيري',
      createdAt: now,
      updatedAt: now,
      currentStepIndex: -1,
      workflowSteps: [],
      sla: {
        totalDays: 14,
        startDate: now,
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      },
      history: [
        {
          id: `h-${Date.now()}`,
          timestamp: now,
          action: 'إنشاء المقترح',
          user: 'أحمد المطيري',
          details: `تم إنشاء مسودة مقترح لطلب العرض: ${rfp.title}`,
        },
      ],
    }

    await saveProposal(proposal)
    return proposal
  })

export const generateDraft = createServerFn({ method: 'POST' })
  .inputValidator((data: { proposalId: string }) => data)
  .handler(async ({ data }) => {
    const proposal = await getProposalById(data.proposalId)
    if (!proposal) throw new Error('Proposal not found')

    const rfp = await getRfpById(proposal.rfpId)
    if (!rfp) throw new Error('RFP not found')

    const company = await getCompanyProfile()

    const draft = await generateProposalDraft(
      rfp.title,
      rfp.description,
      rfp.requirements,
      rfp.deliverables,
      rfp.budget,
      company.name,
      company.description,
      company.capabilities,
      company.certifications,
      company.previousProjects,
    )

    const now = new Date().toISOString()
    proposal.content = draft
    proposal.updatedAt = now
    proposal.history.push({
      id: `h-${Date.now()}`,
      timestamp: now,
      action: 'توليد المسودة بالذكاء الاصطناعي',
      user: 'النظام',
      details: 'تم توليد مسودة المقترح باستخدام الذكاء الاصطناعي',
    })

    await saveProposal(proposal)
    return proposal
  })

export const saveDraftContent = createServerFn({ method: 'POST' })
  .inputValidator((data: { proposalId: string; content: string; isAiGenerated?: boolean }) => data)
  .handler(async ({ data }) => {
    const proposal = await getProposalById(data.proposalId)
    if (!proposal) throw new Error('Proposal not found')

    const now = new Date().toISOString()
    proposal.content = data.content
    proposal.updatedAt = now
    proposal.history.push({
      id: `h-${Date.now()}`,
      timestamp: now,
      action: data.isAiGenerated ? 'توليد المسودة بالذكاء الاصطناعي' : 'تعديل المسودة',
      user: data.isAiGenerated ? 'النظام' : proposal.owner,
      details: data.isAiGenerated
        ? 'تم توليد مسودة المقترح باستخدام الذكاء الاصطناعي'
        : 'تم تعديل محتوى المقترح',
    })

    await saveProposal(proposal)
    return proposal
  })

export const updateProposalContent = createServerFn({ method: 'POST' })
  .inputValidator((data: { proposalId: string; content: string }) => data)
  .handler(async ({ data }) => {
    const proposal = await getProposalById(data.proposalId)
    if (!proposal) throw new Error('Proposal not found')

    const now = new Date().toISOString()
    proposal.content = data.content
    proposal.updatedAt = now
    proposal.history.push({
      id: `h-${Date.now()}`,
      timestamp: now,
      action: 'تعديل المسودة',
      user: proposal.owner,
      details: 'تم تعديل محتوى المقترح',
    })

    await saveProposal(proposal)
    return proposal
  })

export const submitForReview = createServerFn({ method: 'POST' })
  .inputValidator((data: { proposalId: string }) => data)
  .handler(async ({ data }) => {
    const proposal = await getProposalById(data.proposalId)
    if (!proposal) throw new Error('Proposal not found')

    const now = new Date().toISOString()
    proposal.status = 'review'
    proposal.updatedAt = now
    proposal.history.push({
      id: `h-${Date.now()}`,
      timestamp: now,
      action: 'إرسال للمراجعة',
      user: proposal.owner,
      details: 'تم إرسال المقترح للمراجعة قبل بدء سير العمل',
    })

    await saveProposal(proposal)
    return proposal
  })

export const startWorkflow = createServerFn({ method: 'POST' })
  .inputValidator((data: { proposalId: string; workflowConfigId: string }) => data)
  .handler(async ({ data }) => {
    const proposal = await getProposalById(data.proposalId)
    if (!proposal) throw new Error('Proposal not found')

    const configs = await getWorkflowConfigs()
    const config = configs.find((c) => c.id === data.workflowConfigId)
    if (!config) throw new Error('Workflow config not found')

    const now = new Date().toISOString()

    const steps: WorkflowStep[] = config.steps.map((s, i) => ({
      id: `ws-${Date.now()}-${i}`,
      name: s.name,
      department: s.department,
      assignee: s.assignee,
      status: i === 0 ? 'in_progress' : 'pending',
      comments: '',
      startedAt: i === 0 ? now : undefined,
    }))

    proposal.status = 'in_workflow'
    proposal.currentStepIndex = 0
    proposal.workflowSteps = steps
    proposal.updatedAt = now

    let totalSlaDays = 0
    for (const s of config.steps) totalSlaDays += s.slaDays
    proposal.sla = {
      totalDays: totalSlaDays,
      startDate: now,
      dueDate: new Date(
        Date.now() + totalSlaDays * 24 * 60 * 60 * 1000,
      ).toISOString(),
    }

    proposal.history.push({
      id: `h-${Date.now()}`,
      timestamp: now,
      action: 'بدء سير العمل',
      user: proposal.owner,
      details: `تم بدء سير العمل: ${config.name}`,
    })

    await saveProposal(proposal)
    return proposal
  })

export const saveRiskSummary = createServerFn({ method: 'POST' })
  .inputValidator((data: { proposalId: string; riskSummary: RiskItem[] }) => data)
  .handler(async ({ data }) => {
    const proposal = await getProposalById(data.proposalId)
    if (!proposal) throw new Error('Proposal not found')

    proposal.riskSummary = data.riskSummary
    proposal.updatedAt = new Date().toISOString()

    await saveProposal(proposal)
    return proposal
  })
