import { Link } from 'react-router-dom';
import { HelpCircle, ShieldCheck } from 'lucide-react';
import { formatINR } from '../../engine/math';
import { useLedgerStore } from '../../store/useLedgerStore';

export function JudgeQaPage() {
  const { fieldNotes, roiAssumptions, propertyTestsReport } = useLedgerStore();

  const realNotes = fieldNotes.filter((n) => !n.isSample);
  const avgDisputes =
    realNotes.length > 0
      ? (
          realNotes.reduce((s, n) => s + n.disputesPerYear, 0) / realNotes.length
        ).toFixed(1)
      : null;
  const topPain = (() => {
    if (realNotes.length === 0) return null;
    const map = new Map<string, number>();
    realNotes.forEach((n) => map.set(n.biggestPain, (map.get(n.biggestPain) || 0) + 1));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  })();

  const monthlyShopFee = Math.max(499, roiAssumptions.numKarigars * 99);
  const blendedArpu =
    monthlyShopFee +
    roiAssumptions.upiFeeMonthlyPerShopInr +
    roiAssumptions.refinerMonthlyPerShopInr +
    roiAssumptions.benchmarkMonthlyPerShopInr +
    roiAssumptions.lenderConsentMonthlyPerShopInr;
  const contribution = Math.max(1, blendedArpu - roiAssumptions.costToServeMonthlyInr);
  const breakEvenShops = Math.ceil(roiAssumptions.fixedMonthlyOpsInr / contribution);
  const passedTests = propertyTestsReport.tests.filter((t) => t.passed).length;

  const qaItems = [
    {
      q: '1. How do you scale across traditional sarafa markets where karigars resist apps?',
      a: 'Karigars never install an app or remember a password. The jeweller generates a zero-paid-API WhatsApp deep link (wa.me) that opens a 2-button Hindi/Marathi browser card ("Haan, sahi hai" / "Galat hai") authenticated by Phone OTP. Multi-tenant Supabase RLS lets one karigar use one login across 4–6 jewellers — so every karigar becomes a natural referral channel into neighboring shops, amplified by Sarafa Association pilots.',
      link: { to: '/app/split', label: 'Demo Split Screen →' },
    },
    {
      q: '2. How do you make money? What are your unit economics?',
      a: `Karigars pay ₹0 forever so adoption has zero friction. Shops pay by active karigar count (current calculator assumption: ${roiAssumptions.numKarigars} karigars = ${formatINR(monthlyShopFee)}/mo; Association cluster plan ₹14,999/mo for up to 50 shops). Layering our 5-stage revenue ladder (SaaS + optional UPI majoori payout rail + certified refiner/XRF referrals + anonymised ghat benchmarks + opt-in lender data) gives an assumed blended ARPU of ${formatINR(blendedArpu)}/mo and break-even at ~${breakEvenShops} shops (all assumptions editable in /app/roi).`,
      link: { to: '/app/roi', label: 'Open Live ROI Calculator →' },
    },
    {
      q: '3. Why can’t a jeweller or karigar silently edit or fake the ledger later?',
      a: `Four layers work together: (1) Unconfirmed drafts never enter the live balance until counter-signed; (2) Every entry is linked in a SHA-256 hash chain (prevHash → hash) verified by Web Crypto + ${passedTests}/${propertyTestsReport.tests.length} automated integrity tests; (3) In Supabase Postgres, a BEFORE UPDATE OR DELETE trigger blocks mutations on ledger_entries (strictly append-only; corrections are new counter-signed adjustment entries); (4) Scale-display photos attach neutral visual proof at weighing time.`,
      link: { to: '/app/developer', label: 'Trigger Live Tamper Proof →' },
    },
    {
      q: '4. What does AI do — and what does AI NEVER do?',
      a: 'AI / NLP is strictly limited to convenience drafting: parsing messy Hindi/Marathi/Hinglish voice or chat text ("Ramesh ko 50g 22K diya") into editable form fields. AI NEVER calculates fine gold, ghat wastage, rupee value, balances, or settlements, and NEVER posts an entry autonomously. 100% of accounting runs on deterministic integer-milligram TypeScript math.',
      link: { to: '/app/issue', label: 'Inspect Deterministic Parser →' },
    },
    {
      q: '5. What have you learned from real MSME users so far?',
      a:
        realNotes.length > 0
          ? `We have logged ${realNotes.length} real field interviews in Field Notes: average ${avgDisputes} disputes/year, top reported pain "${topPain}", feeding our live landing page validation and "You said → We built" changelog.`
          : 'Honest answer: 0 real interviews are logged in the app right now (displayed transparently as "NA — planned field validation" — we refuse to fabricate fake numbers). Our Field Notes logger is built directly into the product so our next 15 Laxmi Road / Raviwar Peth / Kolhapur shop visits feed live insights and CSV exports immediately.',
      link: { to: '/app/field-notes', label: 'Open Field Notes →' },
    },
    {
      q: '6. What is your plan right after the hackathon?',
      a: 'Weeks 1–2: Conduct 15 structured jeweller + karigar interviews in Pune (Laxmi Road, Raviwar Peth) and Kolhapur, logging every quote into Field Notes to replace ROI assumptions with real field medians. Weeks 3–6: Run a 3-shop live pilot on Supabase Phone Auth + PWA using the Pilot Tracker to measure before/after unreconciled gold and settlement speed. Weeks 7–12: Present the consent-gated 1-page Pilot Reports to the Pune Saraf Association for a 50-shop cluster rollout.',
      link: { to: '/app/pilot', label: 'Open Pilot Tracker →' },
    },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="pb-4 border-b border-[#E5DFD3] dark:border-[#262420] flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono text-[#8A6608] dark:text-[#E7C65E] flex items-center gap-1.5">
            <HelpCircle className="h-3.5 w-3.5" />
            <span>PRIVATE TEAM CHEAT SHEET · LIVE DATA BOUND</span>
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold mt-1">
            Judge Q&amp;A Cheat Sheet
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Crisp, honest answers pulling live figures from Field Notes ({realNotes.length} real logged) and the ROI Calculator.
          </p>
        </div>

        <Link
          to="/present"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#181715] px-4 text-xs font-semibold text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715]"
        >
          Launch Fullscreen Presenter Mode →
        </Link>
      </div>

      <div className="space-y-4">
        {qaItems.map((item) => (
          <article
            key={item.q}
            className="rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-2.5 dark:border-[#262420] dark:bg-[#1A1917]"
          >
            <h2 className="font-serif text-lg font-semibold">{item.q}</h2>
            <p className="text-sm text-[#44403C] dark:text-[#D6D3D1] leading-relaxed">
              {item.a}
            </p>
            <div className="pt-1">
              <Link
                to={item.link.to}
                className="text-xs font-semibold text-[#8A6608] dark:text-[#E7C65E] hover:underline"
              >
                {item.link.label}
              </Link>
            </div>
          </article>
        ))}
      </div>

      <div className="rounded-xl border border-[#15613B]/35 bg-[#ECFDF5] p-4 dark:bg-[#0D2818] flex items-center gap-3 text-xs text-[#14532D] dark:text-[#86EFAC]">
        <ShieldCheck className="h-5 w-5 shrink-0" />
        <span>
          <strong>Golden Rule During Q&amp;A:</strong> Never claim seeded Pune demo data or ROI defaults are real pilot results. Point judges directly to{' '}
          <Link to="/about" className="underline font-semibold">
            /about (Real vs. Seeded vs. Assumed)
          </Link>
          .
        </span>
      </div>
    </div>
  );
}
