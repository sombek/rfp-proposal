import { createServerFn } from '@tanstack/react-start'
import { getCompanyProfile, saveCompanyProfile } from '~/lib/storage'
import { chatWithAI } from '~/lib/ai'
import type { CompanyProfile } from '~/lib/types'

export const fetchCompany = createServerFn({ method: 'GET' }).handler(
  async () => {
    return getCompanyProfile()
  },
)

export const updateCompany = createServerFn({ method: 'POST' })
  .inputValidator((data: CompanyProfile) => data)
  .handler(async ({ data }) => {
    await saveCompanyProfile(data)
    return data
  })

export const companyChatAI = createServerFn({ method: 'POST' })
  .inputValidator((data: { message: string }) => data)
  .handler(async ({ data }) => {
    const company = await getCompanyProfile()
    const context = JSON.stringify(company, null, 2)
    const response = await chatWithAI(data.message, context)
    return { response }
  })
