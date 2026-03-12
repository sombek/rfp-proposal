import { createServerFn } from '@tanstack/react-start'
import { getRfps, getRfpById, getCompanyProfile, getProposals } from '~/lib/storage'
import { estimateRfpTime, estimateRfpTimeWithAI } from '~/lib/ai'
import type { RfpTimeEstimate } from '~/lib/types'

export const fetchRfps = createServerFn({ method: 'GET' }).handler(
  async () => {
    return getRfps()
  },
)

export const fetchRfpById = createServerFn({ method: 'GET' })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const rfp = await getRfpById(data.id)
    if (!rfp) throw new Error('RFP not found')
    return rfp
  })

export const fetchRfpsWithEstimates = createServerFn({ method: 'GET' }).handler(
  async () => {
    const [rfps, company, proposals] = await Promise.all([
      getRfps(),
      getCompanyProfile(),
      getProposals(),
    ])

    const rfpsWithEstimates = rfps.map((rfp) => ({
      ...rfp,
      timeEstimate: estimateRfpTime(rfp, company, proposals),
    }))

    return rfpsWithEstimates
  },
)

export const fetchRfpEstimateAI = createServerFn({ method: 'GET' })
  .inputValidator((data: { rfpId: string }) => data)
  .handler(async ({ data }): Promise<RfpTimeEstimate> => {
    const [rfp, company, proposals] = await Promise.all([
      getRfpById(data.rfpId),
      getCompanyProfile(),
      getProposals(),
    ])
    if (!rfp) throw new Error('RFP not found')
    return estimateRfpTimeWithAI(rfp, company, proposals)
  })
