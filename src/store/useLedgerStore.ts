import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  INITIAL_22K_RATE,
  INITIAL_AGENT_LOGS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_DISPUTES,
  INITIAL_ENTRIES,
  INITIAL_GHAT_PROPOSALS,
  INITIAL_KARIGARS,
  INITIAL_MSME_VALIDATION,
  INITIAL_ORDERS,
  INITIAL_SETTLEMENTS,
  SHOP_ID,
} from '../data/seedData';
import {
  ChainVerificationReport,
  computeEntryHashSync,
  GENESIS_HASH,
  verifyLedgerChain,
} from '../engine/crypto';
import {
  buildSettlementDraft,
  computeFineMg,
  fineMgToInr,
  mgToGramsStr,
} from '../engine/math';
import {
  PropertyTestSuiteReport,
  runLedgerPropertyTests,
} from '../engine/propertyTests';
import {
  AgentLogEntry,
  AuthSession,
  ChatMessage,
  ContestReason,
  DataDeletionRequest,
  DesignCategory,
  DisputeCase,
  FieldNote,
  FontScale,
  GhatCheckProposal,
  Karigar,
  Language,
  LedgerEntry,
  MSMEValidationData,
  Order,
  PilotConfig,
  ProductChangeStatus,
  RoiAssumptions,
  SettlementRecord,
  SyncQueueItem,
  UserRole,
} from '../engine/types';
import { assertIntegerMg } from '../engine/validation';
import {
  broadcastStateSync,
  storageAdapter,
} from '../services/storageAdapter';

export const DEFAULT_ROI_ASSUMPTIONS: RoiAssumptions = {
  numKarigars: 12,
  avgGoldOutPerKarigarGrams: 65,
  goldRate22kPerGram: INITIAL_22K_RATE,
  disputesPerYear: 6,
  avgDisputeValueInr: 18500,
  disputeReductionPct: 65,
  reconcileHoursPerMonth: 18,
  hoursSavedPct: 60,
  staffHourlyCostInr: 250,
  monthlyFeePerShopInr: 1999,
  cacInr: 4500,
  costToServeMonthlyInr: 320,
  fixedMonthlyOpsInr: 85000,
  upiFeeMonthlyPerShopInr: 250,
  refinerMonthlyPerShopInr: 350,
  benchmarkMonthlyPerShopInr: 200,
  lenderConsentMonthlyPerShopInr: 300,
};

export const DEFAULT_PILOT_CONFIG: PilotConfig = {
  shopName: 'Deshpande & Sons Saraf',
  cluster: 'Pune Sarafa (Laxmi Road)',
  startDate: '2026-10-12',
  karigarsOnboarded: 4,
  shopConsentToShareReport: false,
  baselineDisputesPerMonth: 2.5,
  baselineUnreconciledFineGrams: 1.85,
  baselineAvgDaysToSettle: 11,
  baselineOnTimePct: 74,
  baselineCountersignWithin24hPct: 0,
  whatsappInviteSent: false,
};

interface CreateIssuePayload {
  karigarId: string;
  weightMg: number;
  purityPpt: number;
  category: DesignCategory;
  occasion: string;
  dueDate: string;
  labourRateInr: number;
  labourBasis: 'per_gram' | 'per_piece';
  pieceCount: number;
  agreedGhatPct: number;
  notes: string;
  scalePhotoUrl?: string;
  createdBy?: 'jeweller' | 'karigar';
}

interface RecordReturnPayload {
  orderId: string;
  finishedWeightMg: number;
  finishedPurityPpt: number;
  scrapWeightMg: number;
  scrapPurityPpt: number;
  scalePhotoUrl?: string;
  notes: string;
}

interface LedgerState {
  // UI & Accessibility preferences
  language: Language;
  role: UserRole;
  activeKarigarId: string;
  theme: 'light' | 'dark';
  highContrast: boolean;
  fontScale: FontScale;
  simulatedOffline: boolean;
  goldRate22k: number;

  // Core data
  karigars: Karigar[];
  orders: Order[];
  entries: LedgerEntry[];
  ghatProposals: GhatCheckProposal[];
  disputes: DisputeCase[];
  settlements: SettlementRecord[];
  agentLogs: AgentLogEntry[];
  chatMessages: ChatMessage[];
  msmeValidation: MSMEValidationData;

  // Integrity & tamper demo state
  tamperedEntryId: string | null;
  tamperedOriginalWeightMg: number | null;
  tamperedOriginalFineMg: number | null;
  lastVerification: ChainVerificationReport | null;
  propertyTestsReport: PropertyTestSuiteReport;

  // Guided 3-minute demo story
  demoStoryActive: boolean;
  demoStepIndex: number;

  // Upgrade modules: Field Notes, ROI, Pilot, Sync Queue, Auth, DPDP
  fieldNotes: FieldNote[];
  roiAssumptions: RoiAssumptions;
  pilotConfig: PilotConfig;
  syncQueue: SyncQueueItem[];
  lastSyncedAt: string | null;
  authSession: AuthSession | null;
  deletionRequests: DataDeletionRequest[];

  // Actions — UI
  setLanguage: (lang: Language) => void;
  setRole: (role: UserRole) => void;
  setActiveKarigarId: (id: string) => void;
  toggleTheme: () => void;
  toggleHighContrast: () => void;
  setFontScale: (scale: FontScale) => void;
  toggleSimulatedOffline: () => void;
  setGoldRate22k: (rate: number) => void;
  updateMsmeValidation: (patch: Partial<MSMEValidationData>) => void;

  // Actions — Workflows
  createIssue: (payload: CreateIssuePayload) => { orderId: string; entryId: string };
  counterSignEntry: (entryId: string, signerRole: 'jeweller' | 'karigar') => void;
  contestEntry: (entryId: string, reason: ContestReason, note: string) => void;
  recordReturnAndScrap: (payload: RecordReturnPayload) => {
    itemEntryId: string;
    scrapEntryId?: string;
    proposal?: GhatCheckProposal;
  };
  respondToGhatProposal: (
    proposalId: string,
    party: 'jeweller' | 'karigar',
    decision: 'ACCEPTED' | 'CONTESTED' | 'REWEIGH_REQUESTED'
  ) => void;
  updateOrderProgress: (orderId: string, progressPct: number) => void;
  sendOrderNudge: (orderId: string, message: string) => void;
  approveBackupKarigar: (orderId: string, backupKarigarId: string) => void;
  createOrRefreshSettlement: (orderId: string) => SettlementRecord;
  approveSettlement: (settlementId: string, party: 'jeweller' | 'karigar') => void;
  markSettlementPaid: (settlementId: string) => void;
  acceptDisputeResolution: (disputeId: string, party: 'jeweller' | 'karigar') => void;
  toggleTrustSharing: (karigarId: string) => void;
  addTrustViewer: (karigarId: string, viewerName: string) => void;
  contestAgentLog: (logId: string, note: string) => void;
  addChatMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;

  // Actions — Verification & Tamper Demo
  runChainVerification: () => Promise<ChainVerificationReport>;
  runPropertyTests: () => PropertyTestSuiteReport;
  tamperWithEntry: (entryId?: string) => Promise<ChainVerificationReport>;
  restoreTamperedEntry: () => Promise<ChainVerificationReport>;
  resetDemoData: () => void;

  // Actions — 3-Minute Demo Story
  startDemoStory: () => void;
  setDemoStep: (idx: number) => void;
  exitDemoStory: () => void;

  // Actions — Field Notes, ROI, Pilot, Sync, Auth, DPDP
  addFieldNote: (note: Omit<FieldNote, 'id' | 'createdAt'>) => void;
  updateFieldNoteStatus: (id: string, status: ProductChangeStatus) => void;
  deleteFieldNote: (id: string) => void;
  loadSampleFieldNotes: () => void;
  clearSampleFieldNotes: () => void;
  updateRoiAssumptions: (patch: Partial<RoiAssumptions>) => void;
  resetRoiAssumptions: () => void;
  updatePilotConfig: (patch: Partial<PilotConfig>) => void;
  syncNow: () => Promise<{ synced: number; remaining: number }>;
  setAuthSession: (session: AuthSession | null) => void;
  submitDeletionRequest: (phoneOrParty: string, reason: string) => void;
}

function appendChainedEntry(
  existing: LedgerEntry[],
  draft: Omit<LedgerEntry, 'prevHash' | 'hash'>
): LedgerEntry[] {
  const prevHash = existing.length > 0 ? existing[existing.length - 1].hash : GENESIS_HASH;
  const withPrev = { ...draft, prevHash };
  const hash = computeEntryHashSync(withPrev, prevHash);
  return [...existing, { ...withPrev, hash }];
}

const initialPropTests = runLedgerPropertyTests();

export const useLedgerStore = create<LedgerState>()(
  persist(
    (set, get) => ({
      language: 'en',
      role: 'jeweller',
      activeKarigarId: 'kar-sunil',
      theme: 'light',
      highContrast: false,
      fontScale: 'normal',
      simulatedOffline: false,
      goldRate22k: INITIAL_22K_RATE,

      karigars: INITIAL_KARIGARS,
      orders: INITIAL_ORDERS,
      entries: INITIAL_ENTRIES,
      ghatProposals: INITIAL_GHAT_PROPOSALS,
      disputes: INITIAL_DISPUTES,
      settlements: INITIAL_SETTLEMENTS,
      agentLogs: INITIAL_AGENT_LOGS,
      chatMessages: INITIAL_CHAT_MESSAGES,
      msmeValidation: INITIAL_MSME_VALIDATION,

      tamperedEntryId: null,
      tamperedOriginalWeightMg: null,
      tamperedOriginalFineMg: null,
      lastVerification: null,
      propertyTestsReport: initialPropTests,

      demoStoryActive: false,
      demoStepIndex: 0,

      fieldNotes: [],
      roiAssumptions: DEFAULT_ROI_ASSUMPTIONS,
      pilotConfig: DEFAULT_PILOT_CONFIG,
      syncQueue: [],
      lastSyncedAt: null,
      authSession: null,
      deletionRequests: [],

      setLanguage: (language) => set({ language }),
      setRole: (role) => set({ role }),
      setActiveKarigarId: (activeKarigarId) => set({ activeKarigarId }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
      toggleHighContrast: () => set((s) => ({ highContrast: !s.highContrast })),
      setFontScale: (fontScale) => set({ fontScale }),
      toggleSimulatedOffline: () => set((s) => ({ simulatedOffline: !s.simulatedOffline })),
      setGoldRate22k: (rate) => set({ goldRate22k: Math.max(1000, Math.round(rate)) }),
      updateMsmeValidation: (patch) =>
        set((s) => ({ msmeValidation: { ...s.msmeValidation, ...patch } })),

      createIssue: (payload) => {
        const state = get();
        const now = new Date().toISOString();
        const orderNum = 101 + state.orders.length;
        const orderId = `ord-custom-${Date.now()}`;
        const entryId = `ENT-${String(state.entries.length + 1).padStart(3, '0')}`;
        const fineMg = computeFineMg(payload.weightMg, payload.purityPpt);
        const karigar = state.karigars.find((k) => k.id === payload.karigarId);

        const newOrder: Order = {
          id: orderId,
          code: `KT-26-${orderNum}`,
          shopId: SHOP_ID,
          karigarId: payload.karigarId,
          category: payload.category,
          title: {
            en: `${payload.category.replace('_', ' ')} (${mgToGramsStr(payload.weightMg)})`,
            hi: `${payload.category.replace('_', ' ')} (${mgToGramsStr(payload.weightMg)})`,
            mr: `${payload.category.replace('_', ' ')} (${mgToGramsStr(payload.weightMg)})`,
          },
          occasion: {
            en: payload.occasion || 'Regular Order',
            hi: payload.occasion || 'सामान्य ऑर्डर',
            mr: payload.occasion || 'नियमित ऑर्डर',
          },
          createdAt: now,
          dueDate: payload.dueDate,
          progressPct: 10,
          agreedGhatPct: payload.agreedGhatPct,
          labourRateInr: payload.labourRateInr,
          labourBasis: payload.labourBasis,
          pieceCount: payload.pieceCount,
          status: 'ACTIVE',
        };

        const safeWeightMg = assertIntegerMg(Math.round(payload.weightMg), 'issue.weight_mg');
        const newEntryDraft: Omit<LedgerEntry, 'prevHash' | 'hash'> = {
          id: entryId,
          orderId,
          shopId: SHOP_ID,
          karigarId: payload.karigarId,
          type: 'ISSUE',
          weight_mg: safeWeightMg,
          purity_ppt: Math.round(payload.purityPpt),
          fine_mg: fineMg,
          timestamp: now,
          notes:
            payload.notes ||
            `Issued ${mgToGramsStr(safeWeightMg)} at ${payload.purityPpt} touch. Agreed ghat ${payload.agreedGhatPct}%.`,
          scalePhotoUrl: payload.scalePhotoUrl,
          status: 'AWAITING_COUNTERSIGN',
          createdBy: payload.createdBy || 'jeweller',
        };

        const updatedEntries = appendChainedEntry(state.entries, newEntryDraft);
        const latestEntry = updatedEntries[updatedEntries.length - 1];

        const newLog: AgentLogEntry = {
          id: `LOG-${Date.now()}`,
          agent: 'INTAKE',
          timestamp: now,
          summary: {
            en: `Created draft issue ${entryId} for ${karigar?.name ?? 'Karigar'}: ${mgToGramsStr(safeWeightMg)} (${payload.purityPpt} touch, ${mgToGramsStr(fineMg)} fine).`,
            hi: `${karigar?.nameDevanagari ?? 'कारीगर'} के लिए ड्राफ्ट एंट्री ${entryId}: ${mgToGramsStr(safeWeightMg)} (${payload.purityPpt} टच)।`,
            mr: `${karigar?.nameDevanagari ?? 'कारागीर'} साठी मसुदा नोंद ${entryId}: ${mgToGramsStr(safeWeightMg)} (${payload.purityPpt} टच).`,
          },
          reasoning: {
            en: `Fine gold calculated deterministically: round(${safeWeightMg} × ${payload.purityPpt} / 1000) = ${fineMg} mg. Held outside balance until counter-signed.`,
            hi: `शुद्ध सोना सटीक गणना से: ${fineMg} mg। पुष्टि होने तक बकाया में नहीं जुड़ेगा।`,
            mr: `शुद्ध सोने अचूक गणिताने: ${fineMg} mg. संमती मिळेपर्यंत शिलकीत जोडले जाणार नाही.`,
          },
          humanGate: {
            en: `Waiting for ${karigar?.name ?? 'Karigar'} to counter-sign`,
            hi: `${karigar?.nameDevanagari ?? 'कारीगर'} की पुष्टि का इंतज़ार`,
            mr: `${karigar?.nameDevanagari ?? 'कारागीर'} यांच्या संमतीची प्रतीक्षा`,
          },
          gateStatus: 'WAITING_HUMAN',
          relatedOrderId: orderId,
          relatedEntryId: entryId,
        };

        const sysChat: ChatMessage = {
          id: `MSG-${Date.now()}`,
          karigarId: payload.karigarId,
          sender: 'system',
          timestamp: now,
          text: `WhatsApp OTP link sent: "${karigar?.name.split(' ')[0] ?? 'Karigar'} ji, aapko ${mgToGramsStr(safeWeightMg)}, ${payload.purityPpt} touch, ${payload.category} ke liye mila hai. Sahi hai?"`,
          linkedEntryId: entryId,
        };

        const queueItem: SyncQueueItem = {
          id: `SYNC-${Date.now()}`,
          table: 'ledger_entries',
          op: 'INSERT',
          payload: latestEntry as unknown as Record<string, unknown>,
          createdAt: now,
          attempts: 0,
        };

        set({
          orders: [newOrder, ...state.orders],
          entries: updatedEntries,
          agentLogs: [newLog, ...state.agentLogs],
          chatMessages: [...state.chatMessages, sysChat],
          activeKarigarId: payload.karigarId,
          syncQueue: [...state.syncQueue, queueItem],
        });
        broadcastStateSync('createIssue');

        return { orderId, entryId };
      },

      counterSignEntry: (entryId, signerRole) => {
        const state = get();
        const now = new Date().toISOString();
        const target = state.entries.find((e) => e.id === entryId);
        if (!target) return;

        const updatedEntries = state.entries.map((e) =>
          e.id === entryId
            ? {
                ...e,
                status: 'COUNTERSIGNED' as const,
                counterSignedBy: signerRole,
                counterSignedAt: now,
              }
            : e
        );

        const updatedLogs = state.agentLogs.map((l) =>
          l.relatedEntryId === entryId && l.gateStatus === 'WAITING_HUMAN'
            ? { ...l, gateStatus: 'PASSED' as const }
            : l
        );

        const reconLog: AgentLogEntry = {
          id: `LOG-REC-${Date.now()}`,
          agent: 'RECONCILER',
          timestamp: now,
          summary: {
            en: `Entry ${entryId} counter-signed by ${signerRole}. ${mgToGramsStr(target.fine_mg)} fine now included in live balance.`,
            hi: `एंट्री ${entryId} की पुष्टि हो गई। ${mgToGramsStr(target.fine_mg)} फाइन अब लाइव खाते में जुड़ गया है।`,
            mr: `नोंद ${entryId} ला संमती मिळाली. ${mgToGramsStr(target.fine_mg)} फाइन आता खात्यात जोडले गेले आहे.`,
          },
          reasoning: {
            en: 'Both sides verified scale weight and purity; SHA-256 hash sealed in chain.',
            hi: 'दोनों पक्षों ने वज़न और शुद्धता की पुष्टि की; SHA-256 हैश चेन में सुरक्षित।',
            mr: 'दोन्ही बाजूंनी वजन व शुद्धता तपासली; SHA-256 हॅश साखळीत सुरक्षित.',
          },
          humanGate: {
            en: 'Counter-signed ✓',
            hi: 'दोनों से पक्का ✓',
            mr: 'दोघांची संमती ✓',
          },
          gateStatus: 'NO_GATE_DETERMINISTIC',
          relatedOrderId: target.orderId,
          relatedEntryId: entryId,
        };

        const approvalSync: SyncQueueItem = {
          id: `SYNC-APR-${Date.now()}`,
          table: 'approvals',
          op: 'INSERT',
          payload: {
            entry_id: entryId,
            signer_role: signerRole,
            signed_at: now,
            decision: 'COUNTERSIGNED',
          },
          createdAt: now,
          attempts: 0,
        };

        set({
          entries: updatedEntries,
          agentLogs: [reconLog, ...updatedLogs],
          syncQueue: [...state.syncQueue, approvalSync],
        });
        broadcastStateSync('counterSignEntry');
      },

      contestEntry: (entryId, reason, note) => {
        const state = get();
        const now = new Date().toISOString();
        const target = state.entries.find((e) => e.id === entryId);
        if (!target) return;

        const updatedEntries = state.entries.map((e) =>
          e.id === entryId
            ? {
                ...e,
                status: 'CONTESTED' as const,
                contestReason: reason,
                contestNote: note,
              }
            : e
        );

        const updatedOrders = state.orders.map((o) =>
          o.id === target.orderId ? { ...o, status: 'DISPUTED' as const } : o
        );

        const existingDispute = state.disputes.find((d) => d.entryId === entryId);
        let disputes = state.disputes;
        if (!existingDispute) {
          const diffMg = Math.max(150, Math.round(target.fine_mg * 0.01));
          const newDispute: DisputeCase = {
            id: `DSP-${String(state.disputes.length + 1).padStart(3, '0')}`,
            orderId: target.orderId,
            karigarId: target.karigarId,
            entryId,
            createdAt: now,
            jewellerClaimMg: target.fine_mg,
            karigarClaimMg: Math.max(0, target.fine_mg - diffMg),
            differenceMg: diffMg,
            purityPpt: target.purity_ppt,
            reason,
            proposedSplitMg: Math.round(diffMg / 2),
            suggestedResolution: {
              en: `Non-binding suggestion: Re-weigh together on calibrated scale or agree on a verified adjustment for the ${mgToGramsStr(diffMg)} variance. Both must accept.`,
              hi: `गैर-बाध्यकारी सुझाव: काँटे पर साथ में दोबारा तौल करें या ${mgToGramsStr(diffMg)} अंतर पर दोनों की सहमति से समायोजन करें।`,
              mr: `बंधनकारक नसलेला सल्ला: काट्यावर एकत्र पुन्हा वजन करा किंवा ${mgToGramsStr(diffMg)} फरकावर दोघांच्या संमतीने निर्णय घ्या.`,
            },
            jewellerAccepted: false,
            karigarAccepted: false,
            status: 'OPEN',
          };
          disputes = [newDispute, ...disputes];
        }

        const log: AgentLogEntry = {
          id: `LOG-DSP-${Date.now()}`,
          agent: 'DISPUTE',
          timestamp: now,
          summary: {
            en: `Entry ${entryId} moved to CONTESTED (reason: ${reason}). Excluded from balance until resolved.`,
            hi: `एंट्री ${entryId} पर आपत्ति दर्ज (कारण: ${reason})। समाधान तक खाते में नहीं जुड़ेगी।`,
            mr: `नोंद ${entryId} वर आक्षेप नोंदवला (कारण: ${reason}). तोडगा होईपर्यंत शिलकीत धरली जाणार नाही.`,
          },
          reasoning: {
            en: `Karigar/Jeweller raised "${reason}" concern: "${note || 'Requested joint check'}".`,
            hi: `आपत्ति नोट: "${note || 'दोबारा जाँच का अनुरोध'}"।`,
            mr: `आक्षेप नोंद: "${note || 'पुन्हा तपासणीची विनंती'}".`,
          },
          humanGate: {
            en: 'Both sides view neutral timeline and must accept resolution',
            hi: 'दोनों पक्ष समान विवरण देखेंगे और समाधान मंज़ूर करेंगे',
            mr: 'दोन्ही बाजू समान विवरण पाहतील आणि तोडगा मान्य करतील',
          },
          gateStatus: 'WAITING_HUMAN',
          relatedOrderId: target.orderId,
          relatedEntryId: entryId,
        };

        set({
          entries: updatedEntries,
          orders: updatedOrders,
          disputes,
          agentLogs: [log, ...state.agentLogs],
        });
        broadcastStateSync('contestEntry');
      },

      recordReturnAndScrap: (payload) => {
        const state = get();
        const now = new Date().toISOString();
        const order = state.orders.find((o) => o.id === payload.orderId);
        if (!order) return { itemEntryId: '' };

        let entries = [...state.entries];
        const itemEntryId = `ENT-${String(entries.length + 1).padStart(3, '0')}`;
        const itemFineMg = computeFineMg(payload.finishedWeightMg, payload.finishedPurityPpt);

        entries = appendChainedEntry(entries, {
          id: itemEntryId,
          orderId: order.id,
          shopId: SHOP_ID,
          karigarId: order.karigarId,
          type: 'RETURN_ITEM',
          weight_mg: Math.round(payload.finishedWeightMg),
          purity_ppt: Math.round(payload.finishedPurityPpt),
          fine_mg: itemFineMg,
          timestamp: now,
          notes:
            payload.notes ||
            `Returned finished item: ${mgToGramsStr(payload.finishedWeightMg)} at ${payload.finishedPurityPpt} touch.`,
          scalePhotoUrl: payload.scalePhotoUrl,
          status: 'COUNTERSIGNED',
          createdBy: 'jeweller',
          counterSignedBy: 'karigar',
          counterSignedAt: now,
        });

        let scrapEntryId: string | undefined;
        let scrapFineMg = 0;
        if (payload.scrapWeightMg > 0) {
          scrapEntryId = `ENT-${String(entries.length + 1).padStart(3, '0')}`;
          scrapFineMg = computeFineMg(payload.scrapWeightMg, payload.scrapPurityPpt);
          entries = appendChainedEntry(entries, {
            id: scrapEntryId,
            orderId: order.id,
            shopId: SHOP_ID,
            karigarId: order.karigarId,
            type: 'RETURN_SCRAP',
            weight_mg: Math.round(payload.scrapWeightMg),
            purity_ppt: Math.round(payload.scrapPurityPpt),
            fine_mg: scrapFineMg,
            timestamp: now,
            notes: `Returned filings/scrap: ${mgToGramsStr(payload.scrapWeightMg)} at ${payload.scrapPurityPpt} touch.`,
            status: 'COUNTERSIGNED',
            createdBy: 'jeweller',
            counterSignedBy: 'karigar',
            counterSignedAt: now,
          });
        }

        // Compute total issued and returned fine for this order
        let issuedFine = 0;
        let returnedFine = 0;
        for (const e of entries) {
          if (e.orderId !== order.id || e.status !== 'COUNTERSIGNED') continue;
          if (e.type === 'ISSUE') issuedFine += e.fine_mg;
          if (e.type === 'RETURN_ITEM' || e.type === 'RETURN_SCRAP') returnedFine += e.fine_mg;
        }

        const actualLossMg = Math.max(0, issuedFine - returnedFine);
        const allowedGhatMg = Math.round((issuedFine * order.agreedGhatPct) / 100);
        const actualLossPct =
          issuedFine > 0 ? Number(((actualLossMg / issuedFine) * 100).toFixed(2)) : 0;
        const excessGhatMg = Math.max(0, actualLossMg - allowedGhatMg);

        const proposal: GhatCheckProposal = {
          id: `GHAT-${Date.now()}`,
          orderId: order.id,
          karigarId: order.karigarId,
          createdAt: now,
          issuedFineMg: issuedFine,
          returnedFineMg: returnedFine,
          allowedGhatPct: order.agreedGhatPct,
          allowedGhatMg,
          actualLossPct,
          actualLossMg,
          excessGhatMg,
          jewellerDecision: 'PENDING',
          karigarDecision: 'PENDING',
          resolved: false,
        };

        const excessInr = fineMgToInr(excessGhatMg, state.goldRate22k);
        const wastageLog: AgentLogEntry = {
          id: `LOG-GHAT-${Date.now()}`,
          agent: 'WASTAGE',
          timestamp: now,
          summary: {
            en:
              excessGhatMg > 0
                ? `Excess ghat on ${order.code}: Allowed ${order.agreedGhatPct}% (${mgToGramsStr(allowedGhatMg)}), Actual ${actualLossPct}% (${mgToGramsStr(actualLossMg)}). Excess ${mgToGramsStr(excessGhatMg)} (≈ ₹${excessInr}).`
                : `Ghat within limit on ${order.code}: Actual ${actualLossPct}% (${mgToGramsStr(actualLossMg)}) ≤ Allowed ${order.agreedGhatPct}% (${mgToGramsStr(allowedGhatMg)}).`,
            hi:
              excessGhatMg > 0
                ? `${order.code} में अतिरिक्त घाट: तय ${order.agreedGhatPct}% बनाम असली ${actualLossPct}%। अंतर ${mgToGramsStr(excessGhatMg)}।`
                : `${order.code} का घाट सीमा के अंदर है: ${actualLossPct}% ≤ ${order.agreedGhatPct}%।`,
            mr:
              excessGhatMg > 0
                ? `${order.code} मध्ये जादा घाट: ठरलेला ${order.agreedGhatPct}% विरुद्ध प्रत्यक्ष ${actualLossPct}%. फरक ${mgToGramsStr(excessGhatMg)}.`
                : `${order.code} चा घाट मर्यादेत आहे: ${actualLossPct}% ≤ ${order.agreedGhatPct}%.`,
          },
          reasoning: {
            en: `Issued ${mgToGramsStr(issuedFine)} fine − Returned ${mgToGramsStr(returnedFine)} fine = ${mgToGramsStr(actualLossMg)} loss. Excess posts only after both approve.`,
            hi: `दिया ${mgToGramsStr(issuedFine)} − वापस ${mgToGramsStr(returnedFine)} = ${mgToGramsStr(actualLossMg)} घाट। दोनों की मंज़ूरी के बाद ही दर्ज होगा।`,
            mr: `दिले ${mgToGramsStr(issuedFine)} − परत ${mgToGramsStr(returnedFine)} = ${mgToGramsStr(actualLossMg)} घाट. दोघांच्या संमतीनंतरच नोंद होईल.`,
          },
          humanGate: {
            en: 'Both parties must Accept, Contest, or Request Re-weigh',
            hi: 'दोनों पक्ष मंज़ूर, आपत्ति या दोबारा तौल चुनेंगे',
            mr: 'दोन्ही बाजू मान्य, आक्षेप किंवा पुन्हा वजन निवडतील',
          },
          gateStatus: 'WAITING_HUMAN',
          relatedOrderId: order.id,
          relatedEntryId: itemEntryId,
        };

        const updatedOrders = state.orders.map((o) =>
          o.id === order.id ? { ...o, progressPct: 100 } : o
        );

        const newReturnEntries = entries.slice(state.entries.length);
        const returnQueueItems: SyncQueueItem[] = newReturnEntries.map((ent, idx) => ({
          id: `SYNC-RET-${Date.now()}-${idx}`,
          table: 'ledger_entries',
          op: 'INSERT',
          payload: ent as unknown as Record<string, unknown>,
          createdAt: now,
          attempts: 0,
        }));

        set({
          entries,
          orders: updatedOrders,
          ghatProposals: [proposal, ...state.ghatProposals],
          agentLogs: [wastageLog, ...state.agentLogs],
          syncQueue: [...state.syncQueue, ...returnQueueItems],
        });
        broadcastStateSync('recordReturnAndScrap');

        return { itemEntryId, scrapEntryId, proposal };
      },

      respondToGhatProposal: (proposalId, party, decision) => {
        const state = get();
        const now = new Date().toISOString();
        const prop = state.ghatProposals.find((p) => p.id === proposalId);
        if (!prop) return;

        const nextJeweller =
          party === 'jeweller' ? decision : prop.jewellerDecision;
        const nextKarigar =
          party === 'karigar' ? decision : prop.karigarDecision;

        let entries = [...state.entries];
        let orders = [...state.orders];
        let resolved = prop.resolved;

        if (nextJeweller === 'ACCEPTED' && nextKarigar === 'ACCEPTED' && !resolved) {
          resolved = true;
          const approvedId = `ENT-${String(entries.length + 1).padStart(3, '0')}`;
          const postMg = Math.min(prop.actualLossMg, prop.allowedGhatMg);
          entries = appendChainedEntry(entries, {
            id: approvedId,
            orderId: prop.orderId,
            shopId: SHOP_ID,
            karigarId: prop.karigarId,
            type: 'GHAT_APPROVED',
            weight_mg: postMg,
            purity_ppt: 1000,
            fine_mg: postMg,
            timestamp: now,
            notes: `Both parties approved ghat of ${mgToGramsStr(postMg)} fine (actual loss ${prop.actualLossPct}%).`,
            status: 'COUNTERSIGNED',
            createdBy: party,
            counterSignedBy: party === 'jeweller' ? 'karigar' : 'jeweller',
            counterSignedAt: now,
          });
          orders = orders.map((o) =>
            o.id === prop.orderId ? { ...o, status: 'READY_TO_SETTLE' as const } : o
          );
        } else if (decision === 'CONTESTED') {
          orders = orders.map((o) =>
            o.id === prop.orderId ? { ...o, status: 'DISPUTED' as const } : o
          );
        }

        const updatedProposals = state.ghatProposals.map((p) =>
          p.id === proposalId
            ? {
                ...p,
                jewellerDecision: nextJeweller,
                karigarDecision: nextKarigar,
                resolved,
              }
            : p
        );

        const log: AgentLogEntry = {
          id: `LOG-GHAT-ACT-${Date.now()}`,
          agent: 'WASTAGE',
          timestamp: now,
          summary: {
            en: `${party === 'jeweller' ? 'Jeweller' : 'Karigar'} selected "${decision}" on ghat check ${proposalId}.`,
            hi: `${party === 'jeweller' ? 'जौहरी' : 'कारीगर'} ने घाट जाँच पर "${decision}" चुना।`,
            mr: `${party === 'jeweller' ? 'सराफ' : 'कारागीर'} यांनी घाट तपासणीवर "${decision}" निवडले.`,
          },
          reasoning: {
            en: resolved
              ? 'Both sides accepted — approved ghat entry sealed into SHA-256 ledger.'
              : decision === 'REWEIGH_REQUESTED'
                ? 'Joint re-weigh requested before any deduction posts.'
                : 'Awaiting second party decision before posting ghat entry.',
            hi: resolved
              ? 'दोनों पक्ष सहमत — स्वीकृत घाट लेजर में दर्ज हो गया।'
              : 'दूसरा पक्ष निर्णय देने के बाद ही घाट दर्ज होगा।',
            mr: resolved
              ? 'दोन्ही बाजू सहमत — मान्य घाट लेजरमध्ये नोंदवला गेला.'
              : 'दुसऱ्या बाजूच्या निर्णयाची प्रतीक्षा.',
          },
          humanGate: {
            en: resolved ? 'Approved by both ✓' : 'Waiting on both parties',
            hi: resolved ? 'दोनों से मंज़ूर ✓' : 'दोनों की मंज़ूरी बाकी',
            mr: resolved ? 'दोघांनी मान्य केले ✓' : 'दोघांची संमती बाकी',
          },
          gateStatus: resolved ? 'PASSED' : 'WAITING_HUMAN',
          relatedOrderId: prop.orderId,
        };

        const newGhatEntries = entries.slice(state.entries.length);
        const ghatQueueItems: SyncQueueItem[] = newGhatEntries.map((ent, idx) => ({
          id: `SYNC-GHAT-${Date.now()}-${idx}`,
          table: 'ledger_entries',
          op: 'INSERT',
          payload: ent as unknown as Record<string, unknown>,
          createdAt: now,
          attempts: 0,
        }));

        set({
          entries,
          orders,
          ghatProposals: updatedProposals,
          agentLogs: [log, ...state.agentLogs],
          syncQueue: [...state.syncQueue, ...ghatQueueItems],
        });
        broadcastStateSync('respondToGhatProposal');
      },

      updateOrderProgress: (orderId, progressPct) => {
        set((s) => ({
          orders: s.orders.map((o) =>
            o.id === orderId ? { ...o, progressPct: Math.min(100, Math.max(0, progressPct)) } : o
          ),
        }));
      },

      sendOrderNudge: (orderId, message) => {
        const state = get();
        const now = new Date().toISOString();
        const order = state.orders.find((o) => o.id === orderId);
        if (!order) return;

        const chatMsg: ChatMessage = {
          id: `MSG-NUDGE-${Date.now()}`,
          karigarId: order.karigarId,
          sender: 'jeweller',
          timestamp: now,
          text: message,
        };

        const log: AgentLogEntry = {
          id: `LOG-NUDGE-${Date.now()}`,
          agent: 'DEADLINE',
          timestamp: now,
          summary: {
            en: `Jeweller approved and sent polite reminder nudge for ${order.code}.`,
            hi: `जौहरी ने ${order.code} के लिए विनम्र रिमाइंडर संदेश भेजा।`,
            mr: `सराफाने ${order.code} साठी विनम्र आठवण संदेश पाठवला.`,
          },
          reasoning: {
            en: 'Reminder sent only after explicit jeweller approval; respectful tone preserved.',
            hi: 'केवल जौहरी की मंज़ूरी के बाद सम्मानजनक भाषा में संदेश भेजा गया।',
            mr: 'फक्त सराफाच्या संमतीनंतर सन्मानपूर्वक भाषेत संदेश पाठवला.',
          },
          humanGate: {
            en: 'Approved by Jeweller ✓',
            hi: 'जौहरी से मंज़ूर ✓',
            mr: 'सराफाने मान्य केले ✓',
          },
          gateStatus: 'PASSED',
          relatedOrderId: orderId,
        };

        set({
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, nudgeSentAt: now } : o
          ),
          chatMessages: [...state.chatMessages, chatMsg],
          agentLogs: [log, ...state.agentLogs],
        });
      },

      approveBackupKarigar: (orderId, backupKarigarId) => {
        const state = get();
        const now = new Date().toISOString();
        const backup = state.karigars.find((k) => k.id === backupKarigarId);

        const log: AgentLogEntry = {
          id: `LOG-BKP-${Date.now()}`,
          agent: 'DEADLINE',
          timestamp: now,
          summary: {
            en: `Jeweller approved ${backup?.name ?? 'backup karigar'} as standby support for order.`,
            hi: `जौहरी ने ${backup?.nameDevanagari ?? 'बैकअप कारीगर'} को बैकअप सहायता के लिए मंज़ूर किया।`,
            mr: `सराफाने ${backup?.nameDevanagari ?? 'बॅकअप कारागीर'} यांना बॅकअप मदतीसाठी मान्य केले.`,
          },
          reasoning: {
            en: 'Selected based on specialty match and on-time delivery record; activated only after jeweller approval.',
            hi: 'विशेषज्ञता और समय पर काम के रिकॉर्ड के आधार पर चयन; जौहरी की मंज़ूरी के बाद सक्रिय।',
            mr: 'कौशल्य आणि वेळेवर कामाच्या नोंदीवरून निवड; सराफाच्या संमतीनंतर सक्रिय.',
          },
          humanGate: {
            en: 'Approved by Jeweller ✓',
            hi: 'जौहरी से मंज़ूर ✓',
            mr: 'सराफाने मान्य केले ✓',
          },
          gateStatus: 'PASSED',
          relatedOrderId: orderId,
        };

        set({
          orders: state.orders.map((o) =>
            o.id === orderId
              ? { ...o, backupKarigarId, backupApproved: true }
              : o
          ),
          agentLogs: [log, ...state.agentLogs],
        });
      },

      createOrRefreshSettlement: (orderId) => {
        const state = get();
        const order = state.orders.find((o) => o.id === orderId);
        if (!order) {
          throw new Error('Order not found');
        }
        const existing = state.settlements.find((s) => s.orderId === orderId);
        const draft = buildSettlementDraft(
          order,
          state.entries,
          state.goldRate22k,
          existing?.id
        );

        const updatedSettlements = existing
          ? state.settlements.map((s) => (s.id === existing.id ? draft : s))
          : [draft, ...state.settlements];

        const log: AgentLogEntry = {
          id: `LOG-SET-${Date.now()}`,
          agent: 'SETTLEMENT',
          timestamp: new Date().toISOString(),
          summary: {
            en: `Drafted settlement ${draft.id}: net gold ${mgToGramsStr(draft.netGoldPositionMg)}, net majoori ₹${draft.netCashPayableInr}.`,
            hi: `सेटलमेंट ड्राफ्ट ${draft.id} तैयार: शुद्ध सोना ${mgToGramsStr(draft.netGoldPositionMg)}, मजूरी ₹${draft.netCashPayableInr}।`,
            mr: `हिशोब मसुदा ${draft.id} तयार: शुद्ध सोने ${mgToGramsStr(draft.netGoldPositionMg)}, मजुरी ₹${draft.netCashPayableInr}.`,
          },
          reasoning: {
            en: 'Deterministic draft from counter-signed entries. Agent cannot finalise; waiting for both approvals.',
            hi: 'पक्की एंट्री से सटीक ड्राफ्ट। एजेंट इसे बंद नहीं कर सकता; दोनों की मंज़ूरी बाकी।',
            mr: 'संमती दिलेल्या नोंदींवरून मसुदा. एजंट स्वतः अंतिम करू शकत नाही; दोघांची संमती बाकी.',
          },
          humanGate: {
            en: 'Waiting for Jeweller & Karigar dual approval',
            hi: 'जौहरी और कारीगर दोनों की मंज़ूरी का इंतज़ार',
            mr: 'सराफ आणि कारागीर दोघांच्या संमतीची प्रतीक्षा',
          },
          gateStatus: 'WAITING_HUMAN',
          relatedOrderId: orderId,
        };

        set({
          settlements: updatedSettlements,
          agentLogs: [log, ...state.agentLogs],
        });
        return draft;
      },

      approveSettlement: (settlementId, party) => {
        const state = get();
        const now = new Date().toISOString();
        const target = state.settlements.find((s) => s.id === settlementId);
        if (!target) return;

        const jewellerApproved = party === 'jeweller' ? true : target.jewellerApproved;
        const karigarApproved = party === 'karigar' ? true : target.karigarApproved;
        const bothApproved = jewellerApproved && karigarApproved;

        let entries = [...state.entries];
        let orders = [...state.orders];

        if (bothApproved && target.status !== 'SETTLED') {
          if (target.netGoldPositionMg !== 0) {
            const goldEntryId = `ENT-${String(entries.length + 1).padStart(3, '0')}`;
            entries = appendChainedEntry(entries, {
              id: goldEntryId,
              orderId: target.orderId,
              shopId: SHOP_ID,
              karigarId: target.karigarId,
              type: 'SETTLEMENT_GOLD',
              weight_mg: target.netGoldPositionMg,
              purity_ppt: 1000,
              fine_mg: target.netGoldPositionMg,
              timestamp: now,
              notes: `Closing gold settlement (${settlementId}) counter-signed by both parties.`,
              status: 'COUNTERSIGNED',
              createdBy: party,
              counterSignedBy: party === 'jeweller' ? 'karigar' : 'jeweller',
              counterSignedAt: now,
            });
          }

          const cashEntryId = `ENT-${String(entries.length + 1).padStart(3, '0')}`;
          entries = appendChainedEntry(entries, {
            id: cashEntryId,
            orderId: target.orderId,
            shopId: SHOP_ID,
            karigarId: target.karigarId,
            type: 'SETTLEMENT_CASH',
            weight_mg: 0,
            purity_ppt: 1000,
            fine_mg: 0,
            cashAmountInr: target.netCashPayableInr,
            timestamp: now,
            notes: `Closing majoori settlement (${settlementId}): ₹${target.netCashPayableInr} counter-signed by both parties.`,
            status: 'COUNTERSIGNED',
            createdBy: party,
            counterSignedBy: party === 'jeweller' ? 'karigar' : 'jeweller',
            counterSignedAt: now,
          });

          orders = orders.map((o) =>
            o.id === target.orderId
              ? { ...o, status: 'SETTLED' as const, completedOnTime: true }
              : o
          );
        }

        const updatedSettlements = state.settlements.map((s) =>
          s.id === settlementId
            ? {
                ...s,
                jewellerApproved,
                jewellerApprovedAt:
                  party === 'jeweller' ? now : s.jewellerApprovedAt,
                karigarApproved,
                karigarApprovedAt:
                  party === 'karigar' ? now : s.karigarApprovedAt,
                status: bothApproved ? ('SETTLED' as const) : ('AWAITING_BOTH' as const),
              }
            : s
        );

        const log: AgentLogEntry = {
          id: `LOG-SET-APR-${Date.now()}`,
          agent: 'SETTLEMENT',
          timestamp: now,
          summary: {
            en: bothApproved
              ? `Settlement ${settlementId} CLOSED after both Jeweller & Karigar approved.`
              : `${party === 'jeweller' ? 'Jeweller' : 'Karigar'} approved ${settlementId}; waiting for the other party.`,
            hi: bothApproved
              ? `जौहरी और कारीगर दोनों की मंज़ूरी के बाद सेटलमेंट ${settlementId} पक्का हुआ।`
              : `${party === 'jeweller' ? 'जौहरी' : 'कारीगर'} ने ${settlementId} मंज़ूर किया; दूसरे पक्ष की पुष्टि बाकी।`,
            mr: bothApproved
              ? `सराफ आणि कारागीर दोघांच्या संमतीनंतर हिशोब ${settlementId} पूर्ण झाला.`
              : `${party === 'jeweller' ? 'सराफ' : 'कारागीर'} यांनी ${settlementId} मान्य केले; दुसऱ्या बाजूची संमती बाकी.`,
          },
          reasoning: {
            en: 'Two-sided settlement invariant enforced: zero unilateral closures possible.',
            hi: 'दो-तरफ़ा सेटलमेंट नियम लागू: कोई एक पक्ष अकेले हिसाब बंद नहीं कर सकता।',
            mr: 'दुहेरी हिशोब नियम लागू: कोणीही एकटा हिशोब बंद करू शकत नाही.',
          },
          humanGate: {
            en: bothApproved ? 'Both parties approved ✓' : 'Waiting for second approval',
            hi: bothApproved ? 'दोनों ने मंज़ूर किया ✓' : 'दूसरी मंज़ूरी बाकी',
            mr: bothApproved ? 'दोघांनी मान्य केले ✓' : 'दुसऱ्या संमतीची प्रतीक्षा',
          },
          gateStatus: bothApproved ? 'PASSED' : 'WAITING_HUMAN',
          relatedOrderId: target.orderId,
        };

        set({
          entries,
          orders,
          settlements: updatedSettlements,
          agentLogs: [log, ...state.agentLogs],
        });
        broadcastStateSync('approveSettlement');
      },

      markSettlementPaid: (settlementId) => {
        const now = new Date().toISOString();
        set((s) => ({
          settlements: s.settlements.map((st) =>
            st.id === settlementId ? { ...st, paidAt: now } : st
          ),
        }));
      },

      acceptDisputeResolution: (disputeId, party) => {
        const state = get();
        const now = new Date().toISOString();
        const dispute = state.disputes.find((d) => d.id === disputeId);
        if (!dispute) return;

        const jAcc = party === 'jeweller' ? true : dispute.jewellerAccepted;
        const kAcc = party === 'karigar' ? true : dispute.karigarAccepted;
        const bothAccepted = jAcc && kAcc;

        let entries = [...state.entries];
        let orders = [...state.orders];
        let ghatProposals = [...state.ghatProposals];

        if (bothAccepted && dispute.status !== 'RESOLVED') {
          // Mark contested entry resolved as counter-signed and post agreed adjustment
          entries = entries.map((e) =>
            e.id === dispute.entryId
              ? { ...e, status: 'COUNTERSIGNED' as const, counterSignedAt: now }
              : e
          );
          const adjId = `ENT-${String(entries.length + 1).padStart(3, '0')}`;
          entries = appendChainedEntry(entries, {
            id: adjId,
            orderId: dispute.orderId,
            shopId: SHOP_ID,
            karigarId: dispute.karigarId,
            type: 'DISPUTE_ADJUSTMENT',
            weight_mg: dispute.proposedSplitMg,
            purity_ppt: 1000,
            fine_mg: dispute.proposedSplitMg,
            timestamp: now,
            notes: `Mutual dispute resolution (${dispute.id}): agreed split adjustment of ${mgToGramsStr(dispute.proposedSplitMg)} fine.`,
            status: 'COUNTERSIGNED',
            createdBy: party,
            counterSignedBy: party === 'jeweller' ? 'karigar' : 'jeweller',
            counterSignedAt: now,
          });
          orders = orders.map((o) =>
            o.id === dispute.orderId ? { ...o, status: 'READY_TO_SETTLE' as const } : o
          );
          ghatProposals = ghatProposals.map((p) =>
            p.orderId === dispute.orderId
              ? {
                  ...p,
                  jewellerDecision: 'ACCEPTED' as const,
                  karigarDecision: 'ACCEPTED' as const,
                  resolved: true,
                }
              : p
          );
        }

        const updatedDisputes = state.disputes.map((d) =>
          d.id === disputeId
            ? {
                ...d,
                jewellerAccepted: jAcc,
                karigarAccepted: kAcc,
                status: bothAccepted ? ('RESOLVED' as const) : ('OPEN' as const),
              }
            : d
        );

        const newDisputeEntries = entries.slice(state.entries.length);
        const disputeQueueItems: SyncQueueItem[] = newDisputeEntries.map((ent, idx) => ({
          id: `SYNC-DSP-${Date.now()}-${idx}`,
          table: 'ledger_entries',
          op: 'INSERT',
          payload: ent as unknown as Record<string, unknown>,
          createdAt: now,
          attempts: 0,
        }));

        set({
          entries,
          orders,
          ghatProposals,
          disputes: updatedDisputes,
          syncQueue: [...state.syncQueue, ...disputeQueueItems],
        });
        broadcastStateSync('acceptDisputeResolution');
      },

      toggleTrustSharing: (karigarId) => {
        const state = get();
        const target = state.karigars.find((k) => k.id === karigarId);
        if (!target) return;
        const nextVal = !target.trustSharingEnabled;

        const log: AgentLogEntry = {
          id: `LOG-TRUST-${Date.now()}`,
          agent: 'TRUST_PROFILE',
          timestamp: new Date().toISOString(),
          summary: {
            en: `${target.name} ${nextVal ? 'ENABLED' : 'PAUSED'} external Trust Profile sharing.`,
            hi: `${target.nameDevanagari} ने भरोसा प्रोफ़ाइल शेयरिंग ${nextVal ? 'चालू' : 'बंद'} की।`,
            mr: `${target.nameDevanagari} यांनी विश्वास प्रोफाइल शेअरिंग ${nextVal ? 'सुरू' : 'बंद'} केले.`,
          },
          reasoning: {
            en: 'DPDP consent rule: only the karigar can grant or revoke access to their portable work history.',
            hi: 'DPDP सहमति नियम: केवल कारीगर ही अपने रिकॉर्ड की पहुँच दे या रोक सकता है।',
            mr: 'DPDP संमती नियम: फक्त कारागीरच आपल्या नोंदींची परवानगी देऊ किंवा थांबवू शकतो.',
          },
          humanGate: {
            en: 'Controlled exclusively by Karigar ✓',
            hi: 'केवल कारीगर के नियंत्रण में ✓',
            mr: 'फक्त कारागिराच्या नियंत्रणात ✓',
          },
          gateStatus: 'PASSED',
        };

        set({
          karigars: state.karigars.map((k) =>
            k.id === karigarId ? { ...k, trustSharingEnabled: nextVal } : k
          ),
          agentLogs: [log, ...state.agentLogs],
        });
      },

      addTrustViewer: (karigarId, viewerName) => {
        const clean = viewerName.trim();
        if (!clean) return;
        set((s) => ({
          karigars: s.karigars.map((k) =>
            k.id === karigarId && !k.trustSharedWith.includes(clean)
              ? { ...k, trustSharedWith: [...k.trustSharedWith, clean] }
              : k
          ),
        }));
      },

      contestAgentLog: (logId, note) => {
        set((s) => ({
          agentLogs: s.agentLogs.map((l) =>
            l.id === logId
              ? {
                  ...l,
                  gateStatus: 'CONTESTED' as const,
                  contestedByUser: true,
                  contestNote: note || 'Flagged for human review',
                }
              : l
          ),
        }));
      },

      addChatMessage: (msg) => {
        const full: ChatMessage = {
          ...msg,
          id: `MSG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          timestamp: new Date().toISOString(),
        };
        set((s) => ({ chatMessages: [...s.chatMessages, full] }));
      },

      runChainVerification: async () => {
        const report = await verifyLedgerChain(get().entries);
        set({ lastVerification: report });
        return report;
      },

      runPropertyTests: () => {
        const report = runLedgerPropertyTests(Date.now() & 0xfffffff);
        set({ propertyTestsReport: report });
        return report;
      },

      tamperWithEntry: async (entryId) => {
        const state = get();
        // Default to ENT-001 or the first entry if not specified
        const targetId = entryId || state.entries[0]?.id;
        const target = state.entries.find((e) => e.id === targetId);
        if (!target) {
          return verifyLedgerChain(state.entries);
        }

        // Save original values only on first tamper so restore is clean
        const origWeight =
          state.tamperedEntryId === target.id && state.tamperedOriginalWeightMg !== null
            ? state.tamperedOriginalWeightMg
            : target.weight_mg;
        const origFine =
          state.tamperedEntryId === target.id && state.tamperedOriginalFineMg !== null
            ? state.tamperedOriginalFineMg
            : target.fine_mg;

        // Deliberately alter weight by +400 mg (+0.400 g) WITHOUT updating hash!
        const mutatedWeight = origWeight + 400;
        const mutatedFine = computeFineMg(mutatedWeight, target.purity_ppt);

        const mutatedEntries = state.entries.map((e) =>
          e.id === target.id
            ? { ...e, weight_mg: mutatedWeight, fine_mg: mutatedFine }
            : e
        );

        const report = await verifyLedgerChain(mutatedEntries);
        set({
          entries: mutatedEntries,
          tamperedEntryId: target.id,
          tamperedOriginalWeightMg: origWeight,
          tamperedOriginalFineMg: origFine,
          lastVerification: report,
        });
        return report;
      },

      restoreTamperedEntry: async () => {
        const state = get();
        if (
          !state.tamperedEntryId ||
          state.tamperedOriginalWeightMg === null ||
          state.tamperedOriginalFineMg === null
        ) {
          return verifyLedgerChain(state.entries);
        }

        const restored = state.entries.map((e) =>
          e.id === state.tamperedEntryId
            ? {
                ...e,
                weight_mg: state.tamperedOriginalWeightMg!,
                fine_mg: state.tamperedOriginalFineMg!,
              }
            : e
        );

        const report = await verifyLedgerChain(restored);
        set({
          entries: restored,
          tamperedEntryId: null,
          tamperedOriginalWeightMg: null,
          tamperedOriginalFineMg: null,
          lastVerification: report,
        });
        return report;
      },

      resetDemoData: () => {
        set({
          role: 'jeweller',
          activeKarigarId: 'kar-sunil',
          goldRate22k: INITIAL_22K_RATE,
          karigars: INITIAL_KARIGARS,
          orders: INITIAL_ORDERS,
          entries: INITIAL_ENTRIES,
          ghatProposals: INITIAL_GHAT_PROPOSALS,
          disputes: INITIAL_DISPUTES,
          settlements: INITIAL_SETTLEMENTS,
          agentLogs: INITIAL_AGENT_LOGS,
          chatMessages: INITIAL_CHAT_MESSAGES,
          msmeValidation: INITIAL_MSME_VALIDATION,
          tamperedEntryId: null,
          tamperedOriginalWeightMg: null,
          tamperedOriginalFineMg: null,
          lastVerification: null,
          propertyTestsReport: runLedgerPropertyTests(),
          demoStoryActive: false,
          demoStepIndex: 0,
          syncQueue: [],
        });
        broadcastStateSync('resetDemoData');
      },

      startDemoStory: () => set({ demoStoryActive: true, demoStepIndex: 0 }),
      setDemoStep: (demoStepIndex) => set({ demoStepIndex }),
      exitDemoStory: () => set({ demoStoryActive: false }),

      addFieldNote: (note) => {
        const now = new Date().toISOString();
        const full: FieldNote = {
          ...note,
          id: `FN-${Date.now().toString().slice(-6)}`,
          createdAt: now,
        };
        const queueItem: SyncQueueItem = {
          id: `SYNC-FN-${Date.now()}`,
          table: 'field_notes',
          op: 'INSERT',
          payload: full as unknown as Record<string, unknown>,
          createdAt: now,
          attempts: 0,
        };
        set((s) => ({
          fieldNotes: [full, ...s.fieldNotes],
          syncQueue: [...s.syncQueue, queueItem],
        }));
        broadcastStateSync('addFieldNote');
      },

      updateFieldNoteStatus: (id, changeStatus) => {
        set((s) => ({
          fieldNotes: s.fieldNotes.map((n) =>
            n.id === id ? { ...n, changeStatus } : n
          ),
        }));
      },

      deleteFieldNote: (id) => {
        set((s) => ({
          fieldNotes: s.fieldNotes.filter((n) => n.id !== id),
        }));
      },

      loadSampleFieldNotes: () => {
        const existing = get().fieldNotes;
        if (existing.some((n) => n.isSample)) return;
        const now = new Date().toISOString();
        const samples: FieldNote[] = [
          {
            id: 'FN-SAMPLE-01',
            date: '2026-10-20',
            cluster: 'Pune Sarafa (SAMPLE)',
            role: 'jeweller',
            yearsInTrade: 18,
            counterpartyCount: 14,
            monthlyGoldVolumeGrams: 850,
            currentTracking: 'Paper khata + WhatsApp photo of slip',
            usualGhatByDesign: 'Chain 1.0%, Bangle 1.5%, Filigree 3.8%',
            disputesPerYear: 7,
            avgPaymentDelayDays: 5,
            biggestPain: 'Weight & scrap ghat disagreement at closing time',
            willingnessToPayInr: 2000,
            quotes: 'SAMPLE QUOTE ONLY — replace with real field interview note.',
            productChangeCaused: 'Added scale-display photo + joint Ghat Check gate',
            linkedFeature: '/app/return',
            changeStatus: 'Built',
            isSample: true,
            createdAt: now,
          },
          {
            id: 'FN-SAMPLE-02',
            date: '2026-10-21',
            cluster: 'Pune Sarafa (SAMPLE)',
            role: 'karigar',
            yearsInTrade: 12,
            counterpartyCount: 3,
            monthlyGoldVolumeGrams: 220,
            currentTracking: 'Pocket diary',
            usualGhatByDesign: 'Chain 1.1%, Casting 3.5%',
            disputesPerYear: 4,
            avgPaymentDelayDays: 11,
            biggestPain: 'Delayed majoori payment and no portable proof of clean work',
            willingnessToPayInr: 0,
            quotes: 'SAMPLE QUOTE ONLY — replace with real karigar interview note.',
            productChangeCaused: 'Added payment delay tracker + Karigar-owned QR Trust Profile',
            linkedFeature: '/app/trust',
            changeStatus: 'Built',
            isSample: true,
            createdAt: now,
          },
        ];
        set((s) => ({ fieldNotes: [...samples, ...s.fieldNotes] }));
      },

      clearSampleFieldNotes: () => {
        set((s) => ({ fieldNotes: s.fieldNotes.filter((n) => !n.isSample) }));
      },

      updateRoiAssumptions: (patch) => {
        set((s) => ({ roiAssumptions: { ...s.roiAssumptions, ...patch } }));
      },

      resetRoiAssumptions: () => {
        set({ roiAssumptions: DEFAULT_ROI_ASSUMPTIONS });
      },

      updatePilotConfig: (patch) => {
        set((s) => ({ pilotConfig: { ...s.pilotConfig, ...patch } }));
      },

      syncNow: async () => {
        const state = get();
        if (state.syncQueue.length === 0) {
          set({ lastSyncedAt: new Date().toISOString() });
          return { synced: 0, remaining: 0 };
        }
        const res = await storageAdapter.flushSyncQueue(state.syncQueue);
        if (res.mode === 'supabase_live' && res.syncedIds.length > 0) {
          const remainingQueue = state.syncQueue.filter(
            (q) => !res.syncedIds.includes(q.id)
          );
          set({
            syncQueue: remainingQueue,
            lastSyncedAt: new Date().toISOString(),
          });
          return { synced: res.syncedIds.length, remaining: remainingQueue.length };
        }
        // In Demo/Offline local mode, flush local queue cleanly once back online
        if (
          res.mode === 'demo_local' &&
          !state.simulatedOffline &&
          (typeof navigator === 'undefined' || navigator.onLine)
        ) {
          const flushed = state.syncQueue.length;
          set({
            syncQueue: [],
            lastSyncedAt: new Date().toISOString(),
          });
          broadcastStateSync('syncNow');
          return { synced: flushed, remaining: 0 };
        }
        return { synced: 0, remaining: state.syncQueue.length };
      },

      setAuthSession: (authSession) => set({ authSession }),

      submitDeletionRequest: (phoneOrParty, reason) => {
        const req: DataDeletionRequest = {
          id: `DEL-${Date.now().toString().slice(-6)}`,
          requestedAt: new Date().toISOString(),
          phoneOrParty: phoneOrParty.trim() || 'Current Local User',
          reason: reason.trim() || 'DPDP Act right to erasure request',
          status: storageAdapter.isSupabaseConfigured ? 'SUBMITTED' : 'LOGGED_LOCALLY',
        };
        set((s) => ({ deletionRequests: [req, ...s.deletionRequests] }));
      },
    }),
    {
      name: 'karigartrust-ledger-v1',
      partialize: (state) => ({
        language: state.language,
        role: state.role,
        activeKarigarId: state.activeKarigarId,
        theme: state.theme,
        highContrast: state.highContrast,
        fontScale: state.fontScale,
        simulatedOffline: state.simulatedOffline,
        goldRate22k: state.goldRate22k,
        karigars: state.karigars,
        orders: state.orders,
        entries: state.entries,
        ghatProposals: state.ghatProposals,
        disputes: state.disputes,
        settlements: state.settlements,
        agentLogs: state.agentLogs,
        chatMessages: state.chatMessages,
        msmeValidation: state.msmeValidation,
        tamperedEntryId: state.tamperedEntryId,
        tamperedOriginalWeightMg: state.tamperedOriginalWeightMg,
        tamperedOriginalFineMg: state.tamperedOriginalFineMg,
        fieldNotes: state.fieldNotes,
        roiAssumptions: state.roiAssumptions,
        pilotConfig: state.pilotConfig,
        syncQueue: state.syncQueue,
        lastSyncedAt: state.lastSyncedAt,
        authSession: state.authSession,
        deletionRequests: state.deletionRequests,
      }),
    }
  )
);
