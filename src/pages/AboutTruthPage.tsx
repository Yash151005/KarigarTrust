import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Cloud, CloudOff, Database, Info, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured } from '../services/storageAdapter';
import { useLedgerStore } from '../store/useLedgerStore';

const TRUTH_ROWS = [
  {
    area: 'Deterministic Milligram Ledger & Math',
    status: 'REAL',
    details:
      'Integer-milligram storage (parseStrictGramsToIntMg), fine_mg = round(weight_mg × purity_ppt / 1000), ghat reconciliation, and 4 automated property-style integrity test suites (351 trials) run live in browser.',
  },
  {
    area: 'SHA-256 Hash Chain & Tamper Detection',
    status: 'REAL',
    details:
      'Real SHA-256 hashing links every entry (prevHash → hash), verifies via Web Crypto API, generates scannable QR verification links, and exports signed JSON audit bundles.',
  },
  {
    area: 'Offline PWA, BroadcastChannel & WhatsApp Links',
    status: 'REAL',
    details:
      'Installable PWA with service worker, offline sync queue, zero-internet BroadcastChannel Split-Screen sync, and real zero-API https://wa.me deep links with direct ?entry= confirmation URLs.',
  },
  {
    area: 'Multi-User Backend (Supabase Postgres + RLS + Phone OTP)',
    status: 'REAL (OPTIONAL CONFIG)',
    details:
      'Complete Supabase client adapter, Phone OTP auth, Realtime channel listener, and SQL migrations (10 tables + append-only trigger + multi-shop RLS) included. Defaults cleanly to Demo/Offline LocalStorage when Supabase keys are omitted.',
  },
  {
    area: 'DPDP Privacy Rights & Data Export',
    status: 'REAL',
    details:
      'Working EN/HI/MR consent disclosures, one-click JSON personal data download, per-order Signed Audit JSON export, and logged deletion requests.',
  },
  {
    area: 'Deshpande Jewellers (Pune) & 4 Karigars Story',
    status: 'SEEDED DEMO DATA',
    details:
      'Ramesh Sutar, Prakash Sonar, Iqbal Shaikh, and Vijay Kamble — plus their Diwali orders, ghat mismatch (1.0% vs 1.4%), and closing statement — are realistic seeded stories for offline walkthroughs.',
  },
  {
    area: 'Voice / Hinglish Parser & Scale Photo Simulator',
    status: 'REAL (OFFLINE DETERMINISTIC)',
    details:
      'Browser Web Speech API (with deterministic offline regex + Devanagari numeral fallback) and canvas-rendered precision scale photo simulator + real camera/file upload.',
  },
  {
    area: 'Field Notes & MSME Validation Metrics',
    status: 'EMPTY BY DEFAULT (ZERO FABRICATION)',
    details:
      'Starts at 0 real interviews ("NA, planned field validation"). Every metric on Insights and the landing page updates live only from real notes logged by the team. Optional preview notes are badged SAMPLE.',
  },
  {
    area: 'ROI Calculator, Pricing & 5-Stage Unit Economics',
    status: 'ASSUMED (EDITABLE)',
    details:
      'Default karigar counts, dispute losses, CAC, blended ARPU ladder, and break-even counts are explicitly labelled as editable assumptions to be replaced with field validation data.',
  },
];

export function AboutTruthPage() {
  const { fieldNotes } = useLedgerStore();
  const realNotesCount = fieldNotes.filter((n) => !n.isSample).length;

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#181715] dark:bg-[#11100F] dark:text-[#F5F2EB]">
      <header className="border-b border-[#E5DFD3] bg-[#FAF8F4]/95 dark:border-[#262420] dark:bg-[#11100F]/95 px-4 sm:px-8 h-14 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#57534E] hover:text-[#181715] dark:text-[#A8A29E] dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Landing</span>
        </Link>
        <span className="font-serif text-base font-bold">KarigarTrust · Transparency</span>
        <Link
          to="/app"
          className="inline-flex items-center rounded-lg bg-[#181715] px-3 py-1.5 text-xs font-semibold text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715]"
        >
          Open App →
        </Link>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-8 py-10 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-mono text-[#8A6608] dark:text-[#E7C65E] flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5" />
            <span>HONESTY &amp; VERIFIABILITY STATEMENT</span>
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold">
            What Is Real vs. Seeded vs. Assumed
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] dark:text-[#A8A29E] max-w-3xl leading-relaxed">
            KarigarTrust is engineered for financial trust in Indian sarafa markets — so we hold ourselves to the same transparency standard. Below is an exact audit of what runs live in code today versus what is seeded for offline demos or assumed for financial modelling.
          </p>
        </div>

        {/* Live Environment Status Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-[#E5DFD3] bg-white p-4 dark:border-[#262420] dark:bg-[#1A1917] flex items-center gap-3">
            {isSupabaseConfigured ? (
              <Cloud className="h-5 w-5 text-[#15613B] shrink-0" />
            ) : (
              <CloudOff className="h-5 w-5 text-[#9A740E] shrink-0" />
            )}
            <div>
              <p className="font-semibold">Storage Mode Right Now</p>
              <p className="text-[#57534E] dark:text-[#A8A29E]">
                {isSupabaseConfigured
                  ? 'Supabase Postgres + Realtime configured'
                  : 'Demo / Offline LocalStorage (default)'}
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-[#E5DFD3] bg-white p-4 dark:border-[#262420] dark:bg-[#1A1917] flex items-center gap-3">
            <Database className="h-5 w-5 text-[#15613B] shrink-0" />
            <div>
              <p className="font-semibold">Real Field Notes Logged</p>
              <p className="font-mono text-[#57534E] dark:text-[#A8A29E]">
                {realNotesCount === 0
                  ? '0 (NA — planned field validation)'
                  : `${realNotesCount} verified interviews`}
              </p>
            </div>
          </div>
          <div className="rounded-xl border border-[#E5DFD3] bg-white p-4 dark:border-[#262420] dark:bg-[#1A1917] flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-[#15613B] shrink-0" />
            <div>
              <p className="font-semibold">Zero Hardcoded Secrets</p>
              <p className="text-[#57534E] dark:text-[#A8A29E]">
                No API keys required; optional Supabase anon key protected by RLS.
              </p>
            </div>
          </div>
        </div>

        {/* Truth Matrix Table */}
        <div className="rounded-2xl border border-[#D6D0C4] bg-white overflow-hidden dark:border-[#2A2825] dark:bg-[#1A1917]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5DFD3] bg-[#F6F3EC] text-xs font-semibold text-[#57534E] dark:border-[#262420] dark:bg-[#151412] dark:text-[#A8A29E]">
                  <th className="px-5 py-3.5">Capability / Dataset</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Classification</th>
                  <th className="px-5 py-3.5">Exact Implementation Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] dark:divide-[#262420]">
                {TRUTH_ROWS.map((row) => (
                  <tr key={row.area} className="align-top">
                    <td className="px-5 py-4 font-semibold">{row.area}</td>
                    <td className="px-4 py-4 whitespace-nowrap font-mono text-xs font-bold">
                      <span
                        className={
                          row.status.startsWith('REAL')
                            ? 'text-[#15613B] dark:text-[#4ADE80]'
                            : row.status.startsWith('SEEDED')
                              ? 'text-[#8A6608] dark:text-[#E7C65E]'
                              : 'text-[#A15C07] dark:text-[#FBBF24]'
                        }
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#44403C] dark:text-[#D6D3D1] leading-relaxed">
                      {row.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#15613B] dark:text-[#4ADE80] font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            Mirrors the exact table published in README.md
          </span>
          <div className="flex flex-wrap gap-3">
            <Link to="/app/field-notes" className="underline text-[#8A6608] dark:text-[#E7C65E]">
              Field Notes
            </Link>
            <Link to="/app/roi" className="underline text-[#8A6608] dark:text-[#E7C65E]">
              ROI Calculator
            </Link>
            <Link to="/app/developer" className="underline text-[#8A6608] dark:text-[#E7C65E]">
              Integrity Tests
            </Link>
            <Link to="/present" className="underline text-[#8A6608] dark:text-[#E7C65E]">
              Presenter Mode
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
