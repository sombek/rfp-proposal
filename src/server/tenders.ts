import { createServerFn } from '@tanstack/react-start'
import {
  getTenders,
  getTenderById,
  saveTender,
  saveTenders,
  getNotifications,
  saveNotifications,
  saveProposal,
} from '~/lib/storage'
import type { Proposal, TenderNotification } from '~/lib/types'

export const fetchTenders = createServerFn({ method: 'GET' }).handler(
  async () => {
    return getTenders()
  },
)

export const fetchTenderById = createServerFn({ method: 'GET' })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const tender = await getTenderById(data.id)
    if (!tender) throw new Error('Tender not found')
    return tender
  })

export const toggleBookmark = createServerFn({ method: 'POST' })
  .inputValidator((data: { tenderId: string }) => data)
  .handler(async ({ data }) => {
    const tender = await getTenderById(data.tenderId)
    if (!tender) throw new Error('Tender not found')
    tender.isBookmarked = !tender.isBookmarked
    await saveTender(tender)
    return tender
  })

export const createProposalFromTender = createServerFn({ method: 'POST' })
  .inputValidator((data: { tenderId: string }) => data)
  .handler(async ({ data }) => {
    const tender = await getTenderById(data.tenderId)
    if (!tender) throw new Error('Tender not found')

    const now = new Date().toISOString()
    const proposalId = `proposal-${Date.now()}`

    const proposal: Proposal = {
      id: proposalId,
      rfpId: tender.id,
      rfpTitle: tender.title,
      title: `عرض فني ومالي - ${tender.title}`,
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
          details: `تم إنشاء مسودة مقترح من سوق المناقصات: ${tender.title} — ${tender.entity}`,
        },
      ],
    }

    await saveProposal(proposal)

    tender.status = 'قيد الإعداد'
    tender.linkedProposalId = proposalId
    await saveTender(tender)

    return { proposal, tenderId: tender.id }
  })

export const fetchNotifications = createServerFn({ method: 'GET' }).handler(
  async () => {
    return getNotifications()
  },
)

export const markNotificationsRead = createServerFn({ method: 'POST' }).handler(
  async () => {
    const notifications = await getNotifications()
    const updated = notifications.map((n) => ({ ...n, isRead: true }))
    await saveNotifications(updated)
    return updated
  },
)

export const getHighMatchCount = createServerFn({ method: 'GET' }).handler(
  async () => {
    const tenders = await getTenders()
    return tenders.filter((t) => t.matchScore >= 90 && t.status !== 'منتهية' && t.status !== 'قيد الإعداد').length
  },
)
