import { computeEntryHashSync, GENESIS_HASH } from '../engine/crypto';
import { computeFineMg } from '../engine/math';
import { createSimulatedScalePhoto } from '../engine/scalePhoto';
import {
  AgentLogEntry,
  ChatMessage,
  DisputeCase,
  GhatCheckProposal,
  Karigar,
  LedgerEntry,
  MSMEValidationData,
  Order,
  SettlementRecord,
} from '../engine/types';

export const SHOP_ID = 'shop-deshpande-pune';
export const SHOP_NAME = 'Deshpande & Sons Saraf';
export const SHOP_CITY = 'Laxmi Road, Pune';
export const INITIAL_22K_RATE = 7150; // ₹7,150/g (~₹7,805/g 24K fine)

export const INITIAL_KARIGARS: Karigar[] = [
  {
    id: 'kar-ramesh',
    name: 'Ramesh Sutar',
    nameDevanagari: 'रमेश सुतार',
    phone: '+91 98220 41108',
    city: 'Kasba Peth, Pune',
    specialties: ['chain', 'bangle'],
    yearsWithShop: 20,
    pastOrdersCompleted: 142,
    pastOnTimeOrders: 139,
    historicalFestivalDelayRate: 0.05,
    historicalAvgGhatDiffPct: -0.08, // Consistently saves gold vs allowed ghat
    historicalPaymentDelayDays: 2,
    relationships: [
      { shopName: 'Deshpande & Sons Saraf', city: 'Pune', years: 20 },
      { shopName: 'Gadgil Heritage Works', city: 'Pune', years: 11 },
    ],
    trustSharingEnabled: true,
    trustSharedWith: ['Deshpande & Sons Saraf', 'Pune Sarafa Co-op Credit'],
  },
  {
    id: 'kar-iqbal',
    name: 'Sheikh Iqbal',
    nameDevanagari: 'शेख इकबाल',
    phone: '+91 98231 77420',
    city: 'Raviwar Peth, Pune',
    specialties: ['necklace_set', 'filigree'],
    yearsWithShop: 9,
    pastOrdersCompleted: 64,
    pastOnTimeOrders: 51,
    historicalFestivalDelayRate: 0.45, // Good artisan, historically late near Diwali/weddings
    historicalAvgGhatDiffPct: 0.04,
    historicalPaymentDelayDays: 6,
    relationships: [
      { shopName: 'Deshpande & Sons Saraf', city: 'Pune', years: 9 },
      { shopName: 'Kulkarni Jewels', city: 'Kolhapur', years: 5 },
    ],
    trustSharingEnabled: false,
    trustSharedWith: ['Deshpande & Sons Saraf'],
  },
  {
    id: 'kar-prakash',
    name: 'Prakash Sonar',
    nameDevanagari: 'प्रकाश सोनार',
    phone: '+91 97654 22891',
    city: 'Shukrawar Peth, Pune',
    specialties: ['chain', 'casting', 'bangle'],
    yearsWithShop: 6,
    pastOrdersCompleted: 38,
    pastOnTimeOrders: 34,
    historicalFestivalDelayRate: 0.2,
    historicalAvgGhatDiffPct: 0.18,
    historicalPaymentDelayDays: 9, // Paid late historically
    relationships: [{ shopName: 'Deshpande & Sons Saraf', city: 'Pune', years: 6 }],
    trustSharingEnabled: true,
    trustSharedWith: ['Deshpande & Sons Saraf'],
  },
  {
    id: 'kar-sunil',
    name: 'Sunil Jadhav',
    nameDevanagari: 'सुनील जाधव',
    phone: '+91 90112 65033',
    city: 'Sangli / Pune',
    specialties: ['ring', 'chain'],
    yearsWithShop: 0,
    pastOrdersCompleted: 0,
    pastOnTimeOrders: 0,
    historicalFestivalDelayRate: 0,
    historicalAvgGhatDiffPct: 0,
    historicalPaymentDelayDays: 0,
    relationships: [{ shopName: 'Deshpande & Sons Saraf (Trial)', city: 'Pune', years: 0 }],
    trustSharingEnabled: false,
    trustSharedWith: [],
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ord-diwali-01',
    code: 'KT-26-101',
    shopId: SHOP_ID,
    karigarId: 'kar-ramesh',
    category: 'chain',
    title: {
      en: '22K Handcrafted Box Chain (50g)',
      hi: '22K हाथ से बनी बॉक्स चेन (50g)',
      mr: '22K हाताने बनवलेली बॉक्स साखळी (50g)',
    },
    occasion: { en: 'Diwali', hi: 'दिवाली', mr: 'दिवाळी' },
    createdAt: '2026-10-12T09:30:00Z',
    dueDate: '2026-10-30',
    progressPct: 100,
    agreedGhatPct: 1.0,
    labourRateInr: 420,
    labourBasis: 'per_gram',
    pieceCount: 1,
    status: 'READY_TO_SETTLE',
  },
  {
    id: 'ord-diwali-02',
    code: 'KT-26-102',
    shopId: SHOP_ID,
    karigarId: 'kar-iqbal',
    category: 'necklace_set',
    title: {
      en: 'Bridal Ranihaar & Filigree Set (110g)',
      hi: 'दुल्हन रानीहार व फिलीग्री सेट (110g)',
      mr: 'वधू राणीहार आणि फिलीग्री सेट (110g)',
    },
    occasion: { en: 'Diwali / Wedding', hi: 'दिवाली / शादी', mr: 'दिवाळी / लग्न' },
    createdAt: '2026-10-14T11:00:00Z',
    dueDate: '2026-10-30', // 2 days left from ref 2026-10-28 -> HIGH RISK!
    progressPct: 45,
    agreedGhatPct: 2.5,
    labourRateInr: 680,
    labourBasis: 'per_gram',
    pieceCount: 3,
    status: 'ACTIVE',
  },
  {
    id: 'ord-diwali-03',
    code: 'KT-26-103',
    shopId: SHOP_ID,
    karigarId: 'kar-prakash',
    category: 'chain',
    title: {
      en: 'Diwali Rope Chain Lot (49.6g fine base)',
      hi: 'दिवाली रोप चेन लॉट (49.6g)',
      mr: 'दिवाळी रोप साखळी लॉट (49.6g)',
    },
    occasion: { en: 'Diwali', hi: 'दिवाली', mr: 'दिवाळी' },
    createdAt: '2026-10-15T10:15:00Z',
    dueDate: '2026-10-29', // 1 day left + disputed -> HIGH RISK!
    progressPct: 70,
    agreedGhatPct: 1.0,
    labourRateInr: 400,
    labourBasis: 'per_gram',
    pieceCount: 2,
    status: 'DISPUTED',
  },
  {
    id: 'ord-trial-04',
    code: 'KT-26-104',
    shopId: SHOP_ID,
    karigarId: 'kar-sunil',
    category: 'ring',
    title: {
      en: 'Trial Gents Signet Rings (20g)',
      hi: 'ट्रायल जेंट्स अंगूठी (20g)',
      mr: 'चाचणी पुरुष अंगठी (20g)',
    },
    occasion: { en: 'Dhanteras', hi: 'धनतेरस', mr: 'धनत्रयोदशी' },
    createdAt: '2026-10-26T14:20:00Z',
    dueDate: '2026-11-05',
    progressPct: 30,
    agreedGhatPct: 1.8,
    labourRateInr: 1200,
    labourBasis: 'per_piece',
    pieceCount: 2,
    status: 'ACTIVE',
  },
];

function buildChainedSeedEntries(): LedgerEntry[] {
  const rawEntries: Array<Omit<LedgerEntry, 'prevHash' | 'hash'>> = [
    // 1. Ramesh issued 50.000 g 22K (916) -> 45.800 g fine (COUNTERSIGNED)
    {
      id: 'ENT-001',
      orderId: 'ord-diwali-01',
      shopId: SHOP_ID,
      karigarId: 'kar-ramesh',
      type: 'ISSUE',
      weight_mg: 50000,
      purity_ppt: 916,
      fine_mg: computeFineMg(50000, 916), // 45800
      timestamp: '2026-10-12T09:35:00Z',
      notes: 'Issued 50.000 g 22K bar for Diwali Box Chain. Agreed ghat 1.0%.',
      notesLocalized: {
        en: 'Issued 50.000 g 22K bar for Diwali Box Chain. Agreed ghat 1.0%.',
        hi: 'दिवाली बॉक्स चेन के लिए 50.000 ग्राम 22K सोना दिया। तय घाट 1.0%।',
        mr: 'दिवाळी बॉक्स साखळीसाठी 50.000 ग्रॅम 22K सोने दिले. ठरलेला घाट 1.0%.',
      },
      scalePhotoUrl: createSimulatedScalePhoto(50000, 916, 'ISSUE · ENT-001'),
      status: 'COUNTERSIGNED',
      createdBy: 'jeweller',
      counterSignedBy: 'karigar',
      counterSignedAt: '2026-10-12T09:41:00Z',
    },
    // 2. Ramesh returns finished Box Chain 47.200 g 916 -> 43.235 g fine
    {
      id: 'ENT-002',
      orderId: 'ord-diwali-01',
      shopId: SHOP_ID,
      karigarId: 'kar-ramesh',
      type: 'RETURN_ITEM',
      weight_mg: 47200,
      purity_ppt: 916,
      fine_mg: computeFineMg(47200, 916), // 43235
      timestamp: '2026-10-25T16:10:00Z',
      notes: 'Finished 22K Box Chain returned on time, hallmarked weight verified on scale.',
      notesLocalized: {
        en: 'Finished 22K Box Chain returned on time, weight verified on scale.',
        hi: 'तैयार 22K बॉक्स चेन समय पर वापस मिली, काँटे पर वज़न जाँचा गया।',
        mr: 'तयार 22K बॉक्स साखळी वेळेवर परत मिळाली, काट्यावर वजन तपासले.',
      },
      scalePhotoUrl: createSimulatedScalePhoto(47200, 916, 'RETURN · ENT-002'),
      status: 'COUNTERSIGNED',
      createdBy: 'jeweller',
      counterSignedBy: 'karigar',
      counterSignedAt: '2026-10-25T16:15:00Z',
    },
    // 3. Ramesh returns filings/scrap 2.400 g 900 -> 2.160 g fine
    {
      id: 'ENT-003',
      orderId: 'ord-diwali-01',
      shopId: SHOP_ID,
      karigarId: 'kar-ramesh',
      type: 'RETURN_SCRAP',
      weight_mg: 2400,
      purity_ppt: 900,
      fine_mg: computeFineMg(2400, 900), // 2160
      timestamp: '2026-10-25T16:18:00Z',
      notes: 'Clean bench filings and solder scrap returned (900 touch).',
      notesLocalized: {
        en: 'Clean bench filings and scrap returned (900 touch).',
        hi: 'बेंच की छीलन और स्क्रैप वापस (900 टच)।',
        mr: 'बेंचवरील छिलन व स्क्रॅप परत (900 टच).',
      },
      status: 'COUNTERSIGNED',
      createdBy: 'jeweller',
      counterSignedBy: 'karigar',
      counterSignedAt: '2026-10-25T16:20:00Z',
    },
    // 4. Ramesh approved ghat 0.405 g fine (0.88% — under 1.0% allowed!)
    {
      id: 'ENT-004',
      orderId: 'ord-diwali-01',
      shopId: SHOP_ID,
      karigarId: 'kar-ramesh',
      type: 'GHAT_APPROVED',
      weight_mg: 405,
      purity_ppt: 1000,
      fine_mg: 405,
      timestamp: '2026-10-25T16:25:00Z',
      notes: 'Actual loss 0.405 g fine (0.88%), within agreed 1.0% (0.458 g). Both approved.',
      notesLocalized: {
        en: 'Actual loss 0.405 g fine (0.88%), within agreed 1.0% (0.458 g). Both approved.',
        hi: 'असली घाट 0.405 g फाइन (0.88%), तय 1.0% (0.458 g) से कम। दोनों की मंज़ूरी।',
        mr: 'प्रत्यक्ष घाट 0.405 g फाइन (0.88%), ठरलेल्या 1.0% (0.458 g) पेक्षा कमी. दोघांनी मान्य केले.',
      },
      status: 'COUNTERSIGNED',
      createdBy: 'jeweller',
      counterSignedBy: 'karigar',
      counterSignedAt: '2026-10-25T16:26:00Z',
    },
    // 5. Sheikh Iqbal issued 110.000 g 22K for Bridal Ranihaar (HIGH concentration & HIGH deadline risk)
    {
      id: 'ENT-005',
      orderId: 'ord-diwali-02',
      shopId: SHOP_ID,
      karigarId: 'kar-iqbal',
      type: 'ISSUE',
      weight_mg: 110000,
      purity_ppt: 916,
      fine_mg: computeFineMg(110000, 916), // 100760
      timestamp: '2026-10-14T11:05:00Z',
      notes: 'Issued 110.000 g 22K gold for Bridal Ranihaar & Filigree Set. Agreed ghat 2.5%.',
      notesLocalized: {
        en: 'Issued 110.000 g 22K gold for Bridal Ranihaar & Filigree Set. Agreed ghat 2.5%.',
        hi: 'दुल्हन रानीहार व फिलीग्री सेट के लिए 110.000 ग्राम 22K सोना दिया। तय घाट 2.5%।',
        mr: 'वधू राणीहार आणि फिलीग्री सेटसाठी 110.000 ग्रॅम 22K सोने दिले. ठरलेला घाट 2.5%.',
      },
      scalePhotoUrl: createSimulatedScalePhoto(110000, 916, 'ISSUE · ENT-005'),
      status: 'COUNTERSIGNED',
      createdBy: 'jeweller',
      counterSignedBy: 'karigar',
      counterSignedAt: '2026-10-14T11:12:00Z',
    },
    // 6. Prakash Sonar issued 49.673 g 916 -> 45.500 g fine (COUNTERSIGNED)
    {
      id: 'ENT-006',
      orderId: 'ord-diwali-03',
      shopId: SHOP_ID,
      karigarId: 'kar-prakash',
      type: 'ISSUE',
      weight_mg: 49673,
      purity_ppt: 916,
      fine_mg: computeFineMg(49673, 916), // 45500
      timestamp: '2026-10-15T10:20:00Z',
      notes: 'Issued 49.673 g 22K (45.500 g fine) for Diwali Rope Chains. Agreed ghat 1.0% (0.455 g fine).',
      notesLocalized: {
        en: 'Issued 49.673 g 22K (45.500 g fine) for Diwali Rope Chains. Agreed ghat 1.0%.',
        hi: 'दिवाली रोप चेन के लिए 49.673 g 22K (45.500 g फाइन) दिया। तय घाट 1.0%।',
        mr: 'दिवाळी रोप साखळीसाठी 49.673 g 22K (45.500 g फाइन) दिले. ठरलेला घाट 1.0%.',
      },
      scalePhotoUrl: createSimulatedScalePhoto(49673, 916, 'ISSUE · ENT-006'),
      status: 'COUNTERSIGNED',
      createdBy: 'jeweller',
      counterSignedBy: 'karigar',
      counterSignedAt: '2026-10-15T10:24:00Z',
    },
    // 7. Prakash returns finished chain 46.800 g 916 -> 42.869 g fine (COUNTERSIGNED)
    {
      id: 'ENT-007',
      orderId: 'ord-diwali-03',
      shopId: SHOP_ID,
      karigarId: 'kar-prakash',
      type: 'RETURN_ITEM',
      weight_mg: 46800,
      purity_ppt: 916,
      fine_mg: computeFineMg(46800, 916), // 42869
      timestamp: '2026-10-26T17:10:00Z',
      notes: 'Finished Rope Chains weighed on shop scale: 46.800 g at 916 touch.',
      notesLocalized: {
        en: 'Finished Rope Chains weighed on shop scale: 46.800 g at 916 touch.',
        hi: 'तैयार रोप चेन का वज़न 46.800 g (916 टच) दर्ज किया गया।',
        mr: 'तयार रोप साखळीचे वजन 46.800 g (916 टच) नोंदवले.',
      },
      scalePhotoUrl: createSimulatedScalePhoto(46800, 916, 'RETURN · ENT-007'),
      status: 'COUNTERSIGNED',
      createdBy: 'jeweller',
      counterSignedBy: 'karigar',
      counterSignedAt: '2026-10-26T17:15:00Z',
    },
    // 8. Prakash scrap entry CONTESTED! Jeweller logged 2.215 g (900 touch = 1.994 g fine -> total loss 0.637 g = 1.4%, excess 0.182 g).
    // Prakash says scrap weighed 2.417 g on his bench scale before melting!
    {
      id: 'ENT-008',
      orderId: 'ord-diwali-03',
      shopId: SHOP_ID,
      karigarId: 'kar-prakash',
      type: 'RETURN_SCRAP',
      weight_mg: 2215,
      purity_ppt: 900,
      fine_mg: computeFineMg(2215, 900), // 1994
      timestamp: '2026-10-26T17:20:00Z',
      notes: 'Filings & scrap weighed 2.215 g (900 touch). Excess ghat 0.182 g fine flagged.',
      notesLocalized: {
        en: 'Filings & scrap weighed 2.215 g (900 touch). Excess ghat 0.182 g fine flagged.',
        hi: 'छीलन व स्क्रैप का वज़न 2.215 g (900 टच)। 0.182 g अतिरिक्त घाट दिखा।',
        mr: 'छिलन व स्क्रॅपचे वजन 2.215 g (900 टच). 0.182 g जादा घाट आढळला.',
      },
      status: 'CONTESTED',
      createdBy: 'jeweller',
      contestReason: 'weight',
      contestNote:
        'Bench scale showed 2.417 g before melting; requesting joint re-weigh of crucible dust.',
    },
    // 9. Sunil Jadhav (new karigar) issued 20.000 g 22K -> AWAITING_COUNTERSIGN so Karigar Confirmation screen has a live pending item immediately!
    {
      id: 'ENT-009',
      orderId: 'ord-trial-04',
      shopId: SHOP_ID,
      karigarId: 'kar-sunil',
      type: 'ISSUE',
      weight_mg: 20000,
      purity_ppt: 916,
      fine_mg: computeFineMg(20000, 916), // 18320
      timestamp: '2026-10-27T10:05:00Z',
      notes: 'Trial issue: 20.000 g 22K gold for 2 Signet Rings. Agreed ghat 1.8%.',
      notesLocalized: {
        en: 'Trial issue: 20.000 g 22K gold for 2 Signet Rings. Agreed ghat 1.8%.',
        hi: 'ट्रायल ऑर्डर: 2 अंगूठियों के लिए 20.000 g 22K सोना। तय घाट 1.8%।',
        mr: 'चाचणी ऑर्डर: 2 अंगठ्यांसाठी 20.000 g 22K सोने. ठरलेला घाट 1.8%.',
      },
      scalePhotoUrl: createSimulatedScalePhoto(20000, 916, 'ISSUE · ENT-009'),
      status: 'AWAITING_COUNTERSIGN',
      createdBy: 'jeweller',
    },
  ];

  const chained: LedgerEntry[] = [];
  let prevHash = GENESIS_HASH;
  for (const item of rawEntries) {
    const withPrev = { ...item, prevHash };
    const hash = computeEntryHashSync(withPrev, prevHash);
    chained.push({ ...withPrev, hash });
    prevHash = hash;
  }
  return chained;
}

export const INITIAL_ENTRIES: LedgerEntry[] = buildChainedSeedEntries();

export const INITIAL_GHAT_PROPOSALS: GhatCheckProposal[] = [
  {
    id: 'GHAT-PROP-01',
    orderId: 'ord-diwali-03',
    karigarId: 'kar-prakash',
    createdAt: '2026-10-26T17:22:00Z',
    issuedFineMg: 45500,
    returnedFineMg: 44863, // 42869 items + 1994 scrap
    allowedGhatPct: 1.0,
    allowedGhatMg: 455,
    actualLossPct: 1.4,
    actualLossMg: 637,
    excessGhatMg: 182,
    jewellerDecision: 'PENDING',
    karigarDecision: 'CONTESTED',
    resolved: false,
  },
];

export const INITIAL_DISPUTES: DisputeCase[] = [
  {
    id: 'DSP-001',
    orderId: 'ord-diwali-03',
    karigarId: 'kar-prakash',
    entryId: 'ENT-008',
    createdAt: '2026-10-26T17:30:00Z',
    jewellerClaimMg: 1994, // 2.215 g * 900
    karigarClaimMg: 2175, // 2.417 g * 900 -> 181 mg fine diff (~0.182 g)
    differenceMg: 182,
    purityPpt: 900,
    reason: 'weight',
    proposedSplitMg: 91,
    suggestedResolution: {
      en: 'Non-binding suggestion: Re-weigh crucible residue together on a calibrated 0.001 g scale, or split the 0.182 g fine variance equally (0.091 g each ≈ ₹710) if residue cannot be recovered. Requires both approvals.',
      hi: 'गैर-बाध्यकारी सुझाव: 0.001 g काँटे पर क्रूसिबल की राख दोबारा साथ में तौलें, या 0.182 g फाइन के अंतर को बराबर बाँटें (0.091 g प्रत्येक ≈ ₹710)। दोनों की सहमति ज़रूरी है।',
      mr: 'बंधनकारक नसलेला सल्ला: 0.001 g काट्यावर क्रुसिबलची राख एकत्र पुन्हा मोजा, किंवा 0.182 g फाइन फरक निम्मा-निम्मा करा (प्रत्येकी 0.091 g ≈ ₹710). दोघांची संमती आवश्यक आहे.',
    },
    jewellerAccepted: false,
    karigarAccepted: false,
    status: 'OPEN',
  },
];

export const INITIAL_SETTLEMENTS: SettlementRecord[] = [
  {
    id: 'SET-KT-26-101',
    orderId: 'ord-diwali-01',
    karigarId: 'kar-ramesh',
    createdAt: '2026-10-25T16:30:00Z',
    fineIssuedMg: 45800,
    fineReturnedItemsMg: 43235,
    fineReturnedScrapMg: 2160,
    allowedGhatMg: 458,
    actualLossMg: 405,
    approvedGhatDeductionMg: 405,
    netGoldPositionMg: 0, // Balanced to exact 0.000 g!
    labourGrossInr: 19824, // 47.2 g * ₹420/g
    ghatDeductionInr: 0,
    netCashPayableInr: 19824,
    goldRate22kPerGram: INITIAL_22K_RATE,
    fineRate24kPerGram: 7806,
    jewellerApproved: true,
    jewellerApprovedAt: '2026-10-25T16:35:00Z',
    karigarApproved: false, // Awaiting Ramesh's counter-sign!
    paymentDueDate: '2026-10-26', // 2 days elapsed -> demonstrates payment delay tracking
    status: 'AWAITING_BOTH',
  },
];

export const INITIAL_AGENT_LOGS: AgentLogEntry[] = [
  {
    id: 'LOG-001',
    agent: 'INTAKE',
    timestamp: '2026-10-27T10:05:10Z',
    summary: {
      en: 'Parsed draft issue for Sunil Jadhav: 20.000 g, 916 touch, Ring, Dhanteras.',
      hi: 'सुनील जाधव के लिए ड्राफ्ट एंट्री बनी: 20.000 g, 916 टच, अंगूठी, धनतेरस।',
      mr: 'सुनील जाधव साठी मसुदा नोंद तयार: 20.000 g, 916 टच, अंगठी, धनत्रयोदशी.',
    },
    reasoning: {
      en: 'Matched karigar "Sunil", weight "20 g", purity "22K → 916 ppt", category "Ring" (typical ghat 1.8%).',
      hi: 'कारीगर "सुनील", वज़न "20 g", शुद्धता "22K → 916", श्रेणी "अंगूठी" (सामान्य घाट 1.8%) मिलाया गया।',
      mr: 'कारागीर "सुनील", वजन "20 g", शुद्धता "22K → 916", प्रकार "अंगठी" (सामान्य घाट 1.8%) जुळवले.',
    },
    humanGate: {
      en: 'Waiting for Sunil Jadhav to confirm on WhatsApp/OTP card',
      hi: 'सुनील जाधव की व्हाट्सऐप/OTP पुष्टि का इंतज़ार',
      mr: 'सुनील जाधव यांच्या व्हॉट्सअ‍ॅप/OTP संमतीची प्रतीक्षा',
    },
    gateStatus: 'WAITING_HUMAN',
    relatedOrderId: 'ord-trial-04',
    relatedEntryId: 'ENT-009',
  },
  {
    id: 'LOG-002',
    agent: 'RECONCILER',
    timestamp: '2026-10-25T16:26:05Z',
    summary: {
      en: 'Reconciled KT-26-101 (Ramesh Sutar): 45.800 g issued = 43.235 g item + 2.160 g scrap + 0.405 g ghat (0.000 g remaining).',
      hi: 'KT-26-101 (रमेश सुतार) हिसाब मिला: 45.800 g दिया = 43.235 g माल + 2.160 g स्क्रैप + 0.405 g घाट (0.000 g शेष)।',
      mr: 'KT-26-101 (रमेश सुतार) हिशोब जुळला: 45.800 g दिले = 43.235 g दागिना + 2.160 g स्क्रॅप + 0.405 g घाट (0.000 g शिल्लक).',
    },
    reasoning: {
      en: 'Deterministic integer-milligram ledger calculation across counter-signed entries ENT-001 through ENT-004.',
      hi: 'पक्की एंट्री ENT-001 से ENT-004 पर सटीक मिलीग्राम गणना।',
      mr: 'संमती दिलेल्या ENT-001 ते ENT-004 नोंदींवर अचूक मिलिग्रॅम गणित.',
    },
    humanGate: {
      en: 'Deterministic pure math — no gate needed',
      hi: 'सटीक गणित — किसी गेट की ज़रूरत नहीं',
      mr: 'अचूक गणित — गेटची आवश्यकता नाही',
    },
    gateStatus: 'NO_GATE_DETERMINISTIC',
    relatedOrderId: 'ord-diwali-01',
  },
  {
    id: 'LOG-003',
    agent: 'WASTAGE',
    timestamp: '2026-10-26T17:22:15Z',
    summary: {
      en: 'Flagged excess ghat on KT-26-103 (Prakash): Allowed 1.0% (0.455 g fine) vs Actual 1.4% (0.637 g fine). Excess 0.182 g fine.',
      hi: 'KT-26-103 (प्रकाश) में अतिरिक्त घाट मिला: तय 1.0% (0.455 g) बनाम असली 1.4% (0.637 g)। अंतर 0.182 g फाइन।',
      mr: 'KT-26-103 (प्रकाश) मध्ये जादा घाट आढळला: ठरलेला 1.0% (0.455 g) विरुद्ध प्रत्यक्ष 1.4% (0.637 g). फरक 0.182 g फाइन.',
    },
    reasoning: {
      en: 'Issued 45.500 g fine minus 42.869 g finished item minus 1.994 g scrap leaves 0.637 g loss (1.40%), exceeding agreed 1.0% by 182 mg.',
      hi: '45.500 g फाइन में से 42.869 g माल और 1.994 g स्क्रैप घटाकर 0.637 g (1.40%) घाट निकला, जो तय 1.0% से 182 mg अधिक है।',
      mr: '45.500 g फाइन मधून 42.869 g दागिना व 1.994 g स्क्रॅप वजा केल्यास 0.637 g (1.40%) घाट येतो, जो 182 mg जादा आहे.',
    },
    humanGate: {
      en: 'Waiting for both Jeweller & Prakash to accept, re-weigh, or settle excess',
      hi: 'जौहरी और प्रकाश दोनों के फ़ैसले का इंतज़ार',
      mr: 'सराफ आणि प्रकाश दोघांच्या निर्णयाची प्रतीक्षा',
    },
    gateStatus: 'WAITING_HUMAN',
    relatedOrderId: 'ord-diwali-03',
    relatedEntryId: 'ENT-008',
  },
  {
    id: 'LOG-004',
    agent: 'DEADLINE',
    timestamp: '2026-10-28T08:00:00Z',
    summary: {
      en: 'Marked KT-26-102 (Sheikh Iqbal, Bridal Ranihaar) HIGH deadline risk for Diwali.',
      hi: 'KT-26-102 (शेख इकबाल, रानीहार) को दिवाली के लिए उच्च समयसीमा जोखिम चिह्नित किया।',
      mr: 'KT-26-102 (शेख इकबाल, राणीहार) दिवाळीसाठी उच्च मुदत धोक्यात नोंदवले.',
    },
    reasoning: {
      en: 'Only 2 days left with 55% work remaining, and 45% historical festival delay rate. Proposed Ramesh Sutar as backup.',
      hi: 'केवल 2 दिन बाकी हैं, 55% काम शेष है और त्योहारों पर 45% देरी का इतिहास है। रमेश सुतार को बैकअप सुझाया।',
      mr: 'फक्त 2 दिवस बाकी आहेत, 55% काम शिल्लक आहे आणि सणांच्या काळात 45% उशिराचा इतिहास आहे. रमेश सुतार यांना बॅकअप सुचवले.',
    },
    humanGate: {
      en: 'Waiting for Jeweller to approve nudge or backup karigar',
      hi: 'जौहरी की मंज़ूरी (संदेश या बैकअप कारीगर) का इंतज़ार',
      mr: 'सराफाच्या संमतीची (संदेश किंवा बॅकअप कारागीर) प्रतीक्षा',
    },
    gateStatus: 'WAITING_HUMAN',
    relatedOrderId: 'ord-diwali-02',
  },
  {
    id: 'LOG-005',
    agent: 'SETTLEMENT',
    timestamp: '2026-10-25T16:30:15Z',
    summary: {
      en: 'Drafted closing statement SET-KT-26-101 for Ramesh Sutar: 0.000 g gold due, ₹19,824 majoori payable.',
      hi: 'रमेश सुतार के लिए सेटलमेंट ड्राफ्ट SET-KT-26-101 तैयार: 0.000 g सोना बकाया, ₹19,824 मजूरी देय।',
      mr: 'रमेश सुतार साठी हिशोब मसुदा SET-KT-26-101 तयार: 0.000 g सोने शिल्लक, ₹19,824 मजुरी देय.',
    },
    reasoning: {
      en: '47.200 g finished chain × ₹420/g = ₹19,824 gross labour; ₹0 excess ghat deduction because 0.88% < 1.0% agreed.',
      hi: '47.200 g तैयार चेन × ₹420/g = ₹19,824 मजूरी; 0.88% घाट तय सीमा से कम होने से ₹0 कटौती।',
      mr: '47.200 g तयार साखळी × ₹420/g = ₹19,824 मजुरी; 0.88% घाट मर्यादेत असल्याने ₹0 कपात.',
    },
    humanGate: {
      en: 'Jeweller approved; waiting for Ramesh Sutar to counter-sign',
      hi: 'जौहरी ने मंज़ूर किया; रमेश सुतार की पुष्टि बाकी',
      mr: 'सराफाने मान्य केले; रमेश सुतार यांची संमती बाकी',
    },
    gateStatus: 'WAITING_HUMAN',
    relatedOrderId: 'ord-diwali-01',
  },
  {
    id: 'LOG-006',
    agent: 'DISPUTE',
    timestamp: '2026-10-26T17:30:20Z',
    summary: {
      en: 'Prepared neutral timeline & 182 mg divergence replay for DSP-001 (KT-26-103).',
      hi: 'DSP-001 (KT-26-103) के लिए तटस्थ टाइमलाइन और 182 mg अंतर रीप्ले तैयार किया।',
      mr: 'DSP-001 (KT-26-103) साठी तटस्थ टाइमलाइन आणि 182 mg फरक रीप्ले तयार केला.',
    },
    reasoning: {
      en: 'Built strictly from counter-signed entries ENT-006 & ENT-007 plus contested ENT-008; identical view for both parties.',
      hi: 'केवल पक्की एंट्री ENT-006, ENT-007 और आपत्ति वाली ENT-008 से तैयार; दोनों पक्षों के लिए समान विवरण।',
      mr: 'फक्त संमती दिलेल्या ENT-006, ENT-007 आणि आक्षेप असलेल्या ENT-008 वर आधारित; दोन्ही बाजूंसाठी समान दृश्य.',
    },
    humanGate: {
      en: 'Both parties see identical summary; suggested split requires dual approval',
      hi: 'दोनों पक्ष एक ही विवरण देखते हैं; समाधान के लिए दोनों की मंज़ूरी ज़रूरी',
      mr: 'दोन्ही बाजूंना समान विवरण दिसते; तोडग्यासाठी दोघांची संमती आवश्यक',
    },
    gateStatus: 'WAITING_HUMAN',
    relatedOrderId: 'ord-diwali-03',
    relatedEntryId: 'ENT-008',
  },
  {
    id: 'LOG-007',
    agent: 'TRUST_PROFILE',
    timestamp: '2026-10-25T16:40:00Z',
    summary: {
      en: 'Refreshed component trust metrics for Ramesh Sutar (98% on-time across 142 orders, -0.08% avg ghat).',
      hi: 'रमेश सुतार के भरोसा आंकड़े अपडेट: 142 ऑर्डर में 98% समय पर डिलीवरी, -0.08% औसत घाट।',
      mr: 'रमेश सुतार यांचे विश्वास घटक अद्ययावत: 142 ऑर्डरपैकी 98% वेळेवर, -0.08% सरासरी घाट.',
    },
    reasoning: {
      en: 'Computed transparently from verified historical & counter-signed entries with zero opaque scoring.',
      hi: 'बिना किसी छुपे स्कोर के, पक्की एंट्री के आधार पर पारदर्शी गणना।',
      mr: 'कोणत्याही गुप्त स्कोअरशिवाय, संमती दिलेल्या नोंदींवरून पारदर्शक गणना.',
    },
    humanGate: {
      en: 'Karigar owns sharing toggle (currently shared with 2 parties)',
      hi: 'कारीगर के पास शेयरिंग नियंत्रण (वर्तमान में 2 पक्षों से साझा)',
      mr: 'कारागिराकडे शेअरिंग नियंत्रण (सध्या 2 पक्षांशी शेअर)',
    },
    gateStatus: 'PASSED',
  },
];

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'MSG-001',
    karigarId: 'kar-ramesh',
    sender: 'jeweller',
    timestamp: '2026-10-25T16:36:00Z',
    text: 'Ramesh ji, SET-KT-26-101 ka ₹19,824 majoori statement bhej diya hai. Ek baar check karke Haan daba dein.',
  },
  {
    id: 'MSG-002',
    karigarId: 'kar-ramesh',
    sender: 'karigar',
    timestamp: '2026-10-25T16:42:00Z',
    text: 'Namaste Seth ji, ghat 0.88% sahi dikha raha hai. Abhi confirm kar deta hoon.',
  },
  {
    id: 'MSG-003',
    karigarId: 'kar-prakash',
    sender: 'karigar',
    timestamp: '2026-10-26T17:28:00Z',
    text: 'Seth ji, mere bench kaante par chhilan 2.417 g tha. Ek baar crucible ki raakh saath mein dobara taul lein.',
    linkedEntryId: 'ENT-008',
  },
  {
    id: 'MSG-004',
    karigarId: 'kar-sunil',
    sender: 'system',
    timestamp: '2026-10-27T10:06:00Z',
    text: 'WhatsApp OTP Link sent to Sunil Jadhav: "Sunil ji, aapko 20.000 g, 22K, ring ke liye mila hai. Sahi hai?"',
    linkedEntryId: 'ENT-009',
  },
];

export const INITIAL_MSME_VALIDATION: MSMEValidationData = {
  useNAFallback: true,
  jewellersInterviewed: '[N]',
  karigarsInterviewed: '[N]',
  clusterName: 'Pune Sarafa Cluster (Laxmi Road / Raviwar Peth)',
  whatTheySaid: '[To be recorded after field interviews — do not fabricate quotes]',
  howProductChanged: '[To be updated after pilot feedback]',
};
