export interface CompanyProfile {
  id: string
  name: string
  description: string
  sector: string
  employees: number
  founded: string
  address: string
  phone: string
  email: string
  website: string
  capabilities: string[]
  certifications: string[]
  previousProjects: PreviousProject[]
}

export interface PreviousProject {
  name: string
  client: string
  year: string
  description: string
}

export interface RFP {
  id: string
  title: string
  referenceNumber: string
  entity: string
  description: string
  requirements: string[]
  budget: string
  deadline: string
  category: string
  status: 'open' | 'closed'
  publishDate: string
  deliverables: string[]
  evaluationCriteria: { criterion: string; weight: number }[]
}

export type ProposalStatus =
  | 'draft'
  | 'review'
  | 'in_workflow'
  | 'approved'
  | 'rejected'
  | 'returned'

export interface Proposal {
  id: string
  rfpId: string
  rfpTitle: string
  title: string
  content: string
  status: ProposalStatus
  owner: string
  createdAt: string
  updatedAt: string
  currentStepIndex: number
  workflowSteps: WorkflowStep[]
  sla: {
    totalDays: number
    startDate: string
    dueDate: string
  }
  history: HistoryEntry[]
}

export type WorkflowStepStatus =
  | 'pending'
  | 'in_progress'
  | 'approved'
  | 'returned'
  | 'skipped'

export interface WorkflowStep {
  id: string
  name: string
  department: string
  assignee: string
  status: WorkflowStepStatus
  comments: string
  returnReason?: string
  startedAt?: string
  completedAt?: string
  edits?: string
}

export interface HistoryEntry {
  id: string
  timestamp: string
  action: string
  user: string
  department?: string
  details: string
  changes?: { field: string; oldValue: string; newValue: string }[]
}

export interface WorkflowConfig {
  id: string
  name: string
  steps: WorkflowStepConfig[]
}

export interface WorkflowStepConfig {
  name: string
  department: string
  assignee: string
  slaDays: number
}
