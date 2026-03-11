import { createServerFn } from '@tanstack/react-start'
import {
  getProposalById,
  saveProposal,
  getWorkflowConfigs,
  saveWorkflowConfigs,
} from '~/lib/storage'
import type { WorkflowConfig, WorkflowStepConfig } from '~/lib/types'

export const fetchWorkflowConfigs = createServerFn({ method: 'GET' }).handler(
  async () => {
    return getWorkflowConfigs()
  },
)

export const saveWorkflowConfig = createServerFn({ method: 'POST' })
  .inputValidator((data: WorkflowConfig) => data)
  .handler(async ({ data }) => {
    const configs = await getWorkflowConfigs()
    const index = configs.findIndex((c) => c.id === data.id)
    if (index >= 0) {
      configs[index] = data
    } else {
      configs.push(data)
    }
    await saveWorkflowConfigs(configs)
    return data
  })

export const deleteWorkflowConfig = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const configs = await getWorkflowConfigs()
    const filtered = configs.filter((c) => c.id !== data.id)
    await saveWorkflowConfigs(filtered)
    return { success: true }
  })

export const approveWorkflowStep = createServerFn({ method: 'POST' })
  .inputValidator(
    (data: { proposalId: string; stepId: string; comments: string; edits?: string }) =>
      data,
  )
  .handler(async ({ data }) => {
    const proposal = await getProposalById(data.proposalId)
    if (!proposal) throw new Error('Proposal not found')

    const stepIndex = proposal.workflowSteps.findIndex(
      (s) => s.id === data.stepId,
    )
    if (stepIndex < 0) throw new Error('Step not found')

    const now = new Date().toISOString()
    const step = proposal.workflowSteps[stepIndex]

    step.status = 'approved'
    step.comments = data.comments
    step.completedAt = now
    if (data.edits) step.edits = data.edits

    proposal.history.push({
      id: `h-${Date.now()}`,
      timestamp: now,
      action: `موافقة: ${step.name}`,
      user: step.assignee,
      department: step.department,
      details: data.comments || 'تمت الموافقة',
    })

    const nextIndex = stepIndex + 1
    if (nextIndex < proposal.workflowSteps.length) {
      proposal.currentStepIndex = nextIndex
      proposal.workflowSteps[nextIndex].status = 'in_progress'
      proposal.workflowSteps[nextIndex].startedAt = now
    } else {
      proposal.status = 'approved'
      proposal.currentStepIndex = proposal.workflowSteps.length
      proposal.history.push({
        id: `h-${Date.now() + 1}`,
        timestamp: now,
        action: 'اعتماد نهائي',
        user: 'النظام',
        details: 'تم اعتماد المقترح نهائياً بعد إتمام جميع خطوات سير العمل',
      })
    }

    proposal.updatedAt = now
    await saveProposal(proposal)
    return proposal
  })

export const returnWorkflowStep = createServerFn({ method: 'POST' })
  .inputValidator(
    (data: {
      proposalId: string
      stepId: string
      reason: string
      returnToStepIndex: number
    }) => data,
  )
  .handler(async ({ data }) => {
    const proposal = await getProposalById(data.proposalId)
    if (!proposal) throw new Error('Proposal not found')

    const stepIndex = proposal.workflowSteps.findIndex(
      (s) => s.id === data.stepId,
    )
    if (stepIndex < 0) throw new Error('Step not found')

    const now = new Date().toISOString()
    const step = proposal.workflowSteps[stepIndex]

    step.status = 'returned'
    step.returnReason = data.reason
    step.completedAt = now

    for (let i = data.returnToStepIndex; i < stepIndex; i++) {
      proposal.workflowSteps[i].status = 'pending'
      proposal.workflowSteps[i].comments = ''
      proposal.workflowSteps[i].completedAt = undefined
      proposal.workflowSteps[i].startedAt = undefined
    }

    if (data.returnToStepIndex >= 0 && data.returnToStepIndex < proposal.workflowSteps.length) {
      proposal.workflowSteps[data.returnToStepIndex].status = 'in_progress'
      proposal.workflowSteps[data.returnToStepIndex].startedAt = now
      proposal.currentStepIndex = data.returnToStepIndex
    } else {
      proposal.status = 'returned'
      proposal.currentStepIndex = -1
    }

    proposal.updatedAt = now
    proposal.history.push({
      id: `h-${Date.now()}`,
      timestamp: now,
      action: `إرجاع: ${step.name}`,
      user: step.assignee,
      department: step.department,
      details: `سبب الإرجاع: ${data.reason}`,
    })

    await saveProposal(proposal)
    return proposal
  })
