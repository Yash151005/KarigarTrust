import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Moon,
  Play,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { LandingMiniTamperDemo } from '../components/LandingMiniTamperDemo';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { RoiCalculatorWidget } from '../components/RoiCalculatorWidget';
import {
  runSyntheticParserEvaluation,
  SYNTHETIC_EVAL_DATASET,
} from '../engine/evalDataset';
import { Language } from '../engine/types';
import { useLedgerStore } from '../store/useLedgerStore';

const HERO_COPY: Record<
  Language,
  {
    headline: string;
    subhead: string;
    ctaDemo: string;
    ctaHow: string;
    projectTitle: string;
    explanation: string;
  }
> = {
  en: {
    headline: 'Gold moves on trust. Now trust has a record.',
    subhead:
      'One counter-signed fine-gold ledger shared between jeweller and karigar — so nobody has to argue over a one-sided paper notebook.',
    ctaDemo: 'Try the live demo',
    ctaHow: 'See how it works',
    projectTitle:
      'KarigarTrust: An Agentic, Two-Sided Gold Ledger for Karigar Job-Work',
    explanation:
      'Across Indian sarafa clusters, jewellers hand raw gold to karigars for days or weeks of job-work with records kept on one side only. KarigarTrust replaces fragile paper slips with a shared, SHA-256 hash-chained ledger where every issue, return, wastage (ghat), and majoori settlement is computed in exact integer milligrams and counter-signed by both parties. Seven specialised agents handle multilingual voice intake, wastage checks, deadline risk, and dispute replay — yet no agent can ever finalise a settlement without human approval. Karigars confirm via simple Hindi/Marathi WhatsApp-style OTP cards with zero password or app install, and own a portable, consent-controlled Trust Profile they can carry to any shop or lender.',
  },
  hi: {
    headline: 'सोना भरोसे पर चलता है। अब भरोसे का पक्का हिसाब है।',
    subhead:
      'जौहरी और कारीगर दोनों का एक साझा, दो-तरफ़ा फाइन-गोल्ड लेजर — ताकि एक-तरफ़ा कच्ची पर्ची पर कभी बहस न हो।',
    ctaDemo: 'लाइव डेमो चलाएँ',
    ctaHow: 'यह कैसे काम करता है',
    projectTitle:
      'KarigarTrust: कारीगर जॉब-वर्क के लिए दो-तरफ़ा एजेंटिक गोल्ड लेजर',
    explanation:
      'भारतीय सराफा बाज़ारों में जौहरी कारीगरों को कच्चा सोना देते हैं, लेकिन हिसाब केवल एक पक्ष की कॉपी में रहता है। KarigarTrust कच्ची पर्ची की जगह एक साझा, SHA-256 हैश-चेन लेजर लाता है जहाँ हर इश्यू, वापसी, घाट और मजूरी का हिसाब सटीक मिलीग्राम में होता है और दोनों पक्षों की पुष्टि के बाद ही पक्का होता है। सात एजेंट हिंदी/मराठी वॉइस एंट्री, घाट जाँच, समयसीमा जोखिम और विवाद रीप्ले में मदद करते हैं — पर कोई भी एजेंट दोनों की मंज़ूरी के बिना हिसाब बंद नहीं कर सकता। कारीगर बिना पासवर्ड व्हाट्सऐप OTP कार्ड से पुष्टि करते हैं और अपना भरोसा प्रोफ़ाइल खुद नियंत्रित करते हैं।',
  },
  mr: {
    headline: 'सोने विश्वासावर चालते. आता विश्वासाला पक्की नोंद आहे.',
    subhead:
      'सराफ आणि कारागीर दोघांचे एकच सामायिक, दुहेरी शुद्ध-सोने लेजर — जेणेकरून एकतर्फी कच्च्या चिठ्ठीवरून वाद होणार नाहीत.',
    ctaDemo: 'लाइव्ह डेमो पहा',
    ctaHow: 'हे कसे काम करते',
    projectTitle:
      'KarigarTrust: कारागीर जॉब-वर्कसाठी दुहेरी एजेंटिक गोल्ड लेजर',
    explanation:
      'भारतीय सराफ बाजारात सराफ कारागिरांना कच्चे सोने देतात, पण नोंद फक्त एका बाजूच्या वहीत असते. KarigarTrust कच्च्या चिठ्ठीऐवजी एक सामायिक SHA-256 हॅश-चेन लेजर देते, जिथे प्रत्येक इश्यू, परत वजन, घाट आणि मजुरीचा हिशोब अचूक मिलिग्रॅममध्ये होतो आणि दोन्ही बाजूंच्या संमतीनंतरच अंतिम होतो. सात एजंट मराठी/हिंदी व्हॉइस नोंद, घाट तपासणी, मुदत धोका आणि तंटा रीप्ले हाताळतात — पण कोणताही एजंट दोघांच्या संमतीशिवाय हिशोब बंद करू शकत नाही. कारागीर व्हॉट्सअ‍ॅप OTP कार्डने सहज संमती देतात आणि स्वतःचे विश्वास प्रोफाइल स्वतः नियंत्रित करतात.',
  },
};

const SEVEN_AGENTS_TABLE = [
  {
    name: '1. Intake Agent',
    role: 'Parses Hindi, Marathi, Hinglish & English speech/text (with Devanagari numerals) into structured issue drafts.',
    gate: 'Karigar confirms via WhatsApp OTP card ("Haan, sahi hai").',
  },
  {
    name: '2. Fine-Gold Reconciler',
    role: 'Computes fine_mg = round(weight_mg × purity_ppt / 1000) and live karigar balances strictly from counter-signed entries.',
    gate: 'Deterministic pure integer math — no human gate needed.',
  },
  {
    name: '3. Wastage (Ghat) Agent',
    role: 'Compares actual loss against agreed category ghat and explains excess in plain language + ₹ at today’s rate.',
    gate: 'Both parties must Accept, Contest, or Request Re-weigh on the disputed excess.',
  },
  {
    name: '4. Deadline Risk Agent',
    role: 'Scores Low/Medium/High festival deadline risk from days left, progress %, and delay history; drafts polite nudges & backup karigar.',
    gate: 'Jeweller explicitly approves sending nudge or assigning backup karigar.',
  },
  {
    name: '5. Settlement Drafter',
    role: 'Drafts closing statement (gold owed either way, majoori due, approved ghat deductions, payment delay days).',
    gate: 'BOTH Jeweller and Karigar must press Approve. Agent can never finalise.',
  },
  {
    name: '6. Dispute Replay Agent',
    role: 'Builds a neutral chronological summary from counter-signed entries, replays exact mg divergence, and drafts a non-binding split.',
    gate: 'Both sides see the exact same version and must mutually accept any adjustment.',
  },
  {
    name: '7. Trust Profile Agent',
    role: 'Aggregates transparent components (on-time rate, avg ghat vs agreed, clean settlements, payment delay received) — zero opaque scores.',
    gate: 'Karigar owns the DPDP consent toggle controlling who can view or scan QR.',
  },
];

export function LandingPage() {
  const {
    language,
    setLanguage,
    theme,
    toggleTheme,
    fieldNotes,
  } = useLedgerStore();

  const evalSummary = runSyntheticParserEvaluation();
  const copy = HERO_COPY[language];

  // Live MSME validation stats computed strictly from REAL logged fieldNotes (never SAMPLE)
  const realFieldNotes = fieldNotes.filter((n) => !n.isSample);
  const realJewellerNotes = realFieldNotes.filter((n) => n.role === 'jeweller').length;
  const realKarigarNotes = realFieldNotes.filter((n) => n.role === 'karigar').length;
  const liveAvgDisputes =
    realFieldNotes.length > 0
      ? Number(
          (
            realFieldNotes.reduce((s, n) => s + n.disputesPerYear, 0) /
            realFieldNotes.length
          ).toFixed(1)
        )
      : null;
  const liveMedianDelay = (() => {
    if (realFieldNotes.length === 0) return null;
    const sorted = realFieldNotes.map((n) => n.avgPaymentDelayDays).sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0
      ? sorted[mid]
      : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(1));
  })();
  const liveProductChanges = realFieldNotes.filter(
    (n) => n.productChangeCaused.trim().length > 0
  );

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#181715] dark:bg-[#11100F] dark:text-[#F5F2EB]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#E5DFD3] bg-[#FAF8F4]/95 backdrop-blur-md dark:border-[#262420] dark:bg-[#11100F]/95">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <Link
            to="/"
            className="font-serif text-xl font-bold tracking-tight text-[#181715] dark:text-[#F5F2EB] whitespace-nowrap shrink-0"
          >
            KarigarTrust
          </Link>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E] dark:text-[#A8A29E]"
          >
            <a
              href="#how-it-works"
              className="hover:text-[#181715] dark:hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0"
            >
              How it works
            </a>
            <a
              href="#agents"
              className="hover:text-[#181715] dark:hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0"
            >
              Agents
            </a>
            <a
              href="#security"
              className="hover:text-[#181715] dark:hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0"
            >
              Security
            </a>
            <a
              href="#roadmap"
              className="hover:text-[#181715] dark:hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0"
            >
              Roadmap
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <Link
              to="/app?story=1"
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#181715] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2E2C28] dark:bg-[#C9A227] dark:text-[#181715] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.ctaDemo}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 divide-y divide-[#E5DFD3] dark:divide-[#262420]">
        {/* ============================================================
            SECTION 1: HERO
        ============================================================ */}
        <section className="py-12 sm:py-16 lg:py-20">
          {/* Quiet utility row: metadata + language + theme (outside header to preserve 3-zone header contract) */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
              <span className="font-semibold text-[#8A6608] dark:text-[#E7C65E]">
                Jeweltech
              </span>
              <span aria-hidden="true">·</span>
              <span>Problem 2.2</span>
              <span aria-hidden="true">·</span>
              <span>Track: Agentic AI</span>
            </div>

            <div className="flex items-center gap-2">
              <div
                className="flex items-center rounded-lg border border-[#E5DFD3] bg-[#F2EFE8] p-0.5 dark:border-[#2A2825] dark:bg-[#1B1A18]"
                role="group"
                aria-label="Language"
              >
                {(
                  [
                    { code: 'en', label: 'English' },
                    { code: 'hi', label: 'हिंदी' },
                    { code: 'mr', label: 'मराठी' },
                  ] as Array<{ code: Language; label: string }>
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLanguage(item.code)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      language === item.code
                        ? 'bg-white text-[#181715] shadow-xs dark:bg-[#2E2C28] dark:text-[#F5F2EB]'
                        : 'text-[#57534E] dark:text-[#A8A29E]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle light or dark theme"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5DFD3] bg-white dark:border-[#2A2825] dark:bg-[#1B1A18] cursor-pointer"
              >
                {theme === 'light' ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <h1
                className="font-serif font-semibold tracking-tight leading-[1.1]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.65rem)' }}
              >
                {copy.headline}
              </h1>
              <p className="text-base sm:text-lg text-[#44403C] dark:text-[#D6D3D1] max-w-2xl leading-relaxed">
                {copy.subhead}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/app?story=1"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#181715] px-6 text-sm font-semibold text-[#FAF8F4] hover:bg-[#2E2C28] dark:bg-[#C9A227] dark:text-[#181715] transition-colors"
                >
                  <Play className="h-4 w-4" />
                  <span>{copy.ctaDemo}</span>
                </Link>
                <Link
                  to="/app/split"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#C9A227] bg-[#FCF9F0] px-5 text-sm font-semibold text-[#8A6608] hover:bg-[#F7EFC8] dark:bg-[#1E1B12] dark:text-[#E7C65E] transition-colors"
                >
                  <span>Two-Device Split Demo</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <PWAInstallButton />
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                <a href="#how-it-works" className="hover:text-[#181715] dark:hover:text-white underline underline-offset-4">
                  {copy.ctaHow}
                </a>
                <Link to="/present" className="hover:text-[#181715] dark:hover:text-white underline underline-offset-4">
                  Fullscreen Presenter Mode
                </Link>
                <Link to="/about" className="hover:text-[#181715] dark:hover:text-white underline underline-offset-4">
                  Real vs. Seeded vs. Assumed
                </Link>
              </div>
            </div>

            {/* Bespoke SVG / CSS Ledger-Scale Proof Card (No stock photos) */}
            <div className="lg:col-span-5 flex flex-col justify-center">
              <div className="rounded-2xl border border-[#D6D0C4] bg-white p-6 space-y-5 dark:border-[#2A2825] dark:bg-[#1A1917]">
                <div className="flex items-center justify-between text-xs font-mono text-[#57534E] dark:text-[#A8A29E]">
                  <span>SHARED ENTRY · ENT-001</span>
                  <span className="text-[#15613B] dark:text-[#4ADE80] font-semibold">
                    Counter-signed ✓
                  </span>
                </div>

                {/* Bespoke SVG Precision Scale Balance */}
                <svg
                  viewBox="0 0 360 118"
                  className="w-full h-auto"
                  role="img"
                  aria-label="Balanced gold scale representing equal record between jeweller and karigar"
                >
                  <rect
                    x="1"
                    y="1"
                    width="358"
                    height="116"
                    rx="12"
                    fill="currentColor"
                    className="text-[#F6F3EC] dark:text-[#141311]"
                    stroke="#C9A227"
                    strokeOpacity="0.4"
                  />
                  <line x1="180" y1="22" x2="180" y2="96" stroke="#C9A227" strokeWidth="2.2" />
                  <line x1="76" y1="36" x2="284" y2="36" stroke="#C9A227" strokeWidth="2.2" />
                  <circle cx="180" cy="36" r="5" fill="#C9A227" />
                  <line x1="76" y1="36" x2="60" y2="74" stroke="#A8A29E" strokeWidth="1.4" />
                  <line x1="76" y1="36" x2="92" y2="74" stroke="#A8A29E" strokeWidth="1.4" />
                  <path d="M52 74 Q76 86 100 74 Z" fill="#C9A227" fillOpacity="0.85" />
                  <line x1="284" y1="36" x2="268" y2="74" stroke="#A8A29E" strokeWidth="1.4" />
                  <line x1="284" y1="36" x2="300" y2="74" stroke="#A8A29E" strokeWidth="1.4" />
                  <path d="M260 74 Q284 86 308 74 Z" fill="#15613B" fillOpacity="0.85" />
                  <rect x="144" y="94" width="72" height="6" rx="3" fill="#C9A227" />
                  <text
                    x="76"
                    y="102"
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="monospace"
                    fill="currentColor"
                    className="text-[#57534E] dark:text-[#A8A29E]"
                  >
                    JEWELLER
                  </text>
                  <text
                    x="284"
                    y="102"
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="monospace"
                    fill="currentColor"
                    className="text-[#57534E] dark:text-[#A8A29E]"
                  >
                    KARIGAR
                  </text>
                </svg>

                <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums pt-1">
                  <div>
                    <span className="block text-[#57534E] dark:text-[#A8A29E]">Gross</span>
                    <strong className="text-sm">50.000 g</strong>
                  </div>
                  <div>
                    <span className="block text-[#57534E] dark:text-[#A8A29E]">Touch</span>
                    <strong className="text-sm">916 (22K)</strong>
                  </div>
                  <div>
                    <span className="block text-[#8A6608] dark:text-[#E7C65E]">Fine</span>
                    <strong className="text-sm text-[#8A6608] dark:text-[#E7C65E]">
                      45.800 g
                    </strong>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EFECE4] dark:border-[#262420] flex items-center justify-between text-xs">
                  <span className="text-[#57534E] dark:text-[#A8A29E]">
                    Ramesh ji: &ldquo;Haan, sahi hai&rdquo;
                  </span>
                  <span className="font-mono text-[#15613B] dark:text-[#4ADE80]">
                    SHA-256 sealed ✓
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 2: PROJECT TITLE, BRIEF EXPLANATION & 5-STEP FLOW
        ============================================================ */}
        <section id="how-it-works" className="py-14 space-y-8">
          <div className="max-w-3xl space-y-3">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
              {copy.projectTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#44403C] dark:text-[#D6D3D1] leading-relaxed">
              {copy.explanation}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {[
              {
                num: '01',
                title: 'Issue',
                desc: 'Weigh raw gold, photo the scale, agree ghat % via voice or form.',
              },
              {
                num: '02',
                title: 'Confirm',
                desc: 'Karigar taps "Haan, sahi hai" on a Hindi/Marathi WhatsApp OTP card.',
              },
              {
                num: '03',
                title: 'Track',
                desc: 'Deadline agent flags Diwali/wedding risk with polite nudges.',
              },
              {
                num: '04',
                title: 'Settle',
                desc: 'Weigh finished item + scrap; both approve closing gold & majoori.',
              },
              {
                num: '05',
                title: 'Trust',
                desc: 'Karigar owns a portable, consent-controlled history & QR card.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-xl border border-[#E5DFD3] bg-white p-4 dark:border-[#262420] dark:bg-[#1A1917]"
              >
                <p className="font-mono text-xs font-semibold text-[#8A6608] dark:text-[#E7C65E]">
                  {step.num}
                </p>
                <h3 className="font-serif text-lg font-semibold mt-1">{step.title}</h3>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1.5 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ============================================================
            SECTION 3: THE PROBLEM IN BOTH VOICES (NO BLAME)
        ============================================================ */}
        <section className="py-14 space-y-6">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-semibold text-[#8A6608] dark:text-[#E7C65E]">
              Problem Statement 2.2 (Verbatim)
            </p>
            <blockquote className="font-serif text-xl sm:text-2xl font-medium">
              &ldquo;Gold given to karigars for job-work is tracked on trust, and disputes follow.&rdquo;
            </blockquote>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
              Relationships of 20+ years break over lakhs of rupees of gold not because either side is dishonest, but because a paper slip held by one side cannot be verified by the other.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#E5DFD3] bg-white p-6 space-y-3 dark:border-[#262420] dark:bg-[#1A1917]">
              <h3 className="font-serif text-xl font-semibold">
                In the Jeweller&apos;s Words (Shop Owner / Munim)
              </h3>
              <ul className="space-y-2.5 text-sm text-[#44403C] dark:text-[#D6D3D1] list-disc pl-5 leading-relaxed">
                <li>
                  &ldquo;I issued 50.000 g of 22K gold three weeks ago — at closing time, the karigar&apos;s slip says 49.600 g and nobody remembers what the scale showed.&rdquo;
                </li>
                <li>
                  &ldquo;Old melted gold has uncertain touch; everyone calculates fine gold differently when filings and solder come back.&rdquo;
                </li>
                <li>
                  &ldquo;During Diwali and wedding season, we chase orders by phone and only learn a bridal set is late two days before delivery.&rdquo;
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#E5DFD3] bg-white p-6 space-y-3 dark:border-[#262420] dark:bg-[#1A1917]">
              <h3 className="font-serif text-xl font-semibold">
                In the Karigar&apos;s Words (Artisan)
              </h3>
              <ul className="space-y-2.5 text-sm text-[#44403C] dark:text-[#D6D3D1] list-disc pl-5 leading-relaxed">
                <li>
                  &ldquo;The khata stays in the shop. When ghat on delicate filigree runs higher than verbal talk, I have no neutral proof of what was agreed.&rdquo;
                </li>
                <li>
                  &ldquo;I work for two or three shops in my own pocket notebook, and my majoori (labour) often gets paid weeks late.&rdquo;
                </li>
                <li>
                  &ldquo;Even after 20 years of clean, on-time deliveries, I cannot prove my track record to a new jeweller or co-op bank.&rdquo;
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 4: SEVEN AGENTS & HUMAN GATES
        ============================================================ */}
        <section id="agents" className="py-14 space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
              Seven Specialised Agents — Every One Ends at a Human Gate
            </h2>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
              AI assists at the edges; deterministic integer code handles every milligram; humans hold final authority.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5DFD3] bg-white overflow-hidden dark:border-[#262420] dark:bg-[#1A1917]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5DFD3] bg-[#F6F3EC] text-xs font-semibold text-[#57534E] dark:border-[#262420] dark:bg-[#151412] dark:text-[#A8A29E]">
                    <th className="px-5 py-3.5">Agent Module</th>
                    <th className="px-4 py-3.5">Responsibility</th>
                    <th className="px-5 py-3.5">Mandatory Human Gate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262420]">
                  {SEVEN_AGENTS_TABLE.map((row) => (
                    <tr key={row.name}>
                      <td className="px-5 py-3.5 font-semibold whitespace-nowrap">
                        {row.name}
                      </td>
                      <td className="px-4 py-3.5 text-xs sm:text-sm text-[#44403C] dark:text-[#D6D3D1]">
                        {row.role}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-[#15613B] dark:text-[#4ADE80]">
                        {row.gate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3 Non-negotiable Design Rules */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                title: 'Rule 1: Dual-Party Settlements',
                body: 'No agent and no single party can close an account. Every settlement requires both Jeweller and Karigar approval.',
              },
              {
                title: 'Rule 2: Full Karigar Access',
                body: 'The karigar sees the exact same counter-signed numbers, in Hindi or Marathi, and owns his Trust Profile sharing toggle.',
              },
              {
                title: 'Rule 3: Contestable Reasoning',
                body: 'Every automated parse, wastage flag, deadline score, and draft logs its plain-language reasoning and a live Contest button.',
              },
            ].map((rule) => (
              <div
                key={rule.title}
                className="rounded-xl border border-[#E5DFD3] bg-[#F6F3EC] p-4 dark:border-[#262420] dark:bg-[#161513]"
              >
                <p className="text-sm font-semibold">{rule.title}</p>
                <p className="mt-1 text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                  {rule.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ============================================================
            SECTION 5: WHY IT CAN'T BE FAKED (+ LIVE MINI TAMPER DEMO)
        ============================================================ */}
        <section id="security" className="py-14 space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
              Why It Can&apos;t Be Faked
            </h2>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
              LLMs never touch balances, ghat math, or settlements. All gold accounting runs on deterministic integer code sealed with Web Crypto SHA-256.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917]">
              <h3 className="font-serif text-base font-semibold">
                Integer-Milligram Math
              </h3>
              <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                Every weight is stored as integer milligrams (<code className="font-mono">50000</code>, never float). Fine gold is <code className="font-mono">round(weight_mg × purity_ppt / 1000)</code> — verified by 50 randomized conservation tests on every load.
              </p>
            </div>
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917]">
              <h3 className="font-serif text-base font-semibold">
                Hash-Chained Counter-Signed Ledger
              </h3>
              <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                Each entry hashes its fields + <code className="font-mono">prevHash</code> via SHA-256. Changing even 1 milligram breaks the chain visibly and fails public QR verification.
              </p>
            </div>
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917]">
              <h3 className="font-serif text-base font-semibold">
                &ldquo;LLM at the Edges Only&rdquo;
              </h3>
              <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                Natural language parsing sits behind a pluggable adapter with a 100% offline deterministic fallback. Core reconciliation, ghat, and settlements are pure TypeScript code.
              </p>
            </div>
          </div>

          <LandingMiniTamperDemo />
        </section>

        {/* ============================================================
            SECTION 6: TECH STACK, TOOLS & 100-ENTRY SYNTHETIC DATASET
        ============================================================ */}
        <section className="py-14 space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
              Tech Stack, Tools &amp; Bundled Synthetic Evaluation Set
            </h2>
            <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
              Runs 100% offline in the browser with zero backend dependencies or API keys. <strong>No real customer data was used.</strong>
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-3 dark:border-[#262420] dark:bg-[#1A1917]">
              <h3 className="font-serif text-lg font-semibold">Browser-First Stack</h3>
              <ul className="space-y-2 text-xs sm:text-sm text-[#44403C] dark:text-[#D6D3D1]">
                <li><strong>Frontend:</strong> Vite + React 19 + TypeScript + Tailwind CSS v4</li>
                <li><strong>Routing &amp; State:</strong> React Router + Zustand (persisted to <code className="font-mono">localStorage</code>)</li>
                <li><strong>Cryptography &amp; QR:</strong> Web Crypto API (SHA-256) + offline QR generator</li>
                <li><strong>Voice &amp; Multilingual:</strong> Web Speech API + deterministic English/Hindi/Marathi/Hinglish parser (Devanagari numerals supported)</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-3 dark:border-[#262420] dark:bg-[#1A1917]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-lg font-semibold">
                  100-Entry Synthetic Parser Eval (Live)
                </h3>
                <span className="font-mono text-base font-bold text-[#15613B] dark:text-[#4ADE80]">
                  {evalSummary.exactMatchPct}% exact ({evalSummary.exactMatchCount}/100)
                </span>
              </div>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                Computed live right now by running <code className="font-mono">parseIssueInput()</code> over 100 bundled synthetic Hinglish, Hindi, Marathi, and English job-work entries (25 each; 3 realistic ambiguous edge-cases intentionally included to demonstrate human-gate catching).
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs tabular-nums pt-1">
                {(['Hinglish', 'Hindi', 'Marathi', 'English'] as const).map((langTag) => (
                  <div
                    key={langTag}
                    className="rounded-lg bg-[#F6F3EC] p-2.5 dark:bg-[#141311]"
                  >
                    <span className="block text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                      {langTag}
                    </span>
                    <strong>
                      {evalSummary.byLanguage[langTag].exact}/
                      {evalSummary.byLanguage[langTag].total}
                    </strong>
                  </div>
                ))}
              </div>
              <div className="pt-2 text-[11px] font-mono text-[#57534E] dark:text-[#A8A29E] space-y-1">
                <p>Sample #1: &ldquo;{SYNTHETIC_EVAL_DATASET[0].input}&rdquo;</p>
                <p>Sample #2: &ldquo;{SYNTHETIC_EVAL_DATASET[1].input}&rdquo;</p>
                <p>Sample #3: &ldquo;{SYNTHETIC_EVAL_DATASET[2].input}&rdquo;</p>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 7: SCALE, PRICING & LIVE UNIT ECONOMICS CALCULATOR
        ============================================================ */}
        <section className="py-14 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="max-w-3xl space-y-2">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
                Scale, Unit Economics &amp; Impact Calculator
              </h2>
              <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
                Karigars never pay — adoption spreads naturally via sarafa association pilots and multi-shop karigar referrals. Every default below is an editable assumption to be replaced with field data.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <Link to="/app/roi" className="text-[#8A6608] dark:text-[#E7C65E] hover:underline">
                Full Calculator →
              </Link>
              <Link to="/app/pilot" className="text-[#15613B] dark:text-[#4ADE80] hover:underline">
                Pilot Tracker →
              </Link>
            </div>
          </div>

          <RoiCalculatorWidget />
        </section>

        {/* ============================================================
            SECTION 8: LIVE MSME VALIDATION (DRIVEN BY REAL FIELD NOTES)
        ============================================================ */}
        <section className="py-14 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="max-w-3xl space-y-1.5">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
                MSME Field Validation (Live From Field Notes)
              </h2>
              <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
                Driven directly by real interviews logged in the app&apos;s Field Notes module — zero fabricated numbers, and sample previews are strictly excluded here.
              </p>
            </div>
            <Link
              to="/app/field-notes"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#181715] px-4 text-xs font-semibold text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715]"
            >
              <span>Open Field Notes ({realFieldNotes.length} logged) →</span>
            </Link>
          </div>

          {realFieldNotes.length === 0 ? (
            <div className="rounded-2xl border border-[#D6D0C4] bg-white p-6 space-y-3 dark:border-[#2A2825] dark:bg-[#1A1917]">
              <p className="text-xs font-mono font-semibold text-[#A15C07] dark:text-[#FBBF24]">
                FIELD VALIDATION STATUS: NA, PLANNED FIELD VALIDATION (0 REAL INTERVIEWS LOGGED YET)
              </p>
              <h3 className="font-serif text-lg font-semibold">
                Honest Pre-Field Protocol — Ready to Log Real Visits
              </h3>
              <ul className="space-y-2 text-sm text-[#44403C] dark:text-[#D6D3D1] list-disc pl-5 leading-relaxed">
                <li>
                  <strong>Stage 1 — Structured Sarafa Interviews (Pune / Kolhapur / Sangli / Rajkot):</strong> Log each jeweller and karigar interview directly in <code className="font-mono">/app/field-notes</code> (tracking method, design-wise ghat, disputes/year, majoori delay, willingness to pay, and verbatim quotes).
                </li>
                <li>
                  <strong>Stage 2 — Live &ldquo;You Said → We Built&rdquo; Loop:</strong> Tag each interview with the product change it triggered. As soon as your first real visit is saved, this section updates automatically with live averages and timelines.
                </li>
              </ul>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#D6D0C4] bg-white p-6 space-y-5 dark:border-[#2A2825] dark:bg-[#1A1917]">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono tabular-nums">
                <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
                  <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
                    Real Interviews Logged
                  </span>
                  <strong className="mt-1 block text-2xl">{realFieldNotes.length}</strong>
                  <span className="font-sans text-[11px] text-[#57534E] dark:text-[#A8A29E]">
                    {realJewellerNotes} jewellers · {realKarigarNotes} karigars
                  </span>
                </div>
                <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
                  <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
                    Avg Disputes / Year
                  </span>
                  <strong className="mt-1 block text-2xl text-[#B91C1C] dark:text-[#F87171]">
                    {liveAvgDisputes}
                  </strong>
                </div>
                <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
                  <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
                    Median Payment Delay
                  </span>
                  <strong className="mt-1 block text-2xl text-[#A15C07] dark:text-[#FBBF24]">
                    {liveMedianDelay} days
                  </strong>
                </div>
                <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
                  <span className="block font-sans text-xs text-[#57534E] dark:text-[#A8A29E]">
                    Product Changes Shipped
                  </span>
                  <strong className="mt-1 block text-2xl text-[#15613B] dark:text-[#4ADE80]">
                    {liveProductChanges.length}
                  </strong>
                </div>
              </div>

              {liveProductChanges.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#EFECE4] dark:border-[#262420]">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#8A6608] dark:text-[#E7C65E]">
                    Latest &ldquo;You Said → We Built&rdquo; From Field Visits
                  </p>
                  {liveProductChanges.slice(0, 3).map((n) => (
                    <div key={n.id} className="text-xs text-[#44403C] dark:text-[#D6D3D1]">
                      <strong>{n.cluster} ({n.role}):</strong> {n.productChangeCaused}{' '}
                      <span className="font-mono text-[#15613B] dark:text-[#4ADE80]">
                        [{n.changeStatus}]
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ============================================================
            SECTION 9: DIFFERENTIATION TABLE
        ============================================================ */}
        <section className="py-14 space-y-6">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
            Typical Jewellery ERP vs. KarigarTrust
          </h2>

          <div className="rounded-2xl border border-[#E5DFD3] bg-white overflow-hidden dark:border-[#262420] dark:bg-[#1A1917]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5DFD3] bg-[#F6F3EC] text-xs font-semibold text-[#57534E] dark:border-[#262420] dark:bg-[#151412] dark:text-[#A8A29E]">
                    <th className="px-5 py-3.5">Dimension</th>
                    <th className="px-4 py-3.5">Typical Jewellery ERP</th>
                    <th className="px-5 py-3.5 text-[#15613B] dark:text-[#4ADE80]">
                      KarigarTrust
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262420]">
                  {[
                    [
                      'Ledger Ownership',
                      'One-sided back-office entry controlled solely by shop.',
                      'Two-sided SHA-256 counter-signed record held by both sides.',
                    ],
                    [
                      'Festival Deadlines',
                      'Manual phone chasing after an order is already late.',
                      'Deadline Risk Agent with polite Hindi/Marathi nudges & backup karigar.',
                    ],
                    [
                      'Karigar Identity',
                      'None — artisan cannot prove 20 years of clean deliveries.',
                      'Karigar-owned portable Trust Profile with DPDP consent & QR.',
                    ],
                    [
                      'Scrap & Refiner Loop',
                      'Filings & ghat reconciled informally at closing time.',
                      'Integer-mg finished + scrap weighing with mutual Ghat Check gate.',
                    ],
                    [
                      'Karigar Accessibility',
                      'English desktop ERP forms unsuitable for workshop phones.',
                      'Mobile-first (360px) WhatsApp OTP cards + voice notes in EN/HI/MR.',
                    ],
                  ].map(([dim, erp, kt]) => (
                    <tr key={dim}>
                      <td className="px-5 py-3.5 font-semibold whitespace-nowrap">{dim}</td>
                      <td className="px-4 py-3.5 text-xs sm:text-sm text-[#57534E] dark:text-[#A8A29E]">
                        {erp}
                      </td>
                      <td className="px-5 py-3.5 text-xs sm:text-sm font-medium text-[#181715] dark:text-[#F5F2EB]">
                        {kt}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 10: COMPLIANCE
        ============================================================ */}
        <section className="py-14 space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
            Compliance &amp; Regulatory Alignment
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917]">
              <p className="font-semibold flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#15613B] dark:text-[#4ADE80]" />
                DPDP Act Consent
              </p>
              <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                Karigars explicitly grant or revoke external Trust Profile visibility at any time. Public hash verification exposes zero personal or commercial details.
              </p>
            </div>
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917]">
              <p className="font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#8A6608] dark:text-[#E7C65E]" />
                GST Job-Work Records
              </p>
              <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                Designed to sit cleanly alongside GST ITC-04 job-work challans with immutable timestamps, weights, and counter-signed delivery proofs.
              </p>
            </div>
            <div className="rounded-xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917]">
              <p className="font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#8A6608] dark:text-[#E7C65E]" />
                BIS HUID Readiness
              </p>
              <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                Tracks exact purity (916, 750, custom melted touch) across issue and finished return so hallmarked HUID batches reconcile to the milligram.
              </p>
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 11: ROADMAP
        ============================================================ */}
        <section id="roadmap" className="py-14 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold">
                Roadmap &amp; Success Metrics
              </h2>
              <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
                Measured strictly by fewer weight/ghat disputes and lower fine-gold variance per closed order.
              </p>
            </div>
            <Link
              to="/app?story=1"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#C9A227] px-5 text-sm font-semibold text-[#181715] hover:bg-[#B8901D] w-fit"
            >
              <Play className="h-4 w-4" />
              <span>Launch Interactive Demo</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                phase: 'Phase 01 · Prototype (Live Now)',
                items: [
                  'Integer-milligram deterministic ledger + SHA-256 chain',
                  '7 agent modules with explicit human gates',
                  'Offline-first EN/HI/MR web app + 100-entry synthetic eval',
                ],
              },
              {
                phase: 'Phase 02 · Field Validation',
                items: [
                  'Pune sarafa interviews with jewellers, munims & karigars',
                  'Validate real category ghat ranges, pricing & Marathi voice phrasing',
                  'Refine WhatsApp Business API template approval',
                ],
              },
              {
                phase: 'Phase 03 · 2–3 Shop Live Pilot',
                items: [
                  'Run parallel with paper khata for 60 days across 15–40 karigars',
                  'Success metric 1: Reduction in closing-time ghat/weight disputes',
                  'Success metric 2: Lower unexplained fine-gold variance & faster majoori payouts',
                ],
              },
            ].map((stage) => (
              <div
                key={stage.phase}
                className="rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-3 dark:border-[#262420] dark:bg-[#1A1917]"
              >
                <h3 className="font-serif text-base font-semibold text-[#8A6608] dark:text-[#E7C65E]">
                  {stage.phase}
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#44403C] dark:text-[#D6D3D1] list-disc pl-4 leading-relaxed">
                  {stage.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* ============================================================
          SECTION 12: QUIET FOOTER
      ============================================================ */}
      <footer className="border-t border-[#E5DFD3] bg-[#F6F3EC] dark:border-[#262420] dark:bg-[#151412] py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#57534E] dark:text-[#A8A29E]">
          <div className="space-y-1">
            <p className="font-serif text-base font-semibold text-[#181715] dark:text-[#F5F2EB]">
              KarigarTrust
            </p>
            <p>Team: [Team Name Placeholder] · Jeweltech Problem Statement 2.2</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/app" className="hover:text-[#181715] dark:hover:text-[#F5F2EB]">
              Open App
            </Link>
            <Link to="/app/split" className="hover:text-[#181715] dark:hover:text-[#F5F2EB]">
              Split Screen
            </Link>
            <Link to="/present" className="hover:text-[#181715] dark:hover:text-[#F5F2EB]">
              Presenter Mode
            </Link>
            <Link to="/about" className="hover:text-[#181715] dark:hover:text-[#F5F2EB]">
              Real vs Seeded
            </Link>
            <Link to="/app/privacy" className="hover:text-[#181715] dark:hover:text-[#F5F2EB]">
              DPDP Privacy
            </Link>
            <Link to="/verify" className="hover:text-[#181715] dark:hover:text-[#F5F2EB]">
              Verify Hash
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
