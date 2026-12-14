import { DesignCategory, Karigar, ParsedIssueResult } from './types';
import { gramsToMg } from './math';

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

/**
 * Convert Devanagari numerals (०-९) into ASCII digits (0-9).
 */
export function normalizeDevanagariNumerals(input: string): string {
  return input.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
}

export interface NlpAdapter {
  readonly mode: 'deterministic-offline';
  parseIssueInput: (text: string, karigars?: Karigar[]) => ParsedIssueResult;
}

const CATEGORY_PATTERNS: Array<{ category: DesignCategory; regex: RegExp }> = [
  {
    category: 'necklace_set',
    regex: /\b(necklace\s*set|necklace|haar|har|ranihaar|mangalsutra|sets?)\b|(हार|नेकलेस|राणीहार|मंगळसूत्र|मंगलसूत्र)/i,
  },
  {
    category: 'filigree',
    regex: /\b(filigree|jaali|jali|tarakasi|tarkashi)\b|(फिलीग्री|जाळी|जाली|तारकशी)/i,
  },
  {
    category: 'casting',
    regex: /\b(casting|cast|mould|mold|kasting)\b|(कास्टिंग|मोल्ड|साचा)/i,
  },
  {
    category: 'bangle',
    regex: /\b(bangles?|kangan|bangdi|patli|kada|kade|patlya|chudi)\b|(कंगन|बांगडी|बांगड्या|पाटली|पाटल्या|कड़ा|कडे)/i,
  },
  {
    category: 'chain',
    regex: /\b(chains?|sakhli|sakhali|chen)\b|(चेन|साखळी|चैन)/i,
  },
  {
    category: 'ring',
    regex: /\b(rings?|anguthi|angathi|mudrika)\b|(अंगूठी|अंगठी|रिंग)/i,
  },
];

const OCCASION_PATTERNS: Array<{ label: string; dueDate: string; regex: RegExp }> = [
  {
    label: 'Diwali',
    dueDate: '2026-11-01',
    regex: /\b(diwali|deepavali|dipavali)\b|(दिवाली|दिवाळी|दीपावली)/i,
  },
  {
    label: 'Dhanteras',
    dueDate: '2026-10-30',
    regex: /\b(dhanteras|dhantrayodashi)\b|(धनतेरस|धनत्रयोदशी)/i,
  },
  {
    label: 'Akshaya Tritiya',
    dueDate: '2027-05-09',
    regex: /\b(akshaya\s*tritiya|akha\s*teej|akshay\s*tritiya)\b|(अक्षय\s*तृतीया|अक्षया\s*तृतीया)/i,
  },
  {
    label: 'Wedding',
    dueDate: '2026-11-18',
    regex: /\b(wedding|shadi|shaadi|lagna|lagn|bridal|vivah)\b|(शादी|लग्न|विवाह|वधू)/i,
  },
  {
    label: 'Gudi Padwa',
    dueDate: '2027-04-08',
    regex: /\b(gudi\s*padwa|padwa)\b|(गुढी\s*पाडवा|पाडवा)/i,
  },
];

const KNOWN_KARIGAR_ALIASES: Array<{ id: string; canonical: string; regex: RegExp }> = [
  {
    id: 'kar-ramesh',
    canonical: 'Ramesh Sutar',
    regex: /\b(ramesh|rameshji|ramesh\s*sutar)\b|(रमेश|रमेशजी|रमेश\s*सुतार)/i,
  },
  {
    id: 'kar-iqbal',
    canonical: 'Sheikh Iqbal',
    regex: /\b(iqbal|ekbal|sheikh\s*iqbal|sheikh)\b|(इकबाल|इक्बाल|शेख\s*इकबाल|शेख)/i,
  },
  {
    id: 'kar-prakash',
    canonical: 'Prakash Sonar',
    regex: /\b(prakash|prakashji|prakash\s*sonar)\b|(प्रकाश|प्रकाशजी|प्रकाश\s*सोनार)/i,
  },
  {
    id: 'kar-sunil',
    canonical: 'Sunil Jadhav',
    regex: /\b(sunil|sunilji|sunil\s*jadhav)\b|(सुनील|सुनीलजी|सुनील\s*जाधव)/i,
  },
];

/**
 * Deterministic multilingual job-work parser (English, Hindi, Marathi, Hinglish).
 * Example: "Ramesh ko 50 gram 22 carat sona diya, Diwali tak, chain"
 * Example: "प्रकाश ला ३५.५ ग्रॅम ९१६ साखळी दिवाळी पर्यंत"
 */
export function parseIssueInput(
  rawInput: string,
  karigars: Karigar[] = []
): ParsedIssueResult {
  const normalized = normalizeDevanagariNumerals(rawInput).trim();
  const confidenceFields: string[] = [];

  // 1. Karigar name match
  let matchedKarigarId: string | undefined;
  let karigarNameRaw: string | undefined;

  for (const k of karigars) {
    const first = k.name.split(' ')[0];
    const firstDev = k.nameDevanagari.split(' ')[0];
    if (
      new RegExp(`\\b${first}\\b`, 'i').test(normalized) ||
      normalized.includes(firstDev)
    ) {
      matchedKarigarId = k.id;
      karigarNameRaw = k.name;
      confidenceFields.push('karigar');
      break;
    }
  }

  if (!matchedKarigarId) {
    for (const alias of KNOWN_KARIGAR_ALIASES) {
      if (alias.regex.test(normalized)) {
        matchedKarigarId = alias.id;
        karigarNameRaw = alias.canonical;
        confidenceFields.push('karigar');
        break;
      }
    }
  }

  // 2. Weight extraction (grams or tola)
  let weightGrams: number | undefined;
  // Tola support (1 tola = 11.664 g, though in local sarafa often 10 g; handle standard 10g/tola note or explicit gram)
  const gramMatch = normalized.match(
    /(\d+(?:\.\d{1,3})?)\s*(?:grams?|gms?|gm|g\b|ग्राम|ग्रॅम|ग्रैम)/i
  );
  const tolaMatch = normalized.match(/(\d+(?:\.\d{1,2})?)\s*(?:tola|tolas|तोला|तोळे|तोळा)/i);
  if (gramMatch) {
    weightGrams = parseFloat(gramMatch[1]);
    confidenceFields.push('weight');
  } else if (tolaMatch) {
    weightGrams = Number((parseFloat(tolaMatch[1]) * 10).toFixed(3));
    confidenceFields.push('weight');
  }

  // 3. Purity / Touch extraction (22K, 22 carat, 916, 24K, 999, 18K, 750, 14K, 585, or custom "touch 880" / "88.5%")
  let purityPpt: number | undefined;
  const pctMatch = normalized.match(/(\d{2}(?:\.\d)?)\s*%/);
  const pptMatch = normalized.match(
    /(?:touch|tunch|टच|टंच|purity|शुद्धता)?\s*\b(999|995|916|917|875|833|750|585)\b/i
  );
  const customTouchMatch = normalized.match(
    /(?:touch|tunch|टच|टंच)\s*[:=-]?\s*(\d{3})/i
  );
  const karatMatch = normalized.match(
    /\b(24|22|20|18|14)\s*(?:k|kt|karat|carat|कॅरेट|कैरेट|के)\b/i
  );

  if (customTouchMatch) {
    purityPpt = parseInt(customTouchMatch[1], 10);
    confidenceFields.push('purity');
  } else if (pptMatch) {
    purityPpt = parseInt(pptMatch[1], 10);
    confidenceFields.push('purity');
  } else if (karatMatch) {
    const kVal = parseInt(karatMatch[1], 10);
    const map: Record<number, number> = {
      24: 999,
      22: 916,
      20: 833,
      18: 750,
      14: 585,
    };
    purityPpt = map[kVal] ?? 916;
    confidenceFields.push('purity');
  } else if (pctMatch) {
    const pct = parseFloat(pctMatch[1]);
    if (pct >= 50 && pct <= 100) {
      purityPpt = Math.round(pct * 10);
      confidenceFields.push('purity');
    }
  } else if (/\b(fine|pure|shuddha|शुद्ध|फाइन)\b/i.test(normalized)) {
    purityPpt = 999;
    confidenceFields.push('purity');
  }

  // 4. Category extraction
  let category: DesignCategory | undefined;
  for (const pat of CATEGORY_PATTERNS) {
    if (pat.regex.test(normalized)) {
      category = pat.category;
      confidenceFields.push('category');
      break;
    }
  }

  // 5. Occasion & Due Date extraction
  let occasion: string | undefined;
  let dueDate: string | undefined;
  for (const occ of OCCASION_PATTERNS) {
    if (occ.regex.test(normalized)) {
      occasion = occ.label;
      dueDate = occ.dueDate;
      confidenceFields.push('occasion');
      break;
    }
  }

  const isoDateMatch = normalized.match(/\b(202[6-8]-\d{2}-\d{2})\b/);
  if (isoDateMatch) {
    dueDate = isoDateMatch[1];
    if (!confidenceFields.includes('occasion')) confidenceFields.push('dueDate');
  }

  return {
    karigarNameRaw,
    matchedKarigarId,
    weightGrams,
    weightMg: weightGrams !== undefined ? gramsToMg(weightGrams) : undefined,
    purityPpt,
    category,
    occasion,
    dueDate,
    confidenceFields,
    rawText: rawInput,
  };
}

export const deterministicNlpAdapter: NlpAdapter = {
  mode: 'deterministic-offline',
  parseIssueInput,
};
