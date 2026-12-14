export type Language = 'en' | 'hi' | 'mr';

export type UserRole = 'jeweller' | 'munim' | 'karigar' | 'auditor';

export type FontScale = 'normal' | 'large' | 'xlarge';

export type EntryType =
  | 'ISSUE'
  | 'RETURN_ITEM'
  | 'RETURN_SCRAP'
  | 'GHAT_AGREEMENT'
  | 'GHAT_APPROVED'
  | 'SETTLEMENT_GOLD'
  | 'SETTLEMENT_CASH'
  | 'DISPUTE_ADJUSTMENT';

export type EntryStatus =
  | 'DRAFT'
  | 'AWAITING_COUNTERSIGN'
  | 'COUNTERSIGNED'
  | 'CONTESTED';

export type DesignCategory =
  | 'chain'
  | 'bangle'
  | 'necklace_set'
  | 'filigree'
  | 'casting'
  | 'ring'
  | 'other';

export type ContestReason = 'weight' | 'purity' | 'design' | 'date' | 'ghat';

export type DeadlineRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type AgentModule =
  | 'INTAKE'
  | 'RECONCILER'
  | 'WASTAGE'
  | 'DEADLINE'
  | 'SETTLEMENT'
  | 'DISPUTE'
  | 'TRUST_PROFILE';

export interface LocalizedText {
  en: string;
  hi: string;
  mr: string;
}

export interface LedgerEntry {
  id: string;
  orderId: string;
  shopId: string;
  karigarId: string;
  type: EntryType;
  weight_mg: number; // Integer milligrams ONLY
  purity_ppt: number; // Parts per thousand (e.g. 916, 999, 750, 585, or custom)
  fine_mg: number; // Math.round(weight_mg * purity_ppt / 1000)
  cashAmountInr?: number; // For SETTLEMENT_CASH
  timestamp: string; // ISO string
  notes: string;
  notesLocalized?: LocalizedText;
  scalePhotoUrl?: string; // Data URL of uploaded or simulated scale display photo
  status: EntryStatus;
  createdBy: 'jeweller' | 'karigar';
  counterSignedBy?: 'jeweller' | 'karigar';
  counterSignedAt?: string;
  contestReason?: ContestReason;
  contestNote?: string;
  prevHash: string;
  hash: string;
}

export interface Order {
  id: string;
  code: string;
  shopId: string;
  karigarId: string;
  category: DesignCategory;
  title: LocalizedText;
  occasion: LocalizedText;
  createdAt: string;
  dueDate: string; // YYYY-MM-DD
  progressPct: number; // 0 to 100
  agreedGhatPct: number; // e.g., 1.0 means 1.0%
  labourRateInr: number;
  labourBasis: 'per_gram' | 'per_piece';
  pieceCount: number;
  status: 'ACTIVE' | 'READY_TO_SETTLE' | 'SETTLED' | 'DISPUTED';
  backupKarigarId?: string;
  backupApproved?: boolean;
  nudgeSentAt?: string;
  completedOnTime?: boolean;
}

export interface ShopRelationship {
  shopName: string;
  city: string;
  years: number;
}

export interface Karigar {
  id: string;
  name: string;
  nameDevanagari: string;
  phone: string;
  city: string;
  specialties: DesignCategory[];
  yearsWithShop: number;
  pastOrdersCompleted: number;
  pastOnTimeOrders: number;
  historicalFestivalDelayRate: number; // 0 to 1
  historicalAvgGhatDiffPct: number; // e.g. -0.05 means 0.05% better than agreed
  historicalPaymentDelayDays: number; // average days shop delayed paying majoori
  relationships: ShopRelationship[];
  trustSharingEnabled: boolean; // Karigar OWNS this consent toggle
  trustSharedWith: string[]; // Shop names / lenders consented
}

export interface SettlementRecord {
  id: string;
  orderId: string;
  karigarId: string;
  createdAt: string;
  fineIssuedMg: number;
  fineReturnedItemsMg: number;
  fineReturnedScrapMg: number;
  allowedGhatMg: number;
  actualLossMg: number;
  approvedGhatDeductionMg: number;
  netGoldPositionMg: number; // Positive = karigar owes jeweller; Negative = jeweller owes karigar
  labourGrossInr: number;
  ghatDeductionInr: number;
  netCashPayableInr: number; // Labour minus cash ghat deduction
  goldRate22kPerGram: number;
  fineRate24kPerGram: number;
  jewellerApproved: boolean;
  jewellerApprovedAt?: string;
  karigarApproved: boolean;
  karigarApprovedAt?: string;
  paymentDueDate: string;
  paidAt?: string;
  status: 'DRAFT' | 'AWAITING_BOTH' | 'SETTLED';
}

export interface GhatCheckProposal {
  id: string;
  orderId: string;
  karigarId: string;
  createdAt: string;
  issuedFineMg: number;
  returnedFineMg: number;
  allowedGhatPct: number;
  allowedGhatMg: number;
  actualLossPct: number;
  actualLossMg: number;
  excessGhatMg: number;
  jewellerDecision: 'PENDING' | 'ACCEPTED' | 'CONTESTED' | 'REWEIGH_REQUESTED';
  karigarDecision: 'PENDING' | 'ACCEPTED' | 'CONTESTED' | 'REWEIGH_REQUESTED';
  resolved: boolean;
}

export interface DisputeCase {
  id: string;
  orderId: string;
  karigarId: string;
  entryId: string;
  createdAt: string;
  jewellerClaimMg: number;
  karigarClaimMg: number;
  differenceMg: number;
  purityPpt: number;
  reason: ContestReason;
  suggestedResolution: LocalizedText;
  proposedSplitMg: number;
  jewellerAccepted: boolean;
  karigarAccepted: boolean;
  status: 'OPEN' | 'RESOLVED';
}

export interface AgentLogEntry {
  id: string;
  agent: AgentModule;
  timestamp: string;
  summary: LocalizedText;
  reasoning: LocalizedText;
  humanGate: LocalizedText;
  gateStatus: 'PASSED' | 'WAITING_HUMAN' | 'NO_GATE_DETERMINISTIC' | 'CONTESTED';
  relatedOrderId?: string;
  relatedEntryId?: string;
  contestedByUser?: boolean;
  contestNote?: string;
}

export interface ChatMessage {
  id: string;
  karigarId: string;
  sender: 'jeweller' | 'karigar' | 'system';
  timestamp: string;
  text: string;
  audioDurationSec?: number;
  transcript?: string;
  linkedEntryId?: string;
}

export interface MSMEValidationData {
  useNAFallback: boolean;
  jewellersInterviewed: string;
  karigarsInterviewed: string;
  clusterName: string;
  whatTheySaid: string;
  howProductChanged: string;
}

export interface ParsedIssueResult {
  karigarNameRaw?: string;
  matchedKarigarId?: string;
  weightGrams?: number;
  weightMg?: number;
  purityPpt?: number;
  category?: DesignCategory;
  occasion?: string;
  dueDate?: string;
  confidenceFields: string[];
  rawText: string;
}

export type FieldNoteRole = 'jeweller' | 'karigar';
export type ProductChangeStatus = 'Idea' | 'Built' | 'Validated';

export interface FieldNote {
  id: string;
  date: string; // YYYY-MM-DD
  cluster: string;
  role: FieldNoteRole;
  yearsInTrade: number;
  counterpartyCount: number; // # karigars (if jeweller) or # jewellers (if karigar)
  monthlyGoldVolumeGrams: number;
  currentTracking: string;
  usualGhatByDesign: string;
  disputesPerYear: number;
  avgPaymentDelayDays: number;
  biggestPain: string;
  willingnessToPayInr: number;
  quotes: string;
  productChangeCaused: string;
  linkedFeature: string;
  changeStatus: ProductChangeStatus;
  isSample?: boolean;
  createdAt: string;
}

export interface RoiAssumptions {
  numKarigars: number;
  avgGoldOutPerKarigarGrams: number;
  goldRate22kPerGram: number;
  disputesPerYear: number;
  avgDisputeValueInr: number;
  disputeReductionPct: number; // assumption
  reconcileHoursPerMonth: number;
  hoursSavedPct: number; // assumption
  staffHourlyCostInr: number;
  monthlyFeePerShopInr: number;
  // Business model unit economics assumptions
  cacInr: number;
  costToServeMonthlyInr: number;
  fixedMonthlyOpsInr: number;
  upiFeeMonthlyPerShopInr: number;
  refinerMonthlyPerShopInr: number;
  benchmarkMonthlyPerShopInr: number;
  lenderConsentMonthlyPerShopInr: number;
}

export interface PilotConfig {
  shopName: string;
  cluster: string;
  startDate: string;
  karigarsOnboarded: number;
  shopConsentToShareReport: boolean;
  baselineDisputesPerMonth: number;
  baselineUnreconciledFineGrams: number;
  baselineAvgDaysToSettle: number;
  baselineOnTimePct: number;
  baselineCountersignWithin24hPct: number;
  whatsappInviteSent: boolean;
}

export interface SyncQueueItem {
  id: string;
  table:
    | 'orders'
    | 'ledger_entries'
    | 'approvals'
    | 'disputes'
    | 'trust_consents'
    | 'agent_actions'
    | 'field_notes';
  op: 'INSERT' | 'UPSERT';
  payload: Record<string, unknown>;
  createdAt: string;
  attempts: number;
}

export interface AuthSession {
  mode: 'demo_otp' | 'supabase_otp';
  phone: string;
  verifiedAt: string;
  userId: string;
  role: UserRole;
  linkedShopIds: string[];
}

export interface DataDeletionRequest {
  id: string;
  requestedAt: string;
  phoneOrParty: string;
  reason: string;
  status: 'LOGGED_LOCALLY' | 'SUBMITTED';
}
