import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { QrCodeBox } from '../../components/QrCodeBox';
import { computeStatementHashSync, shortHash } from '../../engine/crypto';
import {
  computeKarigarTrustComponents,
  mgToGramsStr,
} from '../../engine/math';
import {
  CATEGORY_LABELS,
  ENTRY_TYPE_LABELS,
  pickText,
  t,
} from '../../i18n/translations';
import { useLedgerStore } from '../../store/useLedgerStore';

export function TrustProfilePage() {
  const [searchParams] = useSearchParams();
  const {
    language,
    role,
    karigars,
    entries,
    settlements,
    toggleTrustSharing,
    addTrustViewer,
  } = useLedgerStore();

  const initialId = searchParams.get('karigar') || karigars[0]?.id || 'kar-ramesh';
  const [selectedKarigarId, setSelectedKarigarId] = useState(initialId);
  const [newViewer, setNewViewer] = useState('');
  const [copied, setCopied] = useState(false);

  const karigar =
    karigars.find((k) => k.id === selectedKarigarId) || karigars[0];
  const trust = computeKarigarTrustComponents(karigar, entries, settlements);
  const backingEntries = entries.filter((e) =>
    trust.backingEntryIds.includes(e.id)
  );
  const profileHash = computeStatementHashSync(
    backingEntries.map((e) => e.hash)
  );
  const shareUrl = `${window.location.origin}/verify?hash=${profileHash}&type=trust`;

  const canViewDetails = role === 'karigar' || karigar.trustSharingEnabled;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
            {t('trustTitle', language)}
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            {t('noOpaqueScoreNote', language)}
          </p>
        </div>

        {/* Select Karigar */}
        <div className="flex flex-wrap gap-1.5">
          {karigars.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setSelectedKarigarId(k.id)}
              className={`min-h-[40px] rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                k.id === karigar.id
                  ? 'border-[#C9A227] bg-[#181715] text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715]'
                  : 'border-[#D6D0C4] bg-white text-[#44403C] dark:border-[#2A2825] dark:bg-[#1A1917] dark:text-[#D6D3D1]'
              }`}
            >
              {language === 'en' ? k.name.split(' ')[0] : k.nameDevanagari.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Karigar-Owned DPDP Consent Control Card */}
      <section className="rounded-2xl border border-[#C9A227]/60 bg-[#FCF9F0] p-5 dark:border-[#C9A227]/40 dark:bg-[#1E1C15]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#8A6608] dark:text-[#E7C65E]">
              <Lock className="h-4 w-4" />
              <span>{t('trustConsentTitle', language)}</span>
            </div>
            <p className="text-sm font-semibold">
              {karigar.name} ({karigar.nameDevanagari}) owns this portable record.
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
              {karigar.trustSharingEnabled
                ? 'Sharing is ON — authorised shops and lenders can verify work history via QR/link.'
                : 'Sharing is PAUSED — external viewers cannot see component history until the karigar turns consent back ON.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => toggleTrustSharing(karigar.id)}
            aria-pressed={karigar.trustSharingEnabled}
            className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold whitespace-nowrap cursor-pointer ${
              karigar.trustSharingEnabled
                ? 'bg-[#15613B] text-white hover:bg-[#114E2F]'
                : 'bg-[#181715] text-white hover:bg-[#2E2C28] dark:bg-[#2E2C28]'
            }`}
          >
            {karigar.trustSharingEnabled ? (
              <>
                <Eye className="h-4 w-4" /> Sharing ON (Pause)
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4" /> Sharing OFF (Enable)
              </>
            )}
          </button>
        </div>

        {/* Authorised recipients list */}
        <div className="mt-4 pt-3 border-t border-[#E5DFD3] dark:border-[#2E2C28] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            <span className="text-[#57534E] dark:text-[#A8A29E]">Shared with: </span>
            {karigar.trustSharedWith.length === 0 ? (
              <span className="font-medium">Nobody yet (Private)</span>
            ) : (
              <span className="font-semibold">
                {karigar.trustSharedWith.join(' · ')}
              </span>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newViewer.trim()) return;
              addTrustViewer(karigar.id, newViewer);
              setNewViewer('');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={newViewer}
              onChange={(e) => setNewViewer(e.target.value)}
              placeholder="Grant access to shop / co-op bank"
              className="min-h-[38px] rounded-lg border border-[#D6D0C4] bg-white px-3 text-xs dark:border-[#3A3732] dark:bg-[#121110]"
            />
            <button
              type="submit"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#181715] px-3 text-xs font-semibold text-white dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>
        </div>
      </section>

      {!canViewDetails ? (
        <div className="rounded-2xl border border-[#D6D0C4] bg-white p-8 text-center dark:border-[#262420] dark:bg-[#1A1917]">
          <EyeOff className="mx-auto h-10 w-10 text-[#57534E]" />
          <h2 className="mt-3 font-serif text-xl font-semibold">
            Profile Restricted by Karigar Consent
          </h2>
          <p className="mt-1 text-sm text-[#57534E] dark:text-[#A8A29E] max-w-md mx-auto">
            {karigar.name} has paused external trust sharing. Switch to the Karigar role or toggle consent above to preview the portable card.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left 2 Columns: Transparent Components (NEVER one opaque score) */}
          <div className="lg:col-span-2 space-y-5">
            <section className="rounded-2xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917]">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-4 border-b border-[#EFECE4] dark:border-[#262420]">
                <div>
                  <h2 className="font-serif text-xl font-semibold">
                    {karigar.name} ({karigar.nameDevanagari})
                  </h2>
                  <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                    {karigar.city} · Specialties:{' '}
                    {karigar.specialties
                      .map((c) => pickText(CATEGORY_LABELS[c], language))
                      .join(', ')}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15613B] dark:text-[#4ADE80]">
                  <Award className="h-4 w-4" />
                  <span>Component-Verified History</span>
                </span>
              </div>

              {!trust.hasHistory ? (
                <div className="py-8 text-center text-sm text-[#57534E] dark:text-[#A8A29E]">
                  No completed counter-signed history yet — {karigar.name} is on a trial order. Once entries are counter-signed and settled, every metric populates automatically.
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                      On-Time Delivery Rate
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                      {trust.onTimeRatePct !== null ? `${trust.onTimeRatePct}%` : '—'}
                    </p>
                    <p className="text-xs font-mono text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                      {trust.onTimeCompleted} on-time out of {trust.totalCompleted} completed orders
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                      Average Ghat vs Agreed
                    </p>
                    <p
                      className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                        (trust.avgGhatVsAgreedPct ?? 0) <= 0
                          ? 'text-[#15613B] dark:text-[#4ADE80]'
                          : 'text-[#A15C07] dark:text-[#FBBF24]'
                      }`}
                    >
                      {trust.avgGhatVsAgreedPct !== null
                        ? `${trust.avgGhatVsAgreedPct > 0 ? '+' : ''}${trust.avgGhatVsAgreedPct}%`
                        : '—'}
                    </p>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                      Negative means karigar saved gold below agreed wastage
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                      Clean Counter-Signed Settlements
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                      {trust.cleanSettlementsCount}
                    </p>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                      {trust.contestedEntriesCount} open contested entries
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311]">
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                      Average Majoori Payment Delay Received
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
                      {trust.avgPaymentDelayReceivedDays} days
                    </p>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                      Two-sided fairness: tracks how promptly shops pay this karigar
                    </p>
                  </div>
                </div>
              )}

              {/* Years of Relationship per Shop */}
              <div className="mt-5 pt-4 border-t border-[#EFECE4] dark:border-[#262420]">
                <h3 className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E] mb-2">
                  Verified Shop Relationships
                </h3>
                <div className="space-y-1.5">
                  {karigar.relationships.map((rel, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-sm py-1"
                    >
                      <span className="font-medium">
                        {rel.shopName} ({rel.city})
                      </span>
                      <span className="font-mono text-xs font-semibold">
                        {rel.years > 0 ? `${rel.years} years` : 'New trial'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Backing Counter-Signed Entries */}
            <section className="rounded-2xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917]">
              <h3 className="font-serif text-base font-semibold mb-3">
                Underlying Counter-Signed Entries ({backingEntries.length})
              </h3>
              {backingEntries.length === 0 ? (
                <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                  No counter-signed entries in the current ledger yet.
                </p>
              ) : (
                <div className="divide-y divide-[#EFECE4] dark:divide-[#262420]">
                  {backingEntries.map((e) => (
                    <div
                      key={e.id}
                      className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold">{e.id}</span> ·{' '}
                        <span>{pickText(ENTRY_TYPE_LABELS[e.type], language)}</span> ·{' '}
                        <span className="font-mono">
                          {mgToGramsStr(e.weight_mg)} ({e.purity_ppt})
                        </span>
                      </div>
                      <span className="font-mono text-[#15613B] dark:text-[#4ADE80]">
                        {shortHash(e.hash)} ✓
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Portable Shareable QR Card */}
          <aside className="rounded-2xl border border-[#D6D0C4] bg-white p-5 flex flex-col items-center text-center space-y-4 h-fit dark:border-[#2A2825] dark:bg-[#1A1917]">
            <ShieldCheck className="h-7 w-7 text-[#C9A227]" />
            <div>
              <h3 className="font-serif text-lg font-semibold">
                Portable Trust QR Card
              </h3>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">
                Show to a new jeweller or co-op lender so they can verify work history without seeing private shop rates.
              </p>
            </div>

            <QrCodeBox value={shareUrl} size={148} label={shortHash(profileHash)} />

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(shareUrl).catch(() => {});
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              }}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#181715] px-4 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2E2C28] dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
            >
              {copied ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Link Copied ✓
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" /> Copy Verification Link
                </>
              )}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
