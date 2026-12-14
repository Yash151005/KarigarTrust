import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { formatINR } from '../engine/math';
import { useLedgerStore } from '../store/useLedgerStore';

export function PresenterModePage() {
  const navigate = useNavigate();
  const { fieldNotes, roiAssumptions, resetDemoData, propertyTestsReport } =
    useLedgerStore();

  const [slideIdx, setSlideIdx] = useState(0);
  const [showNotes, setShowNotes] = useState(true);
  const [timerRunning, setTimerRunning] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
  const [resetToast, setResetToast] = useState(false);

  const realInterviews = fieldNotes.filter((n) => !n.isSample);
  const monthlyShopFee = Math.max(499, roiAssumptions.numKarigars * 99);

  const slides = [
    {
      kicker: '01 · PROBLEM STATEMENT 2.2 (JEWELTECH)',
      headline:
        'Lakhs of rupees of gold sit on verbal trust — and 20-year sarafa relationships break over 0.2 grams.',
      bullets: [
        'Raw gold given to karigars is tracked in a paper khata held by ONLY ONE side.',
        'Weight, touch (916 vs melted), and verbal ghat (wastage) disagree weeks later at Diwali or wedding deadlines.',
        'Karigars — the weaker party — get paid majoori late and cannot prove their clean delivery history.',
      ],
      liveActionLabel: 'Open Live App Dashboard',
      liveActionTo: '/app',
      speakerNote:
        'Start calm and respectful to BOTH jeweller and karigar. Emphasize: the karigar must feel protected, never surveilled. Next slide → show the two-sided split screen.',
    },
    {
      kicker: '02 · TWO-SIDED LIVE COUNTER-SIGNING (ZERO INTERNET)',
      headline:
        'One shared ledger, counter-signed by both sides — nothing enters the balance until the karigar taps "Haan, sahi hai".',
      bullets: [
        'Jeweller speaks Hinglish/Hindi/Marathi ("Ramesh ko 50g 22K diya") + snaps precision scale display photo.',
        'Zero-install WhatsApp deep link (wa.me) opens a 2-button mobile card in EN/HI/MR with Phone OTP.',
        'Works 100% offline as a PWA, and syncs live via BroadcastChannel (Split Screen) or Supabase Realtime.',
      ],
      liveActionLabel: 'Launch Split-Screen Two-Device Demo →',
      liveActionTo: '/app/split',
      speakerNote:
        'Click "Launch Split-Screen Two-Device Demo" right here! Issue 25g on the left panel, then tap green "Haan, sahi hai" on the Karigar phone on the right. Point out the balance jumps live.',
    },
    {
      kicker: '03 · EXACT MILLIGRAM MATH & HUMAN-GATED GHAT',
      headline:
        'Integer milligrams only. Zero floats. Zero autonomous AI posting.',
      bullets: [
        'All weights stored as safe integer milligrams; fine_mg = round(weight_mg × purity_ppt / 1000).',
        'Prakash Sonar live case: Allowed 1.0% ghat (0.455 g) vs Actual 1.4% (0.637 g) → 0.182 g excess held until BOTH approve.',
        'AI/NLP is restricted strictly to multilingual voice intake & drafting — deterministic code runs 100% of money & gold.',
      ],
      liveActionLabel: 'Open Return & Ghat Guard →',
      liveActionTo: '/app/return',
      speakerNote:
        'Explain why integer mg matters (0.1 + 0.2 !== 0.3 in JS floats). Mention 4 role permissions: Owner, Munim (cannot finalize settlement), Karigar, and Read-Only Auditor.',
    },
    {
      kicker: '04 · TAMPER-EVIDENT SHA-256 AUDIT CHAIN',
      headline:
        'Silently alter +0.400 g in the ledger and the chain turns RED at the exact entry.',
      bullets: [
        'Every entry links prevHash → SHA-256(canonical fields) + Postgres append-only trigger blocks UPDATE/DELETE.',
        'Neutral Dispute Replay steps through the exact milligram divergence (182 mg) + prints a QR-verifiable PDF & Signed Audit JSON.',
        `${propertyTestsReport.tests.filter((t) => t.passed).length}/${propertyTestsReport.tests.length} deterministic ledger integrity tests passing right now in browser.`,
      ],
      liveActionLabel: 'Run Live Tamper Proof →',
      liveActionTo: '/app/developer',
      speakerNote:
        'Click "Run Live Tamper Proof", press "Tamper with an entry", watch the verifier turn RED on the exact modified entry, then press "Restore chain".',
    },
    {
      kicker: '05 · KARIGAR-OWNED PRIVACY & MULTI-SHOP SCALE',
      headline:
        'Built for real multi-shop sarafa clusters — karigars own their Trust Profile under DPDP.',
      bullets: [
        'Multi-tenant Supabase schema with Row Level Security: one karigar serves multiple shops, each balance private unless consented.',
        'Transparent Trust Profile (on-time %, ghat diff, completed orders — zero opaque black-box score).',
        'Full DPDP rights in EN/HI/MR: one-click "Download My Data (JSON)" and "Delete My Account Request".',
      ],
      liveActionLabel: 'View Karigar Trust Profile & DPDP →',
      liveActionTo: '/app/trust',
      speakerNote:
        'Highlight that karigars are the viral wedge: free forever for karigars, and one trusted karigar pulls 3–5 shops onto KarigarTrust.',
    },
    {
      kicker: '06 · SUSTAINABILITY, FIELD EVIDENCE & 90-DAY PILOT',
      headline:
        'Honest numbers: zero fabricated interviews, transparent unit economics, ready for real Pune pilots.',
      bullets: [
        realInterviews.length > 0
          ? `Field Notes logged: ${realInterviews.length} real MSME interviews feeding our live Insights & landing page.`
          : 'Field Notes: 0 real interviews logged yet (honestly displayed as "NA — planned field validation", ready for Pune/Kolhapur visits).',
        `Shop pricing: Free for Karigars · ${formatINR(monthlyShopFee)}/mo for ${roiAssumptions.numKarigars} karigars · Cluster Plan ₹14,999/mo (all assumptions editable).`,
        'Built-in Pilot & Impact Tracker exports a consent-gated 1-page before/after report for real shops.',
      ],
      liveActionLabel: 'Open ROI & Pilot Tracker →',
      liveActionTo: '/app/roi',
      speakerNote:
        'Close strong: show /app/judge-qa if judges ask deep questions on scale, monetization, or AI boundaries. Thank the panel!',
    },
  ];

  // Clock + demo elapsed timer
  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
      if (timerRunning) {
        setElapsedSec((s) => s + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlideIdx((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideIdx((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === 'n') {
        setShowNotes((v) => !v);
      } else if (e.key.toLowerCase() === 'r') {
        resetDemoData();
        setResetToast(true);
        window.setTimeout(() => setResetToast(false), 2500);
      } else if (e.key === 'Escape') {
        navigate('/app');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slides.length, resetDemoData, navigate]);

  const current = slides[slideIdx];
  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');

  return (
    <div className="min-h-screen bg-[#11100F] text-[#FAF8F4] flex flex-col justify-between p-5 sm:p-8 lg:p-12 select-none">
      {/* Top Presenter HUD */}
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <span className="font-serif text-lg font-bold text-[#E7C65E]">
            KarigarTrust
          </span>
          <span className="text-xs font-mono text-[#A8A29E]">
            PRESENTER MODE · SLIDE {slideIdx + 1} / {slides.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <div className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5">
            <Clock className="h-3.5 w-3.5 text-[#E7C65E]" />
            <span>{clockText}</span>
            <span className="text-white/30">|</span>
            <span className="text-[#4ADE80] font-bold">
              {mins}:{secs}
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((v) => !v)}
              aria-label={timerRunning ? 'Pause timer' : 'Resume timer'}
              className="hover:text-[#E7C65E] cursor-pointer"
            >
              {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setElapsedSec(0)}
              aria-label="Reset timer"
              className="hover:text-[#E7C65E] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              resetDemoData();
              setResetToast(true);
              window.setTimeout(() => setResetToast(false), 2500);
            }}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#C9A227]/50 bg-[#C9A227]/15 px-3 text-[#E7C65E] hover:bg-[#C9A227]/25 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Demo (R)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 px-3 hover:bg-white/10 cursor-pointer"
          >
            {showNotes ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>Notes (N)</span>
          </button>

          <Link
            to="/app/judge-qa"
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 px-3 hover:bg-white/10"
          >
            <span>Judge Q&amp;A</span>
          </Link>

          <Link
            to="/app"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 hover:bg-white/10"
            aria-label="Exit Presenter Mode"
          >
            <X className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {resetToast && (
        <div
          role="status"
          className="mt-3 rounded-lg bg-[#15613B] px-4 py-2 text-xs font-semibold text-white text-center"
        >
          Demo ledger data cleanly reset to initial Pune Sarafa state!
        </div>
      )}

      {/* Main Projector Slide Body */}
      <main className="my-auto py-8 max-w-5xl mx-auto w-full space-y-8">
        <p className="font-mono text-sm sm:text-base tracking-wider text-[#E7C65E]">
          {current.kicker}
        </p>

        <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-semibold leading-tight tracking-tight text-white">
          {current.headline}
        </h1>

        <ul className="space-y-4 text-lg sm:text-2xl text-[#E5DFD3] leading-relaxed">
          {current.bullets.map((b, i) => (
            <li key={i} className="flex items-start gap-3.5">
              <span className="mt-2.5 h-2.5 w-2.5 rounded-full bg-[#C9A227] shrink-0" />
              <span>{b}</span>
            </li>
          ))}
        </ul>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <Link
            to={current.liveActionTo}
            className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-[#C9A227] px-6 text-base font-bold text-[#181715] hover:bg-[#D8B43C]"
          >
            <span>{current.liveActionLabel}</span>
            <ExternalLink className="h-4 w-4" />
          </Link>
          <Link
            to="/app/split"
            className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border border-white/25 px-5 text-sm font-semibold hover:bg-white/10"
          >
            Split Screen
          </Link>
          <Link
            to="/about"
            className="inline-flex min-h-[52px] items-center gap-2 rounded-xl border border-white/25 px-5 text-sm font-semibold hover:bg-white/10"
          >
            Real vs Seeded
          </Link>
        </div>
      </main>

      {/* Bottom Controls + Hidden Speaker Notes Panel */}
      <footer className="space-y-4 pt-4 border-t border-white/10">
        {showNotes && (
          <div className="rounded-xl border border-[#C9A227]/35 bg-[#1D1B17] p-4 text-xs sm:text-sm text-[#D6D3D1]">
            <span className="font-mono text-[11px] font-bold text-[#E7C65E] uppercase">
              Speaker Note / Next Step (Press N to hide):
            </span>
            <p className="mt-1 leading-relaxed">{current.speakerNote}</p>
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={slideIdx === 0}
            onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/20 px-4 text-sm font-semibold disabled:opacity-30 hover:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
            <span>Prev (←)</span>
          </button>

          <div className="flex items-center gap-2">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  idx === slideIdx ? 'w-8 bg-[#C9A227]' : 'w-2.5 bg-white/25 hover:bg-white/50'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            disabled={slideIdx === slides.length - 1}
            onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#C9A227] px-5 text-sm font-bold text-[#181715] disabled:opacity-30 hover:bg-[#D8B43C] cursor-pointer"
          >
            <span>Next (→)</span>
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </footer>
    </div>
  );
}
