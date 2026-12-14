import {
  AgentModule,
  ContestReason,
  DesignCategory,
  EntryStatus,
  EntryType,
  Language,
  LocalizedText,
  UserRole,
} from '../engine/types';

export function pickText(text: LocalizedText, lang: Language): string {
  return text[lang] || text.en;
}

export const CATEGORY_LABELS: Record<DesignCategory, LocalizedText> = {
  chain: { en: 'Chain', hi: 'चेन', mr: 'साखळी (चेन)' },
  bangle: { en: 'Bangle', hi: 'कंगन / चूड़ी', mr: 'बांगडी / पाटली' },
  necklace_set: { en: 'Necklace Set', hi: 'हार सेट', mr: 'हार सेट' },
  filigree: { en: 'Filigree', hi: 'फिलीग्री / जाली', mr: 'फिलीग्री / जाळी' },
  casting: { en: 'Casting', hi: 'कास्टिंग', mr: 'कास्टिंग' },
  ring: { en: 'Ring', hi: 'अंगूठी', mr: 'अंगठी' },
  other: { en: 'Other', hi: 'अन्य', mr: 'इतर' },
};

export const STATUS_LABELS: Record<EntryStatus, LocalizedText> = {
  DRAFT: { en: 'Draft', hi: 'ड्राफ्ट', mr: 'मसुदा' },
  AWAITING_COUNTERSIGN: {
    en: 'Awaiting counter-sign',
    hi: 'पुष्टि बाकी',
    mr: 'संमती बाकी',
  },
  COUNTERSIGNED: {
    en: 'Counter-signed ✓',
    hi: 'दोनों से पक्का ✓',
    mr: 'दोघांची संमती ✓',
  },
  CONTESTED: {
    en: 'Contested',
    hi: 'आपत्ति दर्ज',
    mr: 'आक्षेप नोंदवला',
  },
};

export const ENTRY_TYPE_LABELS: Record<EntryType, LocalizedText> = {
  ISSUE: { en: 'Gold Issued', hi: 'सोना दिया', mr: 'सोने दिले' },
  RETURN_ITEM: { en: 'Finished Return', hi: 'तैयार माल वापसी', mr: 'तयार दागिने परत' },
  RETURN_SCRAP: { en: 'Scrap / Filings', hi: 'छीलन / स्क्रैप', mr: 'कचरा / छिलन परत' },
  GHAT_AGREEMENT: { en: 'Ghat Agreement', hi: 'घाट सहमति', mr: 'घाट करार' },
  GHAT_APPROVED: { en: 'Approved Ghat', hi: 'स्वीकृत घाट', mr: 'मान्य घाट' },
  SETTLEMENT_GOLD: { en: 'Gold Settlement', hi: 'सोने से हिसाब', mr: 'सोन्याने हिशोब' },
  SETTLEMENT_CASH: { en: 'Cash / Majoori', hi: 'मजूरी भुगतान', mr: 'मजुरी देयक' },
  DISPUTE_ADJUSTMENT: { en: 'Dispute Resolution', hi: 'विवाद समायोजन', mr: 'तंटा समायोजन' },
};

export const CONTEST_REASON_LABELS: Record<ContestReason, LocalizedText> = {
  weight: { en: 'Weight mismatch', hi: 'वज़न में फ़र्क', mr: 'वजनात फरक' },
  purity: { en: 'Purity / Touch mismatch', hi: 'टच / शुद्धता में फ़र्क', mr: 'टच / शुद्धतेत फरक' },
  design: { en: 'Design / Category mismatch', hi: 'डिज़ाइन में फ़र्क', mr: 'डिझाइनमध्ये फरक' },
  date: { en: 'Due date mismatch', hi: 'तारीख में फ़र्क', mr: 'तारखेत फरक' },
  ghat: { en: 'Ghat (wastage) mismatch', hi: 'घाट % में फ़र्क', mr: 'घाट % मध्ये फरक' },
};

export const ROLE_LABELS: Record<UserRole, LocalizedText> = {
  jeweller: { en: 'Owner', hi: 'मालिक (जौहरी)', mr: 'मालक (सराफ)' },
  munim: { en: 'Munim', hi: 'मुनीम', mr: 'मुनीम' },
  karigar: { en: 'Karigar', hi: 'कारीगर', mr: 'कारागीर' },
  auditor: { en: 'Auditor', hi: 'ऑडिटर', mr: 'ऑडिटर' },
};

export const AGENT_LABELS: Record<AgentModule, LocalizedText> = {
  INTAKE: { en: 'Intake Agent', hi: 'एंट्री एजेंट', mr: 'नोंदणी एजंट' },
  RECONCILER: { en: 'Fine-Gold Reconciler', hi: 'फाइन गोल्ड हिसाब', mr: 'शुद्ध सोने हिशोब' },
  WASTAGE: { en: 'Wastage (Ghat) Agent', hi: 'घाट जाँच एजेंट', mr: 'घाट तपासणी एजंट' },
  DEADLINE: { en: 'Deadline Risk Agent', hi: 'समयसीमा एजेंट', mr: 'मुदत धोका एजंट' },
  SETTLEMENT: { en: 'Settlement Drafter', hi: 'सेटलमेंट ड्राफ्टर', mr: 'हिशोब मसुदा एजंट' },
  DISPUTE: { en: 'Dispute Replay Agent', hi: 'विवाद रीप्ले एजेंट', mr: 'तंटा रीप्ले एजंट' },
  TRUST_PROFILE: { en: 'Trust Profile Agent', hi: 'भरोसा प्रोफ़ाइल एजेंट', mr: 'विश्वास प्रोफाइल एजंट' },
};

export const UI_STRINGS = {
  // Navigation
  navDashboard: { en: 'Dashboard', hi: 'डैशबोर्ड', mr: 'डॅशबोर्ड' },
  navIssue: { en: 'New Issue', hi: 'सोना दें', mr: 'सोने द्या' },
  navConfirm: { en: 'Confirm', hi: 'पुष्टि करें', mr: 'संमती द्या' },
  navReturn: { en: 'Return & Ghat', hi: 'वापसी व घाट', mr: 'परत व घाट' },
  navOrders: { en: 'Orders & Risk', hi: 'ऑर्डर व जोखिम', mr: 'ऑर्डर व मुदत' },
  navSettlements: { en: 'Settlements', hi: 'हिसाब / मजूरी', mr: 'हिशोब / मजुरी' },
  navDisputes: { en: 'Disputes', hi: 'विवाद व रीप्ले', mr: 'तंटे व रीप्ले' },
  navTrust: { en: 'Trust Profile', hi: 'भरोसा प्रोफ़ाइल', mr: 'विश्वास प्रोफाइल' },
  navChat: { en: 'Karigar Chat', hi: 'कारीगर चैट', mr: 'कारागीर चॅट' },
  navWhatIf: { en: 'What-If Ghat', hi: 'घाट तुलना', mr: 'घाट तुलना' },
  navAgents: { en: 'Agent Log', hi: 'एजेंट लॉग', mr: 'एजंट लॉग' },
  navVerify: { en: 'Verify Hash', hi: 'हैश जाँचें', mr: 'हॅश तपासा' },
  navDeveloper: { en: 'Ledger & Tests', hi: 'लेजर व जाँच', mr: 'लेजर व चाचणी' },
  navSplitScreen: { en: 'Split Screen', hi: 'दो-फ़ोन डेमो', mr: 'दोन-फोन डेमो' },
  navFieldNotes: { en: 'Field Notes', hi: 'फ़ील्ड नोट्स', mr: 'फील्ड नोट्स' },
  navRoi: { en: 'ROI & Pricing', hi: 'ROI व कीमत', mr: 'ROI व किंमत' },
  navPilot: { en: 'Pilot Tracker', hi: 'पायलट ट्रैकर', mr: 'पायलट ट्रॅकर' },
  navPrivacy: { en: 'DPDP Privacy', hi: 'डेटा गोपनीयता', mr: 'DPDP गोपनीयता' },
  navJudgeQa: { en: 'Judge Q&A', hi: 'जज प्रश्नोत्तर', mr: 'जज प्रश्नोत्तरे' },
  navPresenter: { en: 'Presenter Mode', hi: 'प्रस्तुति मोड', mr: 'प्रेझेंटर मोड' },
  navAbout: { en: 'Real vs Seeded', hi: 'सच्चाई व डेटा', mr: 'वास्तव व नमुना' },
  navLanding: { en: 'Overview', hi: 'मुख्य पृष्ठ', mr: 'मुख्य पृष्ठ' },

  // Header / controls
  viewAs: { en: 'View as', hi: 'इस रूप में देखें', mr: 'भूमिका निवडा' },
  playStory: { en: 'Play 3-min story', hi: '3-मिनट स्टोरी चलाएँ', mr: '३-मिनिट स्टोरी पहा' },
  offlineBanner: {
    en: 'Saved on this phone, will sync when connected',
    hi: 'इस फ़ोन में सेव हो गया है, नेटवर्क आने पर सिंक होगा',
    mr: 'या फोनवर सेव्ह झाले आहे, नेटवर्क आल्यावर सिंक होईल',
  },
  goldRateLabel: { en: '22K Rate / g', hi: '22K भाव / ग्राम', mr: '22K दर / ग्रॅम' },
  ledgerBalanced: {
    en: 'Ledger integrity: balanced ✓',
    hi: 'लेजर अखंडता: संतुलित ✓',
    mr: 'लेजर अचूकता: संतुलित ✓',
  },
  ledgerTampered: {
    en: 'Chain broken — tamper detected',
    hi: 'चेन टूट गई — छेड़छाड़ मिली',
    mr: 'साखळी तुटली — छेडछाड आढळली',
  },

  // Dashboard
  fineGoldOut: { en: 'Fine Gold Out', hi: 'कारीगरों के पास शुद्ध सोना', mr: 'कारागिरांकडे शुद्ध सोने' },
  ordersAtRisk: { en: 'Orders at Risk', hi: 'जोखिम वाले ऑर्डर', mr: 'धोक्यातील ऑर्डर' },
  unconfirmedEntries: { en: 'Awaiting Confirm', hi: 'पुष्टि बाकी', mr: 'संमती बाकी' },
  openDisputes: { en: 'Open Disputes', hi: 'खुले विवाद', mr: 'प्रलंबित तंटे' },
  goldAtRiskTitle: { en: 'Gold at Risk & Concentration', hi: 'जोखिम में सोना व एकाग्रता', mr: 'धोक्यातील सोने व प्रमाण' },
  concentrationWarning: {
    en: 'Concentration notice: Over 40% of active fine gold sits with one karigar.',
    hi: 'ध्यान दें: सक्रिय शुद्ध सोने का 40% से अधिक हिस्सा एक ही कारीगर के पास है।',
    mr: 'सूचना: एकूण सक्रिय शुद्ध सोन्यापैकी 40% पेक्षा जास्त एकाच कारागिराकडे आहे.',
  },
  karigarLedgerList: { en: 'Karigar Accounts', hi: 'कारीगर खाते', mr: 'कारागीर खाती' },
  daysOutstanding: { en: 'days outstanding', hi: 'दिन से बकाया', mr: 'दिवसांपासून शिल्लक' },

  // New Issue
  issueTitle: { en: 'Issue Gold to Karigar', hi: 'कारीगर को सोना दें', mr: 'कारागिराला सोने द्या' },
  voicePromptPlaceholder: {
    en: 'Try: "Ramesh ko 50 gram 22 carat sona diya, Diwali tak, chain"',
    hi: 'लिखें या बोलें: "रमेश जी को ५० ग्राम २२ कैरेट सोना दिया, चेन के लिए, दिवाली तक"',
    mr: 'लिहा किंवा बोला: "रमेश ला ५० ग्रॅम ९१६ साखळी दिवाळी पर्यंत"',
  },
  speakBtn: { en: 'Speak', hi: 'बोलें', mr: 'बोला' },
  parseBtn: { en: 'Fill Form', hi: 'फ़ॉर्म भरें', mr: 'फॉर्म भरा' },
  ghatTypicalHint: {
    en: 'Typical for this design — please confirm with your karigar',
    hi: 'इस डिज़ाइन का सामान्य घाट — कृपया कारीगर से पक्का करें',
    mr: 'या डिझाइनसाठी सामान्य घाट — कृपया कारागिराशी पक्के करा',
  },
  attachScalePhoto: { en: 'Upload Scale Photo', hi: 'काँटे की फ़ोटो लगाएँ', mr: 'काट्याचा फोटो जोडा' },
  simScalePhoto: { en: 'Capture Simulated Scale Photo', hi: 'नकली काँटा फ़ोटो लें', mr: 'नमुना काटा फोटो घ्या' },
  submitIssue: {
    en: 'Send for Karigar Confirmation',
    hi: 'कारीगर की पुष्टि के लिए भेजें',
    mr: 'कारागिराच्या संमतीसाठी पाठवा',
  },

  // Karigar Confirmation
  karigarConfirmTitle: {
    en: 'Karigar Confirmation (WhatsApp + OTP)',
    hi: 'कारीगर की पुष्टि (व्हाट्सऐप + OTP)',
    mr: 'कारागीर संमती (व्हॉट्सअ‍ॅप + OTP)',
  },
  yesCorrectBtn: {
    en: 'Haan, sahi hai (Yes, correct)',
    hi: 'हाँ, सही है ✓',
    mr: 'हो, बरोबर आहे ✓',
  },
  wrongCheckBtn: {
    en: 'Galat hai, ek baar dekhein (Check again)',
    hi: 'गलत है, एक बार देखें',
    mr: 'चूक आहे, एकदा तपासा',
  },
  nothingFinalNote: {
    en: 'Nothing is final until both sides confirm.',
    hi: 'जब तक दोनों पक्ष पुष्टि न करें, कोई एंट्री पक्की नहीं होती।',
    mr: 'दोन्ही बाजूंनी संमती दिल्याशिवाय कोणतीही नोंद अंतिम होत नाही.',
  },

  // Return & Ghat
  returnTitle: { en: 'Return Weighing & Ghat Check', hi: 'वापसी तौल और घाट जाँच', mr: 'परत वजन व घाट तपासणी' },
  acceptBtn: { en: 'Accept', hi: 'मंज़ूर करें', mr: 'मान्य करा' },
  contestBtn: { en: 'Contest', hi: 'आपत्ति दर्ज करें', mr: 'आक्षेप घ्या' },
  reweighBtn: { en: 'Ask for Re-weigh', hi: 'दोबारा तौल माँगें', mr: 'पुन्हा वजन मागा' },

  // Settlements
  settlementTitle: { en: 'Closing Statements & Settlements', hi: 'हिसाब और मजूरी सेटलमेंट', mr: 'हिशोब आणि मजुरी सेटलमेंट' },
  bothMustApprove: {
    en: 'Agent only drafts. Both jeweller and karigar must approve to close.',
    hi: 'एजेंट केवल ड्राफ्ट बनाता है। बंद करने के लिए जौहरी और कारीगर दोनों की मंज़ूरी ज़रूरी है।',
    mr: 'एजंट फक्त मसुदा तयार करतो. बंद करण्यासाठी सराफ आणि कारागीर दोघांची संमती आवश्यक आहे.',
  },
  approveAsJeweller: { en: 'Approve (Jeweller)', hi: 'मंज़ूर करें (जौहरी)', mr: 'मान्य करा (सराफ)' },
  approveAsKarigar: { en: 'Approve (Karigar)', hi: 'मंज़ूर करें (कारीगर)', mr: 'मान्य करा (कारागीर)' },

  // Disputes
  disputeTitle: { en: 'Neutral Dispute Timeline & Replay', hi: 'तटस्थ विवाद टाइमलाइन व रीप्ले', mr: 'तटस्थ तंटा टाइमलाइन व रीप्ले' },
  playReplay: { en: 'Play Divergence Replay', hi: 'अंतर रीप्ले चलाएँ', mr: 'फरक रीप्ले पहा' },
  printStatement: { en: 'Print Statement (with QR)', hi: 'स्टेटमेंट प्रिंट करें (QR सहित)', mr: 'स्टेटमेंट प्रिंट करा (QR सह)' },

  // Trust Profile
  trustTitle: { en: 'Karigar Portable Trust Profile', hi: 'कारीगर का भरोसा प्रोफ़ाइल', mr: 'कारागिराचे विश्वास प्रोफाइल' },
  trustConsentTitle: {
    en: 'Karigar Consent Control (DPDP-aligned)',
    hi: 'कारीगर की सहमति नियंत्रण (DPDP अनुरूप)',
    mr: 'कारागीर संमती नियंत्रण (DPDP अनुरूप)',
  },
  noOpaqueScoreNote: {
    en: 'No opaque score — every number links directly to counter-signed entries.',
    hi: 'कोई छुपा हुआ स्कोर नहीं — हर आँकड़ा पक्की एंट्री से जुड़ा है।',
    mr: 'कोणताही गुप्त स्कोअर नाही — प्रत्येक आकडा संमती दिलेल्या नोंदीशी जोडलेला आहे.',
  },

  // Empty & Error states
  emptyEntries: {
    en: 'No entries match this filter yet.',
    hi: 'इस फ़िल्टर में अभी कोई एंट्री नहीं है।',
    mr: 'या फिल्टरमध्ये अद्याप कोणतीही नोंद नाही.',
  },
  loadingState: {
    en: 'Recomputing SHA-256 ledger chain…',
    hi: 'SHA-256 लेजर चेन जाँची जा रही है…',
    mr: 'SHA-256 लेजर साखळी तपासली जात आहे…',
  },
  navSplit: { en: 'Split Screen', hi: 'दो-फ़ोन डेमो', mr: 'दोन-स्क्रीन डेमो' },
  navPresent: { en: 'Presenter Mode', hi: 'प्रेज़ेंटर मोड', mr: 'प्रेझेंटर मोड' },
  resetDemo: { en: 'Reset Demo Data', hi: 'डेमो रीसेट करें', mr: 'डेमो रीसेट करा' },
} as const;

export type UiStringKey = keyof typeof UI_STRINGS;

export function t(key: UiStringKey, lang: Language): string {
  return UI_STRINGS[key][lang] || UI_STRINGS[key].en;
}
