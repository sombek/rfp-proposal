import { createServerFn } from '@tanstack/react-start'
import { getRfps, getRfpById } from '~/lib/storage'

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
