export type PurchaseRequestStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'in_progress'
  | 'completed'
  | 'rejected'

export type PurchaseRequestType =
  | 'شراء مباشر'
  | 'خدمة'
  | 'مشروع'
  | 'تجديد عقد'

export type ProcurementMethod =
  | 'منافسة عامة'
  | 'منافسة محدودة'
  | 'شراء مباشر'

export type Department =
  | 'تقنية المعلومات'
  | 'الموارد البشرية'
  | 'المالية'
  | 'التشغيل'

export interface PurchaseRequest {
  id: string
  referenceNumber: string
  title: string
  description: string
  type: PurchaseRequestType
  department: Department
  requestedBy: string
  status: PurchaseRequestStatus
  estimatedValue: number
  procurementMethod: ProcurementMethod
  priority: 'low' | 'medium' | 'high' | 'urgent'
  createdAt: string
  updatedAt: string
  requiredDate: string
  justification: string
  items: PurchaseRequestItem[]
  attachments: number
  pipelineStage: PipelineStage
}

export interface PurchaseRequestItem {
  id: string
  description: string
  quantity: number
  unit: string
  estimatedUnitPrice: number
}

export type PipelineStage =
  | 'new'
  | 'approvals'
  | 'rfx_preparation'
  | 'receiving_offers'
  | 'evaluation'
  | 'awarding'
  | 'contracting'
  | 'execution'

export type RFxType = 'RFP' | 'RFQ' | 'RFI' | 'مزاد عكسي'

export type RFxStatus = 'draft' | 'published' | 'closed' | 'evaluation'

export interface ProcurementRFx {
  id: string
  referenceNumber: string
  title: string
  type: RFxType
  status: RFxStatus
  linkedPurchaseRequestId: string
  publishDate?: string
  closingDate: string
  estimatedValue: number
  vendorsInvited: number
  responsesReceived: number
  createdAt: string
  description: string
}

export type ContractStatus =
  | 'active'
  | 'expired'
  | 'negotiation'

export type ContractType =
  | 'توريد'
  | 'خدمات'
  | 'استشارات'
  | 'صيانة'
  | 'اتفاقية إطارية'

export interface ProcurementContract {
  id: string
  referenceNumber: string
  title: string
  type: ContractType
  status: ContractStatus
  vendorId: string
  vendorName: string
  totalValue: number
  startDate: string
  endDate: string
  completionPercentage: number
  createdAt: string
}

export type VendorClassification =
  | 'توريدات'
  | 'خدمات تقنية'
  | 'استشارات'
  | 'مقاولات'
  | 'خدمات عامة'

export type VendorRegion =
  | 'الرياض'
  | 'جدة'
  | 'الدمام'
  | 'مكة المكرمة'
  | 'المدينة المنورة'
  | 'الخبر'

export interface VendorPerformanceRecord {
  projectName: string
  year: number
  deliveryOnTime: boolean
  qualityRating: number
  notes: string
}

export interface ProcurementVendor {
  id: string
  name: string
  classification: VendorClassification
  region: VendorRegion
  rating: number
  contractsCount: number
  totalContractsValue: number
  registrationDate: string
  status: 'active' | 'suspended' | 'pending'
  contactPerson: string
  phone: string
  email: string
  crNumber: string
  performanceHistory?: VendorPerformanceRecord[]
  reputationNotes?: string
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export type ApprovalEntityType = 'purchase_request' | 'rfx' | 'contract'

export interface ProcurementApproval {
  id: string
  entityType: ApprovalEntityType
  entityId: string
  entityTitle: string
  entityRef: string
  requestedBy: string
  assignedTo: string
  status: ApprovalStatus
  priority: 'low' | 'medium' | 'high' | 'urgent'
  createdAt: string
  dueDate: string
  amount: number
  notes?: string
}

export type UserRole =
  | 'طالب شراء'
  | 'مشتري'
  | 'موافِق'
  | 'قانوني'
  | 'مالي'
  | 'مدير'

export interface ProcurementUser {
  id: string
  name: string
  role: UserRole
  department: Department | 'القانونية' | 'الإدارة العليا'
  email: string
  avatar: string
}

export interface ProcurementActivity {
  id: string
  userId: string
  userName: string
  action: string
  entityType: ApprovalEntityType | 'vendor' | 'approval'
  entityRef: string
  entityTitle: string
  timestamp: string
  icon: string
}
