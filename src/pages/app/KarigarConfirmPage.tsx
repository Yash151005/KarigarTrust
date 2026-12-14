import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { StatusText } from '../../components/StatusText';
import { shortHash } from '../../engine/crypto';
import { mgToGramsStr } from '../../engine/math';
import { ContestReason } from '../../engine/types';
import { checkRateLimit, RolePermissions } from '../../engine/validation';
import {
  CATEGORY_LABELS,
  CONTEST_REASON_LABELS,
  pickText,
  t,
} from '../../i18n/translations';
import { buildWhatsAppConfirmLink } from '../../services/whatsapp';
import { useLedgerStore } from '../../store/useLedgerStore';

export function KarigarConfirmPage() {
  const [searchParams] = useSearchParams();
  const deepLinkedEntryId = searchParams.get('entry');
  const {
    language,
    role,
    karigars,
    orders,
    entries,
    counterSignEntry,
    contestEntry,
  } = useLedgerStore();

  const [otpVerifiedMap, setOtpVerifiedMap] = useState<Record<string, boolean>>({});
  const [contestingId, setContestingId] = useState<string | null>(null);
  const [contestReason, setContestReason] = useState<ContestReason>('weight');
  const [contestNote, setContestNote] = useState('');
  const [recentAction, setRecentAction] = useState<string | null>(null);
  const isReadOnly = RolePermissions.isReadOnly(role);

  useEffect(() => {
    if (deepLinkedEntryId) {
      setOtpVerifiedMap((prev) => ({ ...prev, [deepLinkedEntryId]: true }));
    }
  }, [deepLinkedEntryId]);

  const pendingEntries = entries.filter((e) => e.status === 'AWAITING_COUNTERSIGN');
  const recentConfirmed = entries
    .filter((e) => e.status === 'COUNTERSIGNED' || e.status === 'CONTESTED')
    .slice(-5)
    .reverse();

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
          {t('karigarConfirmTitle', language)}
        </h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
          {t('nothingFinalNote', language)} No app install, no password — one-tap OTP link on WhatsApp.
        </p>
      </div>

      {recentAction && (
        <div
          role="status"
          className="rounded-xl border border-[#15613B]/40 bg-[#ECFDF5] p-4 text-sm font-medium text-[#14532D] dark:bg-[#0D2818] dark:text-[#86EFAC] flex items-center gap-2.5"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{recentAction}</span>
        </div>
      )}

      {pendingEntries.length === 0 ? (
        <div className="rounded-2xl border border-[#E5DFD3] bg-white p-8 text-center dark:border-[#262420] dark:bg-[#1A1917]">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#15613B] dark:text-[#4ADE80]" />
          <h2 className="mt-3 font-serif text-xl font-semibold">
            {language === 'en'
              ? 'All entries confirmed'
              : language === 'hi'
                ? 'सभी एंट्री की पुष्टि हो चुकी है'
                : 'सर्व नोंदींना संमती मिळाली आहे'}
          </h2>
          <p className="mt-1 text-sm text-[#57534E] dark:text-[#A8A29E]">
            Issue a new gold lot to see the WhatsApp OTP confirmation card in action.
          </p>
          <Link
            to="/app/issue"
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#181715] px-5 text-xs font-semibold text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715]"
          >
            + {t('navIssue', language)}
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {pendingEntries.map((entry) => {
            const karigar = karigars.find((k) => k.id === entry.karigarId);
            const order = orders.find((o) => o.id === entry.orderId);
            const otpOpen = Boolean(otpVerifiedMap[entry.id]);
            const karatLabel =
              entry.purity_ppt === 916
                ? '22K (916)'
                : entry.purity_ppt === 999
                  ? '24K (999)'
                  : entry.purity_ppt === 750
                    ? '18K (750)'
                    : `${entry.purity_ppt} touch`;
            const catLabel = order
              ? pickText(CATEGORY_LABELS[order.category], language)
              : 'job-work';
            const firstName = karigar?.name.split(' ')[0] || 'Karigar';
            const firstNameDev = karigar?.nameDevanagari.split(' ')[0] || firstName;

            const promptCardText =
              language === 'hi'
                ? `${firstNameDev} जी, आपको ${mgToGramsStr(entry.weight_mg)}, ${karatLabel}, ${catLabel} के लिए मिला है। सही है?`
                : language === 'mr'
                  ? `${firstNameDev} जी, तुम्हाला ${mgToGramsStr(entry.weight_mg)}, ${karatLabel}, ${catLabel} साठी मिळाले आहे. बरोबर आहे का?`
                  : `${firstName} ji, aapko ${mgToGramsStr(entry.weight_mg)}, ${karatLabel}, ${catLabel} ke liye mila hai. Sahi hai?`;

            return (
              <div
                key={entry.id}
                className="rounded-2xl border border-[#D6D0C4] bg-white overflow-hidden dark:border-[#2A2825] dark:bg-[#1A1917]"
              >
                {/* Step A: Simulated WhatsApp Message + OTP Link */}
                <div className="bg-[#0B4F3B] text-white p-4">
                  <div className="flex items-center justify-between text-xs opacity-90">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <MessageSquare className="h-3.5 w-3.5" />
                      WhatsApp · KarigarTrust Official Link
                    </span>
                    <span className="font-mono">{karigar?.phone}</span>
                  </div>
                  {(() => {
                    const waLink = karigar
                      ? buildWhatsAppConfirmLink({
                          phone: karigar.phone,
                          karigarName: karigar.name,
                          karigarNameDevanagari: karigar.nameDevanagari,
                          weightMg: entry.weight_mg,
                          purityPpt: entry.purity_ppt,
                          categoryLabel: catLabel,
                          entryId: entry.id,
                          lang: language,
                        })
                      : null;
                    return (
                      <>
                        <div className="mt-2.5 rounded-xl bg-white/10 p-3 text-sm leading-relaxed">
                          <p>{promptCardText}</p>
                          <p className="mt-1.5 font-mono text-xs text-[#A7F3D0] break-all">
                            OTP: 4829 · {waLink?.confirmPageUrl || `/app/confirm?entry=${entry.id}`}
                          </p>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {!otpOpen && (
                            <button
                              type="button"
                              onClick={() =>
                                setOtpVerifiedMap((prev) => ({ ...prev, [entry.id]: true }))
                              }
                              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#C9A227] px-4 text-xs font-bold text-[#181715] hover:bg-[#D4AF37] cursor-pointer"
                            >
                              <KeyRound className="h-4 w-4" />
                              <span>Open OTP Link (Simulated 4829 — No Password)</span>
                            </button>
                          )}
                          {waLink && (
                            <a
                              href={waLink.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20"
                            >
                              <span>Send via WhatsApp (wa.me)</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>

                {/* Step B: Large Low-Literacy Friendly Confirmation Card */}
                {otpOpen && (
                  <div className="p-5 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                      <span className="font-mono">
                        {entry.id} · {order?.code}
                      </span>
                      <StatusText status={entry.status} lang={language} />
                    </div>

                    <p className="font-serif text-xl sm:text-2xl font-semibold leading-snug">
                      {promptCardText}
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-[#F6F3EC] p-3.5 dark:bg-[#141311]">
                      <div>
                        <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">Gross Weight</p>
                        <p className="font-mono text-base font-bold tabular-nums">
                          {mgToGramsStr(entry.weight_mg)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">Touch</p>
                        <p className="font-mono text-base font-bold">{karatLabel}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">Fine Gold</p>
                        <p className="font-mono text-base font-bold tabular-nums text-[#8A6608] dark:text-[#E7C65E]">
                          {mgToGramsStr(entry.fine_mg)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E]">Agreed Ghat</p>
                        <p className="font-mono text-base font-bold">
                          {order?.agreedGhatPct ?? 1.0}%
                        </p>
                      </div>
                    </div>

                    {entry.scalePhotoUrl && (
                      <div className="max-w-sm overflow-hidden rounded-xl border border-[#D6D0C4] dark:border-[#3A3732]">
                        <img
                          src={entry.scalePhotoUrl}
                          alt="Scale reading photo"
                          className="w-full h-auto block"
                        />
                      </div>
                    )}

                    {/* Giant Accessible Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <button
                        type="button"
                        disabled={isReadOnly}
                        onClick={() => {
                          const rl = checkRateLimit('karigar_countersign', 15, 60_000);
                          if (!rl.allowed) {
                            setRecentAction(`Rate limit active — wait ${rl.retryAfterSec}s.`);
                            return;
                          }
                          counterSignEntry(entry.id, 'karigar');
                          setRecentAction(
                            `${entry.id} counter-signed by ${karigar?.name}! Fine gold (${mgToGramsStr(entry.fine_mg)}) is now live in the shared ledger.`
                          );
                        }}
                        className="min-h-[56px] rounded-xl bg-[#15613B] px-5 py-3 text-base font-bold text-white hover:bg-[#114E2F] disabled:opacity-40 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <CheckCircle2 className="h-5 w-5 shrink-0" />
                        <span>{t('yesCorrectBtn', language)}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isReadOnly}
                        onClick={() =>
                          setContestingId(contestingId === entry.id ? null : entry.id)
                        }
                        className="min-h-[56px] rounded-xl border-2 border-[#B91C1C] bg-white px-5 py-3 text-base font-bold text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-40 dark:bg-[#1A1917] dark:text-[#F87171] dark:border-[#F87171] flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <AlertTriangle className="h-5 w-5 shrink-0" />
                        <span>{t('wrongCheckBtn', language)}</span>
                      </button>
                    </div>

                    {/* Contest Reason Picker */}
                    {contestingId === entry.id && (
                      <div className="rounded-xl border border-[#B91C1C]/40 bg-[#FEF2F2] p-4 dark:bg-[#2A1515] space-y-3">
                        <p className="text-sm font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                          What needs to be checked again? (No blame — entry pauses until resolved)
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {(['weight', 'purity', 'design', 'date'] as ContestReason[]).map(
                            (r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setContestReason(r)}
                                className={`min-h-[44px] rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                                  contestReason === r
                                    ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                                    : 'border-[#D6D0C4] bg-white text-[#181715] dark:border-[#3A3732] dark:bg-[#1A1917] dark:text-[#F5F2EB]'
                                }`}
                              >
                                {pickText(CONTEST_REASON_LABELS[r], language)}
                              </button>
                            )
                          )}
                        </div>
                        <input
                          type="text"
                          value={contestNote}
                          onChange={(e) => setContestNote(e.target.value)}
                          placeholder="Optional note (e.g., my bench scale showed 19.800 g)"
                          className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-white px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            contestEntry(entry.id, contestReason, contestNote);
                            setContestingId(null);
                            setContestNote('');
                            setRecentAction(
                              `${entry.id} moved to CONTESTED (${contestReason}). Both sides can review it on the Disputes page.`
                            );
                          }}
                          className="min-h-[44px] w-full rounded-lg bg-[#B91C1C] text-xs font-bold text-white hover:bg-[#991B1B] cursor-pointer"
                        >
                          Submit & Hold Entry as Contested
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Recent Verified / Contested Log */}
      <section className="rounded-xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917]">
        <h2 className="font-serif text-base font-semibold mb-3">
          Recent Ledger Confirmations
        </h2>
        <div className="divide-y divide-[#EFECE4] dark:divide-[#262420]">
          {recentConfirmed.map((e) => {
            const k = karigars.find((item) => item.id === e.karigarId);
            return (
              <div
                key={e.id}
                className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono font-semibold">{e.id}</span> ·{' '}
                  <span className="font-medium">{k?.name}</span> ·{' '}
                  <span className="font-mono">{mgToGramsStr(e.weight_mg)}</span> ({e.purity_ppt})
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[#57534E] dark:text-[#A8A29E]">
                    {shortHash(e.hash)}
                  </span>
                  <StatusText status={e.status} lang={language} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
