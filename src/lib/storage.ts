import { readFile, writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import type { CompanyProfile, RFP, Proposal, WorkflowConfig, Escalation, Tender, TenderNotification } from './types'
import {
  defaultCompany,
  defaultRfps,
  defaultProposals,
  defaultWorkflowConfigs,
  defaultEscalations,
  defaultTenders,
  defaultNotifications,
} from './dummy-data'

const DATA_DIR = join(process.cwd(), 'data')

async function ensureDataDir() {
  if (!existsSync(DATA_DIR)) {
    await mkdir(DATA_DIR, { recursive: true })
  }
}

export async function readData<T>(
  filename: string,
  defaultValue: T,
): Promise<T> {
  await ensureDataDir()
  const filepath = join(DATA_DIR, filename)
  try {
    const content = await readFile(filepath, 'utf-8')
    return JSON.parse(content)
  } catch {
    await writeFile(filepath, JSON.stringify(defaultValue, null, 2), 'utf-8')
    return defaultValue
  }
}

export async function writeData<T>(
  filename: string,
  data: T,
): Promise<void> {
  await ensureDataDir()
  const filepath = join(DATA_DIR, filename)
  await writeFile(filepath, JSON.stringify(data, null, 2), 'utf-8')
}

export async function getCompanyProfile(): Promise<CompanyProfile> {
  return readData<CompanyProfile>('company.json', defaultCompany)
}

export async function saveCompanyProfile(
  company: CompanyProfile,
): Promise<void> {
  await writeData('company.json', company)
}

export async function getRfps(): Promise<RFP[]> {
  return readData<RFP[]>('rfps.json', defaultRfps)
}

export async function getRfpById(id: string): Promise<RFP | undefined> {
  const rfps = await getRfps()
  return rfps.find((r) => r.id === id)
}

export async function getProposals(): Promise<Proposal[]> {
  return readData<Proposal[]>('proposals.json', defaultProposals)
}

export async function getProposalById(
  id: string,
): Promise<Proposal | undefined> {
  const proposals = await getProposals()
  return proposals.find((p) => p.id === id)
}

export async function saveProposal(proposal: Proposal): Promise<void> {
  const proposals = await getProposals()
  const index = proposals.findIndex((p) => p.id === proposal.id)
  if (index >= 0) {
    proposals[index] = proposal
  } else {
    proposals.push(proposal)
  }
  await writeData('proposals.json', proposals)
}

export async function getWorkflowConfigs(): Promise<WorkflowConfig[]> {
  return readData<WorkflowConfig[]>(
    'workflow-configs.json',
    defaultWorkflowConfigs,
  )
}

export async function saveWorkflowConfigs(
  configs: WorkflowConfig[],
): Promise<void> {
  await writeData('workflow-configs.json', configs)
}

export async function getEscalations(): Promise<Escalation[]> {
  return readData<Escalation[]>('escalations.json', defaultEscalations)
}

export async function getEscalationById(
  id: string,
): Promise<Escalation | undefined> {
  const escalations = await getEscalations()
  return escalations.find((e) => e.id === id)
}

export async function saveEscalation(escalation: Escalation): Promise<void> {
  const escalations = await getEscalations()
  const index = escalations.findIndex((e) => e.id === escalation.id)
  if (index >= 0) {
    escalations[index] = escalation
  } else {
    escalations.push(escalation)
  }
  await writeData('escalations.json', escalations)
}

// ===== Tender Marketplace =====

export async function getTenders(): Promise<Tender[]> {
  return readData<Tender[]>('tenders.json', defaultTenders)
}

export async function getTenderById(id: string): Promise<Tender | undefined> {
  const tenders = await getTenders()
  return tenders.find((t) => t.id === id)
}

export async function saveTender(tender: Tender): Promise<void> {
  const tenders = await getTenders()
  const index = tenders.findIndex((t) => t.id === tender.id)
  if (index >= 0) {
    tenders[index] = tender
  } else {
    tenders.push(tender)
  }
  await writeData('tenders.json', tenders)
}

export async function saveTenders(tenders: Tender[]): Promise<void> {
  await writeData('tenders.json', tenders)
}

export async function getNotifications(): Promise<TenderNotification[]> {
  return readData<TenderNotification[]>('notifications.json', defaultNotifications)
}

export async function saveNotifications(notifications: TenderNotification[]): Promise<void> {
  await writeData('notifications.json', notifications)
}
