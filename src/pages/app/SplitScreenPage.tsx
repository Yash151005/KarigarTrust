import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Radio,
  ShieldCheck,
  Smartphone,
  Store,
} from 'lucide-react';
import { StatusText } from '../../components/StatusText';
import { SHOP_CITY, SHOP_NAME } from '../../data/seedData';
import { shortHash } from '../../engine/crypto';
import {
  calculateKarigarBalance,
  computeFineMg,
  DEFAULT_GHAT_PCT_BY_CATEGORY,
  fineMgToInr,
  formatINR,
  mgToGramsStr,
} from '../../engine/math';
import { createSimulatedScalePhoto } from '../../engine/scalePhoto';
import { DesignCategory } from '../../engine/types';
import {
  checkRateLimit,
  parseStrictGramsToIntMg,
  parseStrictPurityPpt,
} from '../../engine/validation';
import { CATEGORY_LABELS, pickText, t } from '../../i18n/translations';
import { listenStateSync } from '../../services/storageAdapter';
import { buildWhatsAppConfirmLink } from '../../services/whatsapp';
import { useLedgerStore } from '../../store/useLedgerStore';

export function SplitScreenPage() {
  const {
    language,
    karigars,
    orders,
    entries,
    goldRate22k,
    createIssue,
    counterSignEntry,
    contestEntry,
  } = useLedgerStore();

  const [karigarId, setKarigarId] = useState(karigars[0]?.id || 'kar-ramesh');
  const [weightStr, setWeightStr] = useState('25.000');
  const [purityStr, setPurityStr] = useState('916');
  const [category, setCategory] = useState<DesignCategory>('chain');
  const [occasion, setOccasion] = useState('Diwali Live Demo');
  const [scalePhotoUrl, setScalePhotoUrl] = useState<string | undefined>(undefined);
  const [issueError, setIssueError] = useState<string | null>(null);
  const [lastIssuedId, setLastIssuedId] = useState<string | null>(null);
  const [syncPulse, setSyncPulse] = useState<string>('Ready (BroadcastChannel + LocalStorage active)');
  const [karigarViewShop, setKarigarViewShop] = useState<'primary' | 'second'>('primary');

  useEffect(() => {
    const unsub = listenStateSync((ev) => {
      setSyncPulse(`Synced "${ev.action}" across tabs at ${ev.timestamp.slice(11, 19)}`);
    });
    return unsub;
  }, []);

  const selectedKarigar = karigars.find((k) => k.id === karigarId) || karigars[0];
  const karigarBalance = calculateKarigarBalance(
    entries,
    selectedKarigar.id,
    new Date('2026-10-28T12:00:00Z')
  );

  const parsedWeight = parseStrictGramsToIntMg(weightStr);
  const parsedPurity = parseStrictPurityPpt(purityStr);
  const previewFineMg =
    parsedWeight.ok && parsedPurity.ok
      ? computeFineMg(parsedWeight.mg, parsedPurity.ppt)
      : 0;

  const pendingForKarigar = entries.filter(
    (e) => e.karigarId === selectedKarigar.id && e.status === 'AWAITING_COUNTERSIGN'
  );
  const allPending = entries.filter((e) => e.status === 'AWAITING_COUNTERSIGN');
  const visibleKarigarPending =
    pendingForKarigar.length > 0 ? pendingForKarigar : allPending;

  const handleQuickIssue = (e: React.FormEvent) => {
    e.preventDefault();
    setIssueError(null);

    const rl = checkRateLimit('split_create_issue', 12, 60_000);
    if (!rl.allowed) {
      setIssueError(`Rate limit: wait ${rl.retryAfterSec}s before creating another entry.`);
      return;
    }
    if (!parsedWeight.ok) {
      setIssueError(parsedWeight.error);
      return;
    }
    if (!parsedPurity.ok) {
      setIssueError(parsedPurity.error);
      return;
    }

    const photo =
      scalePhotoUrl ||
      createSimulatedScalePhoto(parsedWeight.mg, parsedPurity.ppt, 'SPLIT-SCREEN LIVE SCALE');

    const res = createIssue({
      karigarId: selectedKarigar.id,
      weightMg: parsedWeight.mg,
      purityPpt: parsedPurity.ppt,
      category,
      occasion,
      dueDate: '2026-11-01',
      labourRateInr: 420,
      labourBasis: 'per_gram',
      pieceCount: 1,
      agreedGhatPct: DEFAULT_GHAT_PCT_BY_CATEGORY[category],
      notes: `Split-screen live issue (${mgToGramsStr(parsedWeight.mg)} @ ${parsedPurity.ppt} touch)`,
      scalePhotoUrl: photo,
    });
    setLastIssuedId(res.entryId);
    setSyncPulse(`Jeweller issued ${res.entryId} → Karigar phone updated instantaneously (offline BroadcastChannel)`);
  };

  const lastIssuedEntry = lastIssuedId
    ? entries.find((e) => e.id === lastIssuedId)
    : visibleKarigarPending[0];

  const waShare =
    lastIssuedEntry && selectedKarigar
      ? buildWhatsAppConfirmLink({
          phone: selectedKarigar.phone,
          karigarName: selectedKarigar.name,
          karigarNameDevanagari: selectedKarigar.nameDevanagari,
          weightMg: lastIssuedEntry.weight_mg,
          purityPpt: lastIssuedEntry.purity_ppt,
          categoryLabel: pickText(CATEGORY_LABELS[category], language),
          entryId: lastIssuedEntry.id,
          lang: language,
        })
      : null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <div>
          <p className="text-xs font-mono text-[#15613B] dark:text-[#4ADE80] flex items-center gap-1.5">
            <Radio className="h-3.5 w-3.5" />
            <span>OFFLINE TWO-DEVICE SIMULATION · ZERO INTERNET REQUIRED</span>
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold mt-1">
            Split Screen: Jeweller Counter ↔ Karigar Phone
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Issue gold on the left, confirm on the right, and watch the shared fine balance and SHA-256 chain update live via BroadcastChannel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/app/confirm"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D6D0C4] bg-white px-3 text-xs font-semibold hover:bg-[#F2EFE8] dark:border-[#3A3732] dark:bg-[#1A1917]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open Karigar in 2nd Tab</span>
          </a>
        </div>
      </div>

      {/* Live Sync Banner */}
      <div className="rounded-xl border border-[#C9A227]/40 bg-[#FCF9F0] px-4 py-2.5 text-xs font-mono text-[#78350F] dark:border-[#C9A227]/30 dark:bg-[#1E1B12] dark:text-[#FDE68A] flex flex-wrap items-center justify-between gap-2">
        <span>SYNC BUS: {syncPulse}</span>
        <span>Balanced integer mg · Append-only SHA-256</span>
      </div>

      {/* Side-by-Side Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANE: JEWELLER COUNTER (7 cols) */}
        <section className="lg:col-span-7 rounded-2xl border border-[#D6D0C4] bg-white p-5 space-y-5 dark:border-[#2A2825] dark:bg-[#1A1917]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFECE4] dark:border-[#262420]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#181715] text-[#C9A227] dark:bg-[#C9A227] dark:text-[#181715]">
                <Store className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-semibold">Jeweller Counter</h2>
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  {SHOP_NAME} · {SHOP_CITY}
                </p>
              </div>
            </div>
            <span className="text-[11px] font-mono font-semibold text-[#8A6608] dark:text-[#E7C65E]">
              DEVICE 1 · COUNTER DESK
            </span>
          </div>

          {/* Live Karigar Balance Summary */}
          <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311] grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
            <div>
              <span className="block text-[#57534E] dark:text-[#A8A29E]">Karigar</span>
              <strong className="font-sans text-sm">{selectedKarigar.name}</strong>
            </div>
            <div>
              <span className="block text-[#57534E] dark:text-[#A8A29E]">Confirmed Balance</span>
              <strong className="text-sm text-[#15613B] dark:text-[#4ADE80]">
                {mgToGramsStr(karigarBalance.balanceFineMg)}
              </strong>
            </div>
            <div>
              <span className="block text-[#57534E] dark:text-[#A8A29E]">Unconfirmed Held</span>
              <strong className="text-sm text-[#A15C07] dark:text-[#FBBF24]">
                {karigarBalance.unconfirmedCount} pending
              </strong>
            </div>
          </div>

          <form onSubmit={handleQuickIssue} className="space-y-4">
            {issueError && (
              <div role="alert" className="rounded-lg border border-[#B91C1C]/40 bg-[#FEF2F2] p-3 text-xs font-semibold text-[#B91C1C]">
                {issueError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="split-karigar" className="block text-xs font-semibold mb-1">
                  Karigar
                </label>
                <select
                  id="split-karigar"
                  value={karigarId}
                  onChange={(e) => setKarigarId(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
                >
                  {karigars.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.name} ({k.nameDevanagari})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="split-cat" className="block text-xs font-semibold mb-1">
                  Design Category
                </label>
                <select
                  id="split-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as DesignCategory)}
                  className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
                >
                  {(Object.keys(CATEGORY_LABELS) as DesignCategory[]).map((c) => (
                    <option key={c} value={c}>
                      {pickText(CATEGORY_LABELS[c], language)} ({DEFAULT_GHAT_PCT_BY_CATEGORY[c]}% ghat)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="split-wt" className="block text-xs font-semibold mb-1">
                  Weight (g, 3 dec.)
                </label>
                <input
                  id="split-wt"
                  type="text"
                  inputMode="decimal"
                  value={weightStr}
                  onChange={(e) => setWeightStr(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold tabular-nums dark:border-[#3A3732] dark:bg-[#121110]"
                />
              </div>
              <div>
                <label htmlFor="split-ppt" className="block text-xs font-semibold mb-1">
                  Touch (ppt)
                </label>
                <input
                  id="split-ppt"
                  type="text"
                  inputMode="numeric"
                  value={purityStr}
                  onChange={(e) => setPurityStr(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label htmlFor="split-occ" className="block text-xs font-semibold mb-1">
                  Occasion
                </label>
                <input
                  id="split-occ"
                  type="text"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-xs font-mono dark:border-[#2A2825] dark:bg-[#121110]">
              <span>
                Fine Gold: <strong>{mgToGramsStr(previewFineMg)}</strong> ({previewFineMg} mg)
              </span>
              <span className="text-[#8A6608] dark:text-[#E7C65E] font-semibold">
                ≈ {formatINR(fineMgToInr(previewFineMg, goldRate22k))}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (parsedWeight.ok && parsedPurity.ok) {
                    setScalePhotoUrl(
                      createSimulatedScalePhoto(
                        parsedWeight.mg,
                        parsedPurity.ppt,
                        'COUNTER SCALE PHOTO'
                      )
                    );
                  }
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#C9A227] px-3.5 text-xs font-semibold text-[#8A6608] dark:text-[#E7C65E] cursor-pointer"
              >
                <Camera className="h-4 w-4" />
                <span>Snap Scale Photo</span>
              </button>

              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-[#181715] px-5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2E2C28] dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
              >
                Issue Gold → Push Live to Karigar Phone
              </button>
            </div>
          </form>

          {/* Zero-Paid-API WhatsApp Deep Link */}
          {waShare && lastIssuedEntry && (
            <div className="rounded-xl border border-[#15613B]/40 bg-[#ECFDF5] p-4 dark:bg-[#0D2818] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#14532D] dark:text-[#86EFAC] flex items-center gap-1.5">
                  <MessageSquare className="h-4 w-4" />
                  Zero-API WhatsApp Link Ready ({lastIssuedEntry.id})
                </span>
                <a
                  href={waShare.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#15613B] px-3.5 text-xs font-semibold text-white hover:bg-[#114E2F]"
                >
                  <span>Share via wa.me</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <p className="text-xs text-[#166534] dark:text-[#BBF7D0] whitespace-pre-line font-sans leading-relaxed">
                {waShare.message}
              </p>
            </div>
          )}
        </section>

        {/* RIGHT PANE: KARIGAR ANDROID PHONE FRAME (5 cols) */}
        <section className="lg:col-span-5 rounded-3xl border-4 border-[#181715] bg-[#FAF8F4] p-4 shadow-xl dark:border-[#3A3732] dark:bg-[#151412] space-y-4">
          {/* Phone Status Bar */}
          <div className="flex items-center justify-between pb-2.5 border-b border-[#E5DFD3] dark:border-[#262420]">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-[#15613B] dark:text-[#4ADE80]" />
              <div>
                <p className="text-xs font-bold">
                  {selectedKarigar.name} ({selectedKarigar.nameDevanagari})
                </p>
                <p className="text-[11px] font-mono text-[#57534E] dark:text-[#A8A29E]">
                  {selectedKarigar.phone} · Mobile Browser (No Install)
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold text-[#15613B] dark:text-[#4ADE80]">
              DEVICE 2
            </span>
          </div>

          {/* Multi-Tenant Shop Selector on Karigar's Own Phone */}
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setKarigarViewShop('primary')}
              className={`flex-1 min-h-[36px] rounded-lg border px-2.5 font-semibold cursor-pointer ${
                karigarViewShop === 'primary'
                  ? 'border-[#C9A227] bg-[#181715] text-white dark:bg-[#C9A227] dark:text-[#181715]'
                  : 'border-[#D6D0C4] bg-white dark:border-[#2A2825] dark:bg-[#1A1917]'
              }`}
            >
              {SHOP_NAME.split(' ')[0]} (Active)
            </button>
            <button
              type="button"
              onClick={() => setKarigarViewShop('second')}
              className={`flex-1 min-h-[36px] rounded-lg border px-2.5 font-semibold cursor-pointer ${
                karigarViewShop === 'second'
                  ? 'border-[#C9A227] bg-[#181715] text-white dark:bg-[#C9A227] dark:text-[#181715]'
                  : 'border-[#D6D0C4] bg-white dark:border-[#2A2825] dark:bg-[#1A1917]'
              }`}
            >
              Gadgil Saraf (2nd Shop)
            </button>
          </div>

          {karigarViewShop === 'second' ? (
            <div className="rounded-xl border border-[#D6D0C4] bg-white p-4 dark:border-[#2A2825] dark:bg-[#1A1917] space-y-2 text-xs">
              <p className="font-semibold flex items-center gap-1.5 text-[#15613B] dark:text-[#4ADE80]">
                <ShieldCheck className="h-4 w-4" />
                Multi-Tenant Privacy Demo
              </p>
              <p className="text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                {selectedKarigar.name} can hold balances with multiple sarafa shops in one personal login. Deshpande Jewellers cannot see his Gadgil Saraf balance (0.000 g active) unless {selectedKarigar.name.split(' ')[0]} explicitly grants consent in <code className="font-mono">trust_consents</code>.
              </p>
            </div>
          ) : visibleKarigarPending.length === 0 ? (
            <div className="rounded-2xl border border-[#E5DFD3] bg-white p-6 text-center dark:border-[#262420] dark:bg-[#1A1917]">
              <ShieldCheck className="mx-auto h-9 w-9 text-[#15613B] dark:text-[#4ADE80]" />
              <p className="mt-2 font-serif text-base font-semibold">
                All entries counter-signed!
              </p>
              <p className="mt-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
                Issue a gold lot on the left panel to see it pop up here instantly.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleKarigarPending.slice(0, 2).map((entry) => {
                const k = karigars.find((item) => item.id === entry.karigarId);
                const ord = orders.find((o) => o.id === entry.orderId);
                return (
                  <div
                    key={entry.id}
                    className="rounded-2xl border-2 border-[#C9A227] bg-white overflow-hidden dark:bg-[#1A1917]"
                  >
                    <div className="bg-[#0B4F3B] px-3.5 py-2.5 text-white flex items-center justify-between text-xs">
                      <span className="font-semibold">WhatsApp OTP · {entry.id}</span>
                      <StatusText status={entry.status} lang={language} />
                    </div>
                    <div className="p-3.5 space-y-3">
                      <p className="font-serif text-base font-semibold leading-snug">
                        {language === 'hi'
                          ? `${k?.nameDevanagari} जी, आपको ${mgToGramsStr(entry.weight_mg)} (${entry.purity_ppt}) मिला है। सही है?`
                          : language === 'mr'
                            ? `${k?.nameDevanagari} जी, तुम्हाला ${mgToGramsStr(entry.weight_mg)} (${entry.purity_ppt}) मिळाले. बरोबर आहे का?`
                            : `${k?.name.split(' ')[0]} ji, aapko ${mgToGramsStr(entry.weight_mg)} (${entry.purity_ppt} touch) mila hai. Sahi hai?`}
                      </p>

                      <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F6F3EC] p-2.5 text-xs font-mono dark:bg-[#121110]">
                        <div>
                          <span className="block text-[10px] text-[#57534E] dark:text-[#A8A29E]">
                            Fine Gold
                          </span>
                          <strong>{mgToGramsStr(entry.fine_mg)}</strong>
                        </div>
                        <div>
                          <span className="block text-[10px] text-[#57534E] dark:text-[#A8A29E]">
                            Order / Hash
                          </span>
                          <strong>
                            {ord?.code || entry.orderId} · {shortHash(entry.hash).slice(0, 8)}
                          </strong>
                        </div>
                      </div>

                      {entry.scalePhotoUrl && (
                        <img
                          src={entry.scalePhotoUrl}
                          alt="Scale display proof"
                          className="w-full h-24 object-cover rounded-lg border border-[#D6D0C4] dark:border-[#2E2C28]"
                        />
                      )}

                      <div className="grid grid-cols-1 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            counterSignEntry(entry.id, 'karigar');
                            setSyncPulse(
                              `Karigar counter-signed ${entry.id} → Jeweller balance updated live!`
                            );
                          }}
                          className="min-h-[48px] w-full rounded-xl bg-[#15613B] px-4 text-sm font-bold text-white hover:bg-[#114E2F] flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <CheckCircle2 className="h-5 w-5" />
                          <span>{t('yesCorrectBtn', language)}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            contestEntry(
                              entry.id,
                              'weight',
                              'Flagged from Karigar phone during live split-screen demo'
                            );
                            setSyncPulse(
                              `Karigar contested ${entry.id} → Entry held out of balance & dispute created!`
                            );
                          }}
                          className="min-h-[44px] w-full rounded-xl border-2 border-[#B91C1C] text-xs font-bold text-[#B91C1C] hover:bg-[#FEF2F2] dark:text-[#F87171] dark:border-[#F87171] flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <AlertTriangle className="h-4 w-4" />
                          <span>{t('wrongCheckBtn', language)}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Confirmed Balance Footer on Phone */}
          <div className="rounded-xl bg-[#181715] text-[#FAF8F4] p-3.5 flex items-center justify-between text-xs font-mono">
            <span>My Confirmed Fine Balance</span>
            <strong className="text-sm text-[#E7C65E]">
              {mgToGramsStr(karigarBalance.balanceFineMg)}
            </strong>
          </div>
        </section>
      </div>
    </div>
  );
}
