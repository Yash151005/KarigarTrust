import {
  DeadlineRiskLevel,
  DesignCategory,
  Karigar,
  LedgerEntry,
  LocalizedText,
  Order,
  SettlementRecord,
} from './types';

export const DEFAULT_GHAT_PCT_BY_CATEGORY: Record<DesignCategory, number> = {
  chain: 1.0,
  bangle: 1.5,
  necklace_set: 2.5,
  filigree: 4.0,
  casting: 3.5,
  ring: 1.8,
  other: 2.0,
};

export const BENCHMARK_GHAT_RANGE_BY_CATEGORY: Record<
  DesignCategory,
  { min: number; typical: number; max: number }
> = {
  chain: { min: 0.8, typical: 1.0, max: 1.3 },
  bangle: { min: 1.2, typical: 1.5, max: 2.0 },
  necklace_set: { min: 2.0, typical: 2.5, max: 3.2 },
  filigree: { min: 3.2, typical: 4.0, max: 5.0 },
  casting: { min: 2.8, typical: 3.5, max: 4.2 },
  ring: { min: 1.4, typical: 1.8, max: 2.4 },
  other: { min: 1.5, typical: 2.0, max: 2.8 },
};

/**
 * Convert decimal grams to integer milligrams safely.
 */
export function gramsToMg(grams: number): number {
  if (!Number.isFinite(grams) || Number.isNaN(grams)) return 0;
  return Math.round(grams * 1000);
}

/**
 * Deterministic fine gold formula:
 * fine_mg = round(weight_mg * purity_ppt / 1000)
 */
export function computeFineMg(weightMg: number, purityPpt: number): number {
  const w = Math.round(weightMg);
  const p = Math.round(purityPpt);
  return Math.round((w * p) / 1000);
}

/**
 * Format integer milligrams as grams with exact 3 decimal places.
 */
export function mgToGramsStr(mg: number, withUnit = true): string {
  const safeMg = Math.round(mg);
  const sign = safeMg < 0 ? '-' : '';
  const abs = Math.abs(safeMg);
  const whole = Math.floor(abs / 1000);
  const frac = String(abs % 1000).padStart(3, '0');
  return `${sign}${whole}.${frac}${withUnit ? ' g' : ''}`;
}

/**
 * Convert 22K rate per gram (916 ppt) to implied 24K (999/1000 fine) rate per gram.
 */
export function fineRateFrom22k(rate22kPerGram: number): number {
  return Math.round((rate22kPerGram * 1000) / 916);
}

/**
 * Compute ₹ value of fine gold in integer mg given 22K rate per gram.
 */
export function fineMgToInr(fineMg: number, rate22kPerGram: number): number {
  const fineRate = fineRateFrom22k(rate22kPerGram);
  return Math.round((fineMg / 1000) * fineRate);
}

/**
 * Format rupees using authentic Indian digit grouping (₹1,25,000).
 */
export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  const negative = rounded < 0;
  const absStr = String(Math.abs(rounded));
  if (absStr.length <= 3) {
    return `${negative ? '-' : ''}₹${absStr}`;
  }
  const lastThree = absStr.slice(-3);
  const rest = absStr.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}₹${groupedRest},${lastThree}`;
}

export interface KarigarBalanceBreakdown {
  fineIssuedMg: number;
  fineReturnedItemMg: number;
  fineReturnedScrapMg: number;
  approvedGhatMg: number;
  settlementGoldMg: number;
  disputeAdjustmentMg: number;
  balanceFineMg: number;
  unconfirmedCount: number;
  contestedCount: number;
  oldestUnsettledDays: number;
}

/**
 * Deterministic Karigar Balance calculation.
 * ONLY COUNTERSIGNED entries count.
 * Balance = fine issued − fine in returned items − fine in scrap − approved ghat − gold settlements − dispute adjustments.
 */
export function calculateKarigarBalance(
  entries: LedgerEntry[],
  karigarId: string,
  nowDate = new Date()
): KarigarBalanceBreakdown {
  let fineIssuedMg = 0;
  let fineReturnedItemMg = 0;
  let fineReturnedScrapMg = 0;
  let approvedGhatMg = 0;
  let settlementGoldMg = 0;
  let disputeAdjustmentMg = 0;
  let unconfirmedCount = 0;
  let contestedCount = 0;
  let oldestIssueMs: number | null = null;

  for (const e of entries) {
    if (e.karigarId !== karigarId) continue;

    if (e.status === 'AWAITING_COUNTERSIGN') {
      unconfirmedCount += 1;
      continue;
    }
    if (e.status === 'CONTESTED') {
      contestedCount += 1;
      continue;
    }
    if (e.status !== 'COUNTERSIGNED') {
      continue;
    }

    switch (e.type) {
      case 'ISSUE': {
        fineIssuedMg += e.fine_mg;
        const ts = Date.parse(e.timestamp);
        if (!Number.isNaN(ts) && (oldestIssueMs === null || ts < oldestIssueMs)) {
          oldestIssueMs = ts;
        }
        break;
      }
      case 'RETURN_ITEM':
        fineReturnedItemMg += e.fine_mg;
        break;
      case 'RETURN_SCRAP':
        fineReturnedScrapMg += e.fine_mg;
        break;
      case 'GHAT_APPROVED':
        approvedGhatMg += e.fine_mg;
        break;
      case 'SETTLEMENT_GOLD':
        settlementGoldMg += e.fine_mg;
        break;
      case 'DISPUTE_ADJUSTMENT':
        disputeAdjustmentMg += e.fine_mg;
        break;
      case 'GHAT_AGREEMENT':
      case 'SETTLEMENT_CASH':
        // Agreements and cash settlements do not alter fine gold mass directly
        break;
    }
  }

  const balanceFineMg =
    fineIssuedMg -
    fineReturnedItemMg -
    fineReturnedScrapMg -
    approvedGhatMg -
    settlementGoldMg -
    disputeAdjustmentMg;

  let oldestUnsettledDays = 0;
  if (balanceFineMg > 0 && oldestIssueMs !== null) {
    oldestUnsettledDays = Math.max(
      1,
      Math.floor((nowDate.getTime() - oldestIssueMs) / (1000 * 60 * 60 * 24))
    );
  }

  return {
    fineIssuedMg,
    fineReturnedItemMg,
    fineReturnedScrapMg,
    approvedGhatMg,
    settlementGoldMg,
    disputeAdjustmentMg,
    balanceFineMg,
    unconfirmedCount,
    contestedCount,
    oldestUnsettledDays,
  };
}

export interface OrderReconciliation {
  fineIssuedMg: number;
  grossIssuedMg: number;
  fineReturnedItemsMg: number;
  grossReturnedItemsMg: number;
  fineReturnedScrapMg: number;
  approvedGhatMg: number;
  settlementGoldMg: number;
  disputeAdjustmentMg: number;
  actualLossMg: number;
  actualLossPct: number;
  allowedGhatMg: number;
  excessGhatMg: number;
  remainingFineMg: number;
}

/**
 * Deterministic per-order reconciliation using ONLY COUNTERSIGNED entries
 * (optionally including hypothetical new return weights for live preview).
 */
export function calculateOrderReconciliation(
  entries: LedgerEntry[],
  order: Order,
  previewReturnItemFineMg = 0,
  previewReturnScrapFineMg = 0
): OrderReconciliation {
  let fineIssuedMg = 0;
  let grossIssuedMg = 0;
  let fineReturnedItemsMg = 0;
  let grossReturnedItemsMg = 0;
  let fineReturnedScrapMg = 0;
  let approvedGhatMg = 0;
  let settlementGoldMg = 0;
  let disputeAdjustmentMg = 0;

  for (const e of entries) {
    if (e.orderId !== order.id || e.status !== 'COUNTERSIGNED') continue;
    if (e.type === 'ISSUE') {
      fineIssuedMg += e.fine_mg;
      grossIssuedMg += e.weight_mg;
    } else if (e.type === 'RETURN_ITEM') {
      fineReturnedItemsMg += e.fine_mg;
      grossReturnedItemsMg += e.weight_mg;
    } else if (e.type === 'RETURN_SCRAP') {
      fineReturnedScrapMg += e.fine_mg;
    } else if (e.type === 'GHAT_APPROVED') {
      approvedGhatMg += e.fine_mg;
    } else if (e.type === 'SETTLEMENT_GOLD') {
      settlementGoldMg += e.fine_mg;
    } else if (e.type === 'DISPUTE_ADJUSTMENT') {
      disputeAdjustmentMg += e.fine_mg;
    }
  }

  const totalReturnedFine =
    fineReturnedItemsMg + fineReturnedScrapMg + previewReturnItemFineMg + previewReturnScrapFineMg;

  const actualLossMg =
    totalReturnedFine > 0 ? Math.max(0, fineIssuedMg - totalReturnedFine) : 0;

  const actualLossPct =
    fineIssuedMg > 0 ? Number(((actualLossMg / fineIssuedMg) * 100).toFixed(2)) : 0;

  const allowedGhatMg = Math.round((fineIssuedMg * order.agreedGhatPct) / 100);
  const excessGhatMg = Math.max(0, actualLossMg - allowedGhatMg);

  const remainingFineMg =
    fineIssuedMg -
    fineReturnedItemsMg -
    fineReturnedScrapMg -
    approvedGhatMg -
    settlementGoldMg -
    disputeAdjustmentMg;

  return {
    fineIssuedMg,
    grossIssuedMg,
    fineReturnedItemsMg,
    grossReturnedItemsMg,
    fineReturnedScrapMg,
    approvedGhatMg,
    settlementGoldMg,
    disputeAdjustmentMg,
    actualLossMg,
    actualLossPct,
    allowedGhatMg,
    excessGhatMg,
    remainingFineMg,
  };
}

export interface DeadlineRiskAssessment {
  level: DeadlineRiskLevel;
  daysLeft: number;
  score: number;
  reasons: LocalizedText[];
  nudgeMessage: LocalizedText;
  suggestedBackupKarigar?: Karigar;
}

/**
 * Deterministic Deadline Risk Agent computation.
 * Uses days left, work progress %, occasion pressure, and karigar's past delay pattern.
 */
export function assessDeadlineRisk(
  order: Order,
  karigar: Karigar,
  allKarigars: Karigar[],
  referenceDateStr = '2026-10-28'
): DeadlineRiskAssessment {
  const refMs = Date.parse(referenceDateStr);
  const dueMs = Date.parse(order.dueDate);
  const daysLeft = Math.ceil((dueMs - refMs) / (1000 * 60 * 60 * 24));
  const remainingWorkPct = 100 - order.progressPct;

  let riskPoints = 0;
  const reasons: LocalizedText[] = [];

  if (order.status === 'SETTLED') {
    return {
      level: 'LOW',
      daysLeft,
      score: 0,
      reasons: [
        {
          en: 'Order is already settled and closed.',
          hi: 'ऑर्डर पहले ही सेटल और बंद हो चुका है।',
          mr: 'ऑर्डर आधीच सेटल आणि बंद झाली आहे.',
        },
      ],
      nudgeMessage: { en: '', hi: '', mr: '' },
    };
  }

  if (daysLeft <= 3 && remainingWorkPct > 25) {
    riskPoints += 50;
    reasons.push({
      en: `Only ${daysLeft} days left for ${order.occasion.en}, with ${remainingWorkPct}% work remaining.`,
      hi: `${order.occasion.hi} के लिए केवल ${daysLeft} दिन बचे हैं और ${remainingWorkPct}% काम बाकी है।`,
      mr: `${order.occasion.mr} साठी फक्त ${daysLeft} दिवस उरले आहेत आणि ${remainingWorkPct}% काम शिल्लक आहे.`,
    });
  } else if (daysLeft <= 6 && remainingWorkPct > 45) {
    riskPoints += 35;
    reasons.push({
      en: `${daysLeft} days left until due date, progress is ${order.progressPct}%.`,
      hi: `तारीख में ${daysLeft} दिन बाकी हैं और काम ${order.progressPct}% हुआ है।`,
      mr: `तारखेला ${daysLeft} दिवस बाकी आहेत आणि काम ${order.progressPct}% झाले आहे.`,
    });
  } else {
    reasons.push({
      en: `${daysLeft} days remaining with ${order.progressPct}% progress logged.`,
      hi: `${daysLeft} दिन शेष हैं और ${order.progressPct}% काम दर्ज है।`,
      mr: `${daysLeft} दिवस शिल्लक आहेत आणि ${order.progressPct}% काम नोंदवले आहे.`,
    });
  }

  if (karigar.historicalFestivalDelayRate >= 0.35) {
    riskPoints += 30;
    const pct = Math.round(karigar.historicalFestivalDelayRate * 100);
    reasons.push({
      en: `${karigar.name} had ${pct}% late deliveries during previous festival rushes.`,
      hi: `${karigar.nameDevanagari} के पिछले त्योहार सीज़न में ${pct}% ऑर्डर देर से आए थे।`,
      mr: `${karigar.nameDevanagari} यांचे मागील सणांच्या काळात ${pct}% ऑर्डर उशिरा आले होते.`,
    });
  }

  if (order.status === 'DISPUTED') {
    riskPoints += 30;
    reasons.push({
      en: 'An open ghat or weight contest is currently pausing final handover.',
      hi: 'घाट या वज़न पर आपत्ति के कारण अंतिम सौंपना रुका हुआ है।',
      mr: 'घाट किंवा वजनाच्या वा्यामुळे अंतिम सुपूर्दगी थांबली आहे.',
    });
  }

  let level: DeadlineRiskLevel = 'LOW';
  if (riskPoints >= 60) level = 'HIGH';
  else if (riskPoints >= 30) level = 'MEDIUM';

  // Find a suitable backup karigar (different karigar with specialty match or best on-time record)
  const candidates = allKarigars
    .filter((k) => k.id !== karigar.id && k.pastOrdersCompleted > 0)
    .sort((a, b) => {
      const aMatch = a.specialties.includes(order.category) ? 1 : 0;
      const bMatch = b.specialties.includes(order.category) ? 1 : 0;
      if (bMatch !== aMatch) return bMatch - aMatch;
      const aRate = a.pastOnTimeOrders / Math.max(1, a.pastOrdersCompleted);
      const bRate = b.pastOnTimeOrders / Math.max(1, b.pastOrdersCompleted);
      return bRate - aRate;
    });

  const suggestedBackupKarigar = level !== 'LOW' ? candidates[0] : undefined;

  const nudgeMessage: LocalizedText = {
    en: `Namaste ${karigar.name} ji, gentle reminder for ${order.title.en} (${order.occasion.en}, due ${order.dueDate}). Please let us know if you need any support or extra hands to finish on time.`,
    hi: `नमस्ते ${karigar.nameDevanagari} जी, ${order.title.hi} (${order.occasion.hi}, तारीख ${order.dueDate}) के लिए एक छोटा सा रिमाइंडर। अगर समय पर पूरा करने में किसी मदद की ज़रूरत हो तो ज़रूर बताएं।`,
    mr: `नमस्कार ${karigar.nameDevanagari} जी, ${order.title.mr} (${order.occasion.mr}, तारीख ${order.dueDate}) साठी एक विनम्र आठवण. वेळेवर पूर्ण करण्यासाठी काही मदत लागल्यास नक्की कळवा.`,
  };

  return {
    level,
    daysLeft,
    score: riskPoints,
    reasons,
    nudgeMessage,
    suggestedBackupKarigar,
  };
}

/**
 * Deterministic Settlement Drafter.
 * Never finalises on its own — both jeweller and karigar must approve.
 */
export function buildSettlementDraft(
  order: Order,
  entries: LedgerEntry[],
  rate22kPerGram: number,
  existingId?: string
): SettlementRecord {
  const recon = calculateOrderReconciliation(entries, order);
  const fineRate = fineRateFrom22k(rate22kPerGram);

  // Gross labour calculation based on finished weight (or issued weight if not yet returned) or pieces
  const weightForLabourGrams =
    (recon.grossReturnedItemsMg > 0 ? recon.grossReturnedItemsMg : recon.grossIssuedMg) / 1000;

  const labourGrossInr =
    order.labourBasis === 'per_gram'
      ? Math.round(weightForLabourGrams * order.labourRateInr)
      : Math.round(order.pieceCount * order.labourRateInr);

  // Approved ghat already credited; if excess ghat exists beyond approved ghat, show deduction option
  const netGoldPositionMg = recon.remainingFineMg;
  const ghatDeductionInr =
    recon.excessGhatMg > 0 ? Math.round((recon.excessGhatMg / 1000) * fineRate) : 0;

  const netCashPayableInr = Math.max(0, labourGrossInr - ghatDeductionInr);

  return {
    id: existingId || `SET-${order.code}`,
    orderId: order.id,
    karigarId: order.karigarId,
    createdAt: new Date().toISOString(),
    fineIssuedMg: recon.fineIssuedMg,
    fineReturnedItemsMg: recon.fineReturnedItemsMg,
    fineReturnedScrapMg: recon.fineReturnedScrapMg,
    allowedGhatMg: recon.allowedGhatMg,
    actualLossMg: recon.actualLossMg,
    approvedGhatDeductionMg: recon.approvedGhatMg,
    netGoldPositionMg,
    labourGrossInr,
    ghatDeductionInr,
    netCashPayableInr,
    goldRate22kPerGram: rate22kPerGram,
    fineRate24kPerGram: fineRate,
    jewellerApproved: false,
    karigarApproved: false,
    paymentDueDate: order.dueDate,
    status: 'AWAITING_BOTH',
  };
}

export interface KarigarTrustComponents {
  hasHistory: boolean;
  onTimeCompleted: number;
  totalCompleted: number;
  onTimeRatePct: number | null;
  avgGhatVsAgreedPct: number | null;
  cleanSettlementsCount: number;
  contestedEntriesCount: number;
  avgPaymentDelayReceivedDays: number;
  yearsWithCurrentShop: number;
  backingEntryIds: string[];
}

/**
 * Component-based Trust Profile calculation (NEVER an opaque single score).
 */
export function computeKarigarTrustComponents(
  karigar: Karigar,
  entries: LedgerEntry[],
  settlements: SettlementRecord[]
): KarigarTrustComponents {
  const kEntries = entries.filter((e) => e.karigarId === karigar.id);
  const countersigned = kEntries.filter((e) => e.status === 'COUNTERSIGNED');
  const contested = kEntries.filter((e) => e.status === 'CONTESTED');
  const settledHere = settlements.filter(
    (s) => s.karigarId === karigar.id && s.status === 'SETTLED'
  );

  const totalCompleted = karigar.pastOrdersCompleted + settledHere.length;
  const onTimeCompleted = karigar.pastOnTimeOrders + settledHere.length;
  const hasHistory = totalCompleted > 0 || countersigned.length > 0;

  const onTimeRatePct =
    totalCompleted > 0 ? Math.round((onTimeCompleted / totalCompleted) * 100) : null;

  return {
    hasHistory,
    onTimeCompleted,
    totalCompleted,
    onTimeRatePct,
    avgGhatVsAgreedPct: totalCompleted > 0 ? karigar.historicalAvgGhatDiffPct : null,
    cleanSettlementsCount: karigar.pastOrdersCompleted + settledHere.length - contested.length,
    contestedEntriesCount: contested.length,
    avgPaymentDelayReceivedDays: karigar.historicalPaymentDelayDays,
    yearsWithCurrentShop: karigar.yearsWithShop,
    backingEntryIds: countersigned.map((e) => e.id),
  };
}

/**
 * Calculate days payment has been delayed beyond due date.
 */
export function calculatePaymentDelayDays(
  dueDate: string,
  paidAt?: string,
  referenceDateStr = '2026-10-28'
): number {
  const dueMs = Date.parse(dueDate);
  const compareMs = paidAt ? Date.parse(paidAt) : Date.parse(referenceDateStr);
  if (Number.isNaN(dueMs) || Number.isNaN(compareMs)) return 0;
  const diffDays = Math.floor((compareMs - dueMs) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}
