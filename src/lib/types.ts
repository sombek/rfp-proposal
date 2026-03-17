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
  budgetAmount: number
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

export type ProposalOutcome = 'won' | 'lost' | 'pending' | 'withdrawn'

export interface RiskItem {
  title: string
  description: string
  severity: 'high' | 'medium' | 'low'
  mitigation: string
}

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
  riskSummary?: RiskItem[]
  outcome?: ProposalOutcome
  submittedAt?: string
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

export type EscalationPriority = 'low' | 'medium' | 'high' | 'critical'
export type EscalationStatus = 'open' | 'acknowledged' | 'resolved' | 'closed'

export interface Escalation {
  id: string
  proposalId: string
  proposalTitle: string
  fromDepartment: string
  toDepartment: string
  fromUser: string
  toUser: string
  reason: string
  priority: EscalationPriority
  status: EscalationStatus
  createdAt: string
  acknowledgedAt?: string
  resolvedAt?: string
  resolution?: string
  relatedStepId?: string
  comments: EscalationComment[]
}

export interface EscalationComment {
  id: string
  user: string
  department: string
  content: string
  timestamp: string
}

export type EstimateDifficulty = 'easy' | 'medium' | 'hard' | 'complex'

export interface EstimateFactor {
  name: string
  impact: 'positive' | 'neutral' | 'negative'
  description: string
}

export interface EstimateBreakdown {
  phase: string
  days: number
  description: string
}

export interface RfpTimeEstimate {
  totalDays: number
  difficulty: EstimateDifficulty
  confidencePercent: number
  factors: EstimateFactor[]
  breakdown: EstimateBreakdown[]
  summary: string
  aiEnhanced: boolean
}

// ===== Tender Marketplace Types =====

export type TenderPlatform = 'اعتماد' | 'نوبكو' | 'أرامكو' | 'STC' | 'أخرى'
export type TenderStatus = 'مفتوحة' | 'تنتهي قريباً' | 'منتهية' | 'قيد الإعداد'
export type TenderCompetitionType = 'عامة' | 'محدودة المدعوين' | 'شراء مباشر'
export type TenderSector =
  | 'تقنية معلومات'
  | 'اتصالات'
  | 'أمن سيبراني'
  | 'تحول رقمي'
  | 'بنية تحتية'
  | 'أخرى'

export interface RequirementMatch {
  requirement: string
  source: 'boq' | 'qualification'
  matchedCapability?: string
  matchStatus: 'مطابق' | 'فجوة' | 'مورد مقترح'
  matchScore?: number
}

export interface TenderMatchAnalysis {
  overall: number
  products: number
  experience: number
  team: number
  suppliers: number
  strengths: string[]
  gaps: string[]
  recommendation: string
  /** تفاصيل مطابقة كل متطلب لمنتجاتنا وخدماتنا */
  requirementMatches?: RequirementMatch[]
}

export interface TenderBOQItem {
  id: string
  description: string
  quantity: number
  unit: string
  coverageStatus: 'مغطى' | 'فجوة' | 'مورد مقترح'
  suggestedSupplier?: string
  /** منتج/خدمة مطابقة من شركتنا (عندما coverageStatus = مغطى) */
  matchedCapability?: string
}

export interface TenderDocument {
  id: string
  name: string
  type: string
  url?: string
}

export interface Tender {
  id: string
  competitionNumber: string
  title: string
  entity: string
  platform: TenderPlatform
  sector: TenderSector
  competitionType: TenderCompetitionType
  description: string
  scopeOfWork: string
  qualificationRequirements: string[]
  estimatedValue?: number
  submissionDeadline: string
  envelopeOpenDate?: string
  publishDate: string
  conditionsBookletPrice?: number
  conditionsBookletDeadline?: string
  executionDuration?: string
  initialGuarantee?: number
  directLink?: string
  status: TenderStatus
  // TODO: Replace with AI matching engine
  matchScore: number
  matchAnalysis: TenderMatchAnalysis
  boqItems: TenderBOQItem[]
  documents: TenderDocument[]
  linkedProposalId?: string
  isBookmarked: boolean
}

export interface TenderNotification {
  id: string
  tenderId: string
  tenderTitle: string
  entity: string
  type: 'high_match' | 'deadline_7days' | 'deadline_3days' | 'deadline_1day'
  message: string
  matchScore?: number
  createdAt: string
  isRead: boolean
}
