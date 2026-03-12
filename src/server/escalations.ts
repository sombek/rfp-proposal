import { createServerFn } from '@tanstack/react-start'
import {
  getEscalations,
  getEscalationById,
  saveEscalation,
  getProposalById,
} from '~/lib/storage'
import type { Escalation, EscalationComment } from '~/lib/types'

export const fetchEscalations = createServerFn({ method: 'GET' }).handler(
  async () => {
    return getEscalations()
  },
)

export const createEscalation = createServerFn({ method: 'POST' })
  .inputValidator(
    (data: {
      proposalId: string
      toDepartment: string
      toUser: string
      reason: string
      priority: 'low' | 'medium' | 'high' | 'critical'
      relatedStepId?: string
    }) => data,
  )
  .handler(async ({ data }) => {
    const proposal = await getProposalById(data.proposalId)
    if (!proposal) throw new Error('Proposal not found')

    const now = new Date().toISOString()
    const escalation: Escalation = {
      id: `esc-${Date.now()}`,
      proposalId: proposal.id,
      proposalTitle: proposal.title,
      fromDepartment: 'إدارة المقترحات',
      toDepartment: data.toDepartment,
      fromUser: proposal.owner,
      toUser: data.toUser,
      reason: data.reason,
      priority: data.priority,
      status: 'open',
      createdAt: now,
      relatedStepId: data.relatedStepId,
      comments: [
        {
          id: `esc-c-${Date.now()}`,
          user: proposal.owner,
          department: 'إدارة المقترحات',
          content: data.reason,
          timestamp: now,
        },
      ],
    }

    await saveEscalation(escalation)
    return escalation
  })

export const acknowledgeEscalation = createServerFn({ method: 'POST' })
  .inputValidator((data: { escalationId: string }) => data)
  .handler(async ({ data }) => {
    const escalation = await getEscalationById(data.escalationId)
    if (!escalation) throw new Error('Escalation not found')

    escalation.status = 'acknowledged'
    escalation.acknowledgedAt = new Date().toISOString()

    await saveEscalation(escalation)
    return escalation
  })

export const resolveEscalation = createServerFn({ method: 'POST' })
  .inputValidator((data: { escalationId: string; resolution: string }) => data)
  .handler(async ({ data }) => {
    const escalation = await getEscalationById(data.escalationId)
    if (!escalation) throw new Error('Escalation not found')

    const now = new Date().toISOString()
    escalation.status = 'resolved'
    escalation.resolvedAt = now
    escalation.resolution = data.resolution
    escalation.comments.push({
      id: `esc-c-${Date.now()}`,
      user: escalation.toUser,
      department: escalation.toDepartment,
      content: `تم الحل: ${data.resolution}`,
      timestamp: now,
    })

    await saveEscalation(escalation)
    return escalation
  })

export const addEscalationComment = createServerFn({ method: 'POST' })
  .inputValidator(
    (data: {
      escalationId: string
      user: string
      department: string
      content: string
    }) => data,
  )
  .handler(async ({ data }) => {
    const escalation = await getEscalationById(data.escalationId)
    if (!escalation) throw new Error('Escalation not found')

    escalation.comments.push({
      id: `esc-c-${Date.now()}`,
      user: data.user,
      department: data.department,
      content: data.content,
      timestamp: new Date().toISOString(),
    })

    await saveEscalation(escalation)
    return escalation
  })
