import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  BookOpenCheck,
  Calculator,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Cloud,
  CloudOff,
  Columns2,
  Eye,
  FileCheck2,
  HelpCircle,
  Home,
  Info,
  KeyRound,
  LayoutDashboard,
  Lock,
  Menu,
  MessageCircle,
  Moon,
  Play,
  PlusCircle,
  Presentation,
  RefreshCw,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Terminal,
  WifiOff,
  X,
} from 'lucide-react';
import { FontScale, Language, UserRole } from '../engine/types';
import { pickText, ROLE_LABELS, t } from '../i18n/translations';
import { getActiveStorageMode } from '../services/storageAdapter';
import { useLedgerStore } from '../store/useLedgerStore';
import { AuthOtpModal } from './AuthOtpModal';
import { PWAInstallButton } from './PWAInstallButton';

const DEMO_STEPS = [
  {
    title: '1. Issue Gold (Voice / Hinglish)',
    instruction:
      'Tap "Fill Form" on the Hinglish sample ("Ramesh ko 50 gram 22 carat sona diya, Diwali tak, chain"), capture a scale photo, and send for Karigar confirmation.',
    route: '/app/issue',
    recommendedRole: 'jeweller' as UserRole,
  },
  {
    title: '2. Karigar Confirms (WhatsApp + OTP)',
    instruction:
      'Viewing as Karigar: open the simulated WhatsApp OTP card and press the large green "Haan, sahi hai" button. Notice how the entry joins the live balance only after confirmation.',
    route: '/app/confirm',
    recommendedRole: 'karigar' as UserRole,
  },
  {
    title: '3. Return Weighing & Excess Ghat Flagged',
    instruction:
      'Inspect Prakash Sonar’s Diwali chain return: Allowed 1.0% (0.455 g) vs Actual 1.4% (0.637 g). Excess 0.182 g fine is flagged and held until both sides decide.',
    route: '/app/return',
    recommendedRole: 'jeweller' as UserRole,
  },
  {
    title: '4. Contest & Neutral Dispute Replay',
    instruction:
      'Press "Play Divergence Replay" to see the exact milligram point where bench vs shop weights diverged (182 mg), and test the non-binding split resolution or Print with QR.',
    route: '/app/disputes',
    recommendedRole: 'auditor' as UserRole,
  },
  {
    title: '5. Dual-Approval Settlement',
    instruction:
      'Open Ramesh Sutar’s closing statement (₹19,824 majoori, 0.000 g gold owed). Jeweller already approved — switch or tap "Approve (Karigar)" to seal both sides.',
    route: '/app/settlements',
    recommendedRole: 'karigar' as UserRole,
  },
  {
    title: '6. Tamper Attempt Detected (SHA-256)',
    instruction:
      'Press "Tamper with an entry" (+0.400 g silent edit) and watch the Web Crypto SHA-256 verifier turn RED at the exact altered entry. Then press "Restore chain".',
    route: '/app/developer',
    recommendedRole: 'auditor' as UserRole,
  },
  {
    title: '7. Karigar-Owned Portable Trust Profile',
    instruction:
      'See transparent trust components (zero opaque score) linked to counter-signed entries, plus the Karigar’s own DPDP consent toggle and QR card.',
    route: '/app/trust',
    recommendedRole: 'karigar' as UserRole,
  },
];

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [browserOffline, setBrowserOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const {
    language,
    setLanguage,
    role,
    setRole,
    theme,
    toggleTheme,
    highContrast,
    toggleHighContrast,
    fontScale,
    setFontScale,
    simulatedOffline,
    toggleSimulatedOffline,
    resetDemoData,
    entries,
    disputes,
    fieldNotes,
    syncQueue,
    syncNow,
    authSession,
    tamperedEntryId,
    demoStoryActive,
    demoStepIndex,
    startDemoStory,
    setDemoStep,
    exitDemoStory,
  } = useLedgerStore();

  useEffect(() => {
    const onOffline = () => setBrowserOffline(true);
    const onOnline = () => {
      setBrowserOffline(false);
      void syncNow();
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [syncNow]);

  // Auto-launch demo story if ?story=1 is passed
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('story') === '1' && !demoStoryActive) {
      startDemoStory();
    }
  }, [location.search, demoStoryActive, startDemoStory]);

  const isOffline = browserOffline || simulatedOffline;
  const storageMode = getActiveStorageMode(isOffline);
  const pendingConfirmCount = entries.filter(
    (e) => e.status === 'AWAITING_COUNTERSIGN'
  ).length;
  const openDisputesCount = disputes.filter((d) => d.status === 'OPEN').length;
  const realNotesCount = fieldNotes.filter((n) => !n.isSample).length;

  const navItems = [
    { to: '/app', label: t('navDashboard', language), icon: LayoutDashboard, end: true },
    { to: '/app/split', label: t('navSplit', language), icon: Columns2 },
    { to: '/app/issue', label: t('navIssue', language), icon: PlusCircle },
    {
      to: '/app/confirm',
      label: t('navConfirm', language),
      icon: CheckSquare,
      count: pendingConfirmCount,
    },
    { to: '/app/return', label: t('navReturn', language), icon: Scale },
    { to: '/app/orders', label: t('navOrders', language), icon: Activity },
    { to: '/app/settlements', label: t('navSettlements', language), icon: FileCheck2 },
    {
      to: '/app/disputes',
      label: t('navDisputes', language),
      icon: ShieldAlert,
      count: openDisputesCount,
    },
    { to: '/app/trust', label: t('navTrust', language), icon: Award },
    { to: '/app/chat', label: t('navChat', language), icon: MessageCircle },
    { to: '/app/whatif', label: t('navWhatIf', language), icon: BarChart3 },
    { to: '/app/agents', label: t('navAgents', language), icon: Eye },
    {
      to: '/app/field-notes',
      label: t('navFieldNotes', language),
      icon: ClipboardList,
      count: realNotesCount,
    },
    { to: '/app/roi', label: t('navRoi', language), icon: Calculator },
    { to: '/app/pilot', label: t('navPilot', language), icon: BookOpenCheck },
    { to: '/app/privacy', label: t('navPrivacy', language), icon: Lock },
    { to: '/app/judge-qa', label: t('navJudgeQa', language), icon: HelpCircle },
    { to: '/verify', label: t('navVerify', language), icon: ShieldCheck },
    { to: '/app/developer', label: t('navDeveloper', language), icon: Terminal },
  ];

  const handleGoToDemoStep = (index: number) => {
    const bounded = Math.max(0, Math.min(DEMO_STEPS.length - 1, index));
    const step = DEMO_STEPS[bounded];
    setDemoStep(bounded);
    setRole(step.recommendedRole);
    navigate(step.route);
  };

  const currentDemoStep = DEMO_STEPS[demoStepIndex] || DEMO_STEPS[0];

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#181715] dark:bg-[#11100F] dark:text-[#F5F2EB] flex flex-col">
      {/* Compact Top Bar (sticky, <= 56px to respect 15% mobile sticky cap) */}
      <header className="no-print sticky top-0 z-40 h-14 border-b border-[#E5DFD3] bg-[#FAF8F4]/95 backdrop-blur-md dark:border-[#262420] dark:bg-[#11100F]/95 px-3 lg:px-6 flex items-center justify-between gap-2">
        {/* Zone 1: Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/"
            className="font-serif text-lg font-bold tracking-tight text-[#181715] dark:text-[#F5F2EB] whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M12 3L4 7.5V16.5L12 21L20 16.5V7.5L12 3Z"
                stroke="#C9A227"
                strokeWidth="1.8"
              />
              <path
                d="M8.5 12L11 14.5L15.8 9.5"
                stroke="#C9A227"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>KarigarTrust</span>
          </Link>
        </div>

        {/* Zone 2: View As Role Switcher (desktop & tablet) */}
        <div
          className="hidden md:flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#F2EFE8] p-1 dark:border-[#2A2825] dark:bg-[#1B1A18]"
          role="group"
          aria-label={t('viewAs', language)}
        >
          {(['jeweller', 'munim', 'karigar', 'auditor'] as UserRole[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                role === r
                  ? 'bg-[#181715] text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715]'
                  : 'text-[#57534E] hover:text-[#181715] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]'
              }`}
            >
              {pickText(ROLE_LABELS[r], language)}
            </button>
          ))}
        </div>

        {/* Zone 3: Language + Story + Display Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language switcher */}
          <div
            className="flex items-center rounded-lg border border-[#E5DFD3] bg-[#F2EFE8] p-0.5 dark:border-[#2A2825] dark:bg-[#1B1A18]"
            role="group"
            aria-label="Language"
          >
            {(
              [
                { code: 'en', label: 'EN' },
                { code: 'hi', label: 'हिं' },
                { code: 'mr', label: 'मरा' },
              ] as Array<{ code: Language; label: string }>
            ).map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setLanguage(item.code)}
                className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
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
            onClick={() => setAuthModalOpen(true)}
            title="Phone OTP Login"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#D6D0C4] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#181715] hover:bg-[#F2EFE8] dark:border-[#2A2825] dark:bg-[#1B1A18] dark:text-[#F5F2EB] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#9A740E] dark:text-[#E7C65E]" aria-hidden="true" />
            <span>{authSession ? authSession.phone.slice(-4) : 'OTP'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              startDemoStory();
              handleGoToDemoStep(0);
            }}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#C9A227] px-3 py-1.5 text-xs font-semibold text-[#181715] hover:bg-[#B8901D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('playStory', language)}</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen((v) => !v)}
            aria-label="Display and accessibility settings"
            aria-expanded={settingsOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5DFD3] bg-white text-[#181715] hover:bg-[#F2EFE8] dark:border-[#2A2825] dark:bg-[#1B1A18] dark:text-[#F5F2EB] cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile Role Switcher strip (non-sticky so sticky cap stays <= 15%) */}
      <div className="no-print md:hidden border-b border-[#E5DFD3] bg-[#F6F3EC] dark:border-[#262420] dark:bg-[#161513] px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 flex-1 overflow-x-auto" role="group" aria-label={t('viewAs', language)}>
          {(['jeweller', 'munim', 'karigar', 'auditor'] as UserRole[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                role === r
                  ? 'bg-[#181715] text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715]'
                  : 'text-[#57534E] dark:text-[#A8A29E]'
              }`}
            >
              {pickText(ROLE_LABELS[r], language)}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            startDemoStory();
            handleGoToDemoStep(0);
          }}
          className="inline-flex items-center gap-1 rounded-md bg-[#C9A227] px-2.5 py-1.5 text-xs font-semibold text-[#181715] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="h-3 w-3" aria-hidden="true" />
          <span>3m</span>
        </button>
      </div>

      {/* Offline Banner */}
      {isOffline && (
        <div
          role="status"
          className="no-print bg-[#181715] text-[#FAF8F4] dark:bg-[#2A2825] px-4 py-2 text-xs font-medium flex items-center justify-center gap-2"
        >
          <WifiOff className="h-3.5 w-3.5 text-[#C9A227] shrink-0" aria-hidden="true" />
          <span>{t('offlineBanner', language)}</span>
        </div>
      )}

      {/* Tamper Warning Banner if tamper demo is currently active */}
      {tamperedEntryId && (
        <div
          role="alert"
          className="no-print bg-[#B91C1C] text-white px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-center gap-3"
        >
          <span>
            {t('ledgerTampered', language)} ({tamperedEntryId})
          </span>
          <Link
            to="/app/developer"
            className="underline underline-offset-2 hover:text-amber-200"
          >
            Inspect in Ledger & Tests →
          </Link>
        </div>
      )}

      {/* Accessibility / Display Popover */}
      {settingsOpen && (
        <div className="no-print fixed right-3 top-16 z-50 w-72 rounded-xl border border-[#D6D0C4] bg-white p-4 shadow-xl dark:border-[#2E2C28] dark:bg-[#1A1917]">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5DFD3] dark:border-[#2A2825]">
            <span className="text-sm font-semibold">Display & Accessibility</span>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="p-1 rounded-md hover:bg-[#F2EFE8] dark:hover:bg-[#262420] cursor-pointer"
              aria-label="Close display settings"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span>Theme</span>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6D0C4] px-3 py-1.5 text-xs font-semibold dark:border-[#3A3732] cursor-pointer"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="h-3.5 w-3.5" /> Dark
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5" /> Light
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span>Font Size</span>
              <div className="flex items-center gap-1">
                {(['normal', 'large', 'xlarge'] as FontScale[]).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setFontScale(sc)}
                    className={`px-2 py-1 text-xs font-semibold rounded border cursor-pointer ${
                      fontScale === sc
                        ? 'border-[#C9A227] bg-[#C9A227]/15 text-[#181715] dark:text-[#F5F2EB]'
                        : 'border-[#E5DFD3] text-[#57534E] dark:border-[#2A2825] dark:text-[#A8A29E]'
                    }`}
                  >
                    {sc === 'normal' ? 'A' : sc === 'large' ? 'A+' : 'A++'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span>High Contrast</span>
              <button
                type="button"
                onClick={toggleHighContrast}
                aria-pressed={highContrast}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                  highContrast
                    ? 'bg-[#181715] text-white border-[#181715] dark:bg-white dark:text-black'
                    : 'border-[#D6D0C4] dark:border-[#3A3732]'
                }`}
              >
                {highContrast ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span>Simulate Offline</span>
              <button
                type="button"
                onClick={toggleSimulatedOffline}
                aria-pressed={simulatedOffline}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
                  simulatedOffline
                    ? 'bg-[#A15C07] text-white border-[#A15C07]'
                    : 'border-[#D6D0C4] dark:border-[#3A3732]'
                }`}
              >
                {simulatedOffline ? 'Offline' : 'Online'}
              </button>
            </div>

            <div className="pt-2 border-t border-[#E5DFD3] dark:border-[#2A2825] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                  {storageMode === 'supabase_live' ? (
                    <Cloud className="h-3.5 w-3.5 text-[#15613B]" />
                  ) : (
                    <CloudOff className="h-3.5 w-3.5 text-[#A15C07]" />
                  )}
                  <span>
                    {storageMode === 'supabase_live' ? 'Supabase Live' : 'Demo/Offline Local'}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={async () => {
                    setSyncing(true);
                    await syncNow();
                    setSyncing(false);
                  }}
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#8A6608] dark:text-[#E7C65E] hover:underline cursor-pointer"
                >
                  <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncQueue.length > 0 ? `Sync (${syncQueue.length})` : 'Synced'}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setAuthModalOpen(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#D6D0C4] py-2 text-xs font-semibold hover:bg-[#F2EFE8] dark:border-[#3A3732] dark:hover:bg-[#262420] cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>{authSession ? `OTP Signed In (${authSession.phone})` : 'Phone OTP Sign In'}</span>
              </button>
              <PWAInstallButton compact className="w-full justify-center" />
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setSettingsOpen(false);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#D6D0C4] py-2 text-xs font-semibold hover:bg-[#F2EFE8] dark:border-[#3A3732] dark:hover:bg-[#262420] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t('resetDemo', language)}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Layout: Sidebar (Desktop) + Scrollable Viewport */}
      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside className="no-print hidden lg:flex lg:w-60 lg:flex-col border-r border-[#E5DFD3] bg-[#F6F3EC] dark:border-[#262420] dark:bg-[#151412] shrink-0">
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="App navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#181715] text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715]'
                        : 'text-[#44403C] hover:bg-[#EAE5DA] dark:text-[#D6D3D1] dark:hover:bg-[#22201D]'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="font-mono text-xs font-semibold opacity-80">
                      {item.count}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="p-3 border-t border-[#E5DFD3] dark:border-[#262420] space-y-1.5">
            <div className="flex items-center justify-between px-3 py-1.5 text-[11px] font-mono text-[#57534E] dark:text-[#A8A29E]">
              <span className="flex items-center gap-1.5">
                {storageMode === 'supabase_live' ? (
                  <Cloud className="h-3.5 w-3.5 text-[#15613B] dark:text-[#4ADE80]" />
                ) : (
                  <CloudOff className="h-3.5 w-3.5 text-[#9A740E] dark:text-[#E7C65E]" />
                )}
                <span>{storageMode === 'supabase_live' ? 'Supabase' : 'Offline Mode'}</span>
              </span>
              {syncQueue.length > 0 && (
                <button
                  type="button"
                  onClick={() => void syncNow()}
                  className="text-[#8A6608] dark:text-[#E7C65E] underline cursor-pointer"
                >
                  {syncQueue.length} queued
                </button>
              )}
            </div>
            <Link
              to="/present"
              className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#181715] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]"
            >
              <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('navPresent', language)}</span>
            </Link>
            <Link
              to="/about"
              className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#181715] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]"
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('navAbout', language)}</span>
            </Link>
            <Link
              to="/"
              className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#181715] dark:text-[#A8A29E] dark:hover:text-[#F5F2EB]"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('navLanding', language)}</span>
            </Link>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 pb-24 lg:pb-12">
          <div className="mx-auto max-w-6xl px-3 sm:px-6 py-5 sm:py-6">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Guided 3-Minute Story Floating Bar */}
      {demoStoryActive && (
        <div className="no-print fixed bottom-16 lg:bottom-4 left-3 right-3 lg:left-64 lg:right-6 z-40 rounded-xl border-2 border-[#C9A227] bg-[#181715] text-[#FAF8F4] p-3.5 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-mono text-[#E7C65E]">
                <span>3-MINUTE STORY</span>
                <span aria-hidden="true">·</span>
                <span>
                  Step {demoStepIndex + 1} / {DEMO_STEPS.length}
                </span>
              </div>
              <p className="mt-0.5 text-sm font-semibold">{currentDemoStep.title}</p>
              <p className="mt-0.5 text-xs text-[#D6D3D1] leading-relaxed">
                {currentDemoStep.instruction}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={demoStepIndex === 0}
                onClick={() => handleGoToDemoStep(demoStepIndex - 1)}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#44403C] px-2.5 text-xs font-semibold disabled:opacity-40 hover:bg-[#292724] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Prev</span>
              </button>
              {demoStepIndex < DEMO_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => handleGoToDemoStep(demoStepIndex + 1)}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#C9A227] px-3 text-xs font-semibold text-[#181715] hover:bg-[#D4AF37] cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={exitDemoStory}
                  className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#15613B] px-3 text-xs font-semibold text-white cursor-pointer"
                >
                  <span>Finish Story</span>
                </button>
              )}
              <button
                type="button"
                onClick={exitDemoStory}
                aria-label="Close guided story"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#44403C] hover:bg-[#292724] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Fixed Bottom Thumb-Zone Tab Bar (h-14 = 56px) */}
      <nav
        aria-label="Mobile navigation"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t border-[#E5DFD3] bg-[#FAF8F4]/95 backdrop-blur-md dark:border-[#262420] dark:bg-[#11100F]/95 grid grid-cols-5 items-center"
      >
        {[
          { to: '/app', label: t('navDashboard', language), icon: LayoutDashboard, end: true },
          {
            to: role === 'karigar' ? '/app/confirm' : '/app/issue',
            label: role === 'karigar' ? t('navConfirm', language) : t('navIssue', language),
            icon: role === 'karigar' ? CheckSquare : PlusCircle,
          },
          { to: '/app/return', label: t('navReturn', language), icon: Scale },
          { to: '/app/settlements', label: t('navSettlements', language), icon: FileCheck2 },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center h-full px-1 transition-colors ${
                  isActive
                    ? 'text-[#9A740E] dark:text-[#E7C65E] font-semibold'
                    : 'text-[#57534E] dark:text-[#A8A29E]'
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[10px] mt-0.5 truncate max-w-full">{tab.label}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center h-full px-1 text-[#57534E] dark:text-[#A8A29E] cursor-pointer"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
          <span className="text-[10px] mt-0.5">More</span>
        </button>
      </nav>

      {/* Mobile "More" Bottom Sheet */}
      {mobileMenuOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs">
          <div className="w-full max-h-[82vh] overflow-y-auto rounded-t-2xl border-t border-[#D6D0C4] bg-[#FAF8F4] p-4 dark:border-[#2E2C28] dark:bg-[#181715]">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5DFD3] dark:border-[#2A2825]">
              <span className="font-serif text-base font-semibold">All Screens</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-[#E5DFD3] dark:border-[#2A2825] cursor-pointer"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-xl border px-3 py-3 text-sm font-medium min-h-[48px] ${
                        isActive
                          ? 'border-[#C9A227] bg-[#C9A227]/15 text-[#181715] dark:text-[#F5F2EB]'
                          : 'border-[#E5DFD3] bg-white text-[#44403C] dark:border-[#2A2825] dark:bg-[#1E1D1B] dark:text-[#D6D3D1]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#9A740E] dark:text-[#E7C65E]" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
            <div className="mt-4 pt-3 border-t border-[#E5DFD3] dark:border-[#2A2825] grid grid-cols-2 gap-2">
              <Link
                to="/present"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl border border-[#D6D0C4] py-3 text-xs font-semibold dark:border-[#3A3732]"
              >
                <Presentation className="h-4 w-4" />
                <span>Presenter Mode</span>
              </Link>
              <Link
                to="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl border border-[#D6D0C4] py-3 text-xs font-semibold dark:border-[#3A3732]"
              >
                <Info className="h-4 w-4" />
                <span>Real vs Seeded</span>
              </Link>
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="col-span-2 flex items-center justify-center gap-2 rounded-xl border border-[#D6D0C4] py-3 text-sm font-semibold dark:border-[#3A3732]"
              >
                <Home className="h-4 w-4" />
                <span>{t('navLanding', language)}</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      <AuthOtpModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}
