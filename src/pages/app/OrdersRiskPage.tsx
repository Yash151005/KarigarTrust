import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Send,
  UserCheck,
} from 'lucide-react';
import { assessDeadlineRisk } from '../../engine/math';
import { CATEGORY_LABELS, pickText, t } from '../../i18n/translations';
import { useLedgerStore } from '../../store/useLedgerStore';

export function OrdersRiskPage() {
  const {
    language,
    role,
    karigars,
    orders,
    updateOrderProgress,
    sendOrderNudge,
    approveBackupKarigar,
  } = useLedgerStore();

  const [riskFilter, setRiskFilter] = useState<'ALL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');
  const [nudgeLang, setNudgeLang] = useState<'hi' | 'mr' | 'en'>(
    language === 'mr' ? 'mr' : 'hi'
  );
  const [toast, setToast] = useState<string | null>(null);

  const assessed = orders.map((order) => {
    const karigar = karigars.find((k) => k.id === order.karigarId) || karigars[0];
    const risk = assessDeadlineRisk(order, karigar, karigars);
    return { order, karigar, risk };
  });

  const filtered = assessed.filter(
    (item) => riskFilter === 'ALL' || item.risk.level === riskFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
            {t('navOrders', language)}
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
            Deadline Risk Agent evaluates days left, progress %, and festival history — every nudge or backup needs jeweller approval.
          </p>
        </div>

        {/* Interactive filter control */}
        <div className="flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#F2EFE8] p-1 dark:border-[#2A2825] dark:bg-[#1B1A18]">
          {(['ALL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setRiskFilter(lvl)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                riskFilter === lvl
                  ? 'bg-[#181715] text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715]'
                  : 'text-[#57534E] dark:text-[#A8A29E]'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="rounded-xl border border-[#15613B]/40 bg-[#ECFDF5] p-3.5 text-xs font-semibold text-[#14532D] dark:bg-[#0D2818] dark:text-[#86EFAC] flex items-center gap-2"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E5DFD3] bg-white p-8 text-center text-sm text-[#57534E] dark:border-[#262420] dark:bg-[#1A1917] dark:text-[#A8A29E]">
          {t('emptyEntries', language)}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(({ order, karigar, risk }) => {
            const riskColor =
              risk.level === 'HIGH'
                ? 'text-[#B91C1C] dark:text-[#F87171]'
                : risk.level === 'MEDIUM'
                  ? 'text-[#A15C07] dark:text-[#FBBF24]'
                  : 'text-[#15613B] dark:text-[#4ADE80]';

            const backupKarigar =
              (order.backupKarigarId &&
                karigars.find((k) => k.id === order.backupKarigarId)) ||
              risk.suggestedBackupKarigar;

            return (
              <article
                key={order.id}
                className="rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-4 dark:border-[#262420] dark:bg-[#1A1917]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono text-[#57534E] dark:text-[#A8A29E]">
                      {order.code} · {pickText(CATEGORY_LABELS[order.category], language)} ·{' '}
                      {pickText(order.occasion, language)} · Due {order.dueDate}
                    </p>
                    <h2 className="font-serif text-lg font-semibold mt-0.5">
                      {pickText(order.title, language)}
                    </h2>
                    <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                      Karigar: <strong>{karigar.name}</strong> ({karigar.nameDevanagari})
                    </p>
                  </div>

                  <div className={`inline-flex items-center gap-1.5 text-xs font-bold ${riskColor}`}>
                    {risk.level === 'HIGH' ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <Clock className="h-4 w-4" />
                    )}
                    <span>{risk.level} RISK</span>
                    <span className="font-mono font-normal opacity-80">
                      ({risk.daysLeft}d left)
                    </span>
                  </div>
                </div>

                {/* Progress Bar & Live Slider */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">Work Progress</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {order.progressPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={order.progressPct}
                    disabled={role === 'auditor' || order.status === 'SETTLED'}
                    onChange={(e) =>
                      updateOrderProgress(order.id, Number(e.target.value))
                    }
                    aria-label={`Work progress for ${order.code}`}
                    className="w-full accent-[#C9A227] cursor-pointer"
                  />
                </div>

                {/* Transparent Reasoning from Deadline Agent */}
                <div className="rounded-xl bg-[#F6F3EC] p-3.5 dark:bg-[#141311] space-y-1.5">
                  <p className="text-xs font-semibold text-[#57534E] dark:text-[#A8A29E]">
                    Deadline Agent Reasoning
                  </p>
                  <ul className="space-y-1 text-xs leading-relaxed list-disc pl-4">
                    {risk.reasons.map((r, idx) => (
                      <li key={idx}>{pickText(r, language)}</li>
                    ))}
                  </ul>
                </div>

                {/* Suggested Respectful Nudge + Proposed Backup Karigar */}
                {risk.level !== 'LOW' && order.status !== 'SETTLED' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
                    {/* Nudge Box */}
                    <div className="rounded-xl border border-[#E5DFD3] p-4 dark:border-[#2A2825] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">
                          Suggested Respectful Nudge
                        </span>
                        <div className="flex gap-1 text-[11px]">
                          {(['hi', 'mr', 'en'] as const).map((l) => (
                            <button
                              key={l}
                              type="button"
                              onClick={() => setNudgeLang(l)}
                              className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                                nudgeLang === l
                                  ? 'bg-[#181715] text-white dark:bg-[#C9A227] dark:text-[#181715]'
                                  : 'text-[#57534E] dark:text-[#A8A29E]'
                              }`}
                            >
                              {l === 'hi' ? 'हिंदी' : l === 'mr' ? 'मराठी' : 'EN'}
                            </button>
                          ))}
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed text-[#44403C] dark:text-[#D6D3D1]">
                        &ldquo;{risk.nudgeMessage[nudgeLang]}&rdquo;
                      </p>
                      <button
                        type="button"
                        disabled={role === 'auditor'}
                        onClick={() => {
                          sendOrderNudge(order.id, risk.nudgeMessage[nudgeLang]);
                          setToast(
                            `Polite nudge approved & sent to ${karigar.name}'s WhatsApp Chat.`
                          );
                        }}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#181715] px-3.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2E2C28] dark:bg-[#C9A227] dark:text-[#181715] disabled:opacity-40 cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>
                          {order.nudgeSentAt
                            ? 'Nudge Sent ✓ (Send Again)'
                            : 'Approve & Send to Karigar Chat'}
                        </span>
                      </button>
                    </div>

                    {/* Proposed Backup Karigar */}
                    {backupKarigar && (
                      <div className="rounded-xl border border-[#E5DFD3] p-4 dark:border-[#2A2825] flex flex-col justify-between gap-3">
                        <div>
                          <span className="text-xs font-semibold">
                            Proposed Backup Karigar (Requires Jeweller Approval)
                          </span>
                          <p className="mt-1.5 text-sm font-semibold">
                            {backupKarigar.name} ({backupKarigar.nameDevanagari})
                          </p>
                          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-0.5">
                            {backupKarigar.yearsWithShop} yrs ·{' '}
                            {Math.round(
                              (backupKarigar.pastOnTimeOrders /
                                Math.max(1, backupKarigar.pastOrdersCompleted)) *
                                100
                            )}
                            % on-time delivery · {backupKarigar.city}
                          </p>
                        </div>

                        {order.backupApproved ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15613B] dark:text-[#4ADE80]">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Backup karigar approved by Jeweller ✓</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={role === 'auditor'}
                            onClick={() => {
                              approveBackupKarigar(order.id, backupKarigar.id);
                              setToast(
                                `${backupKarigar.name} approved as standby support for ${order.code}.`
                              );
                            }}
                            className="inline-flex min-h-[42px] w-fit items-center gap-2 rounded-lg border border-[#C9A227] bg-[#C9A227]/10 px-3.5 text-xs font-semibold text-[#8A6608] dark:text-[#E7C65E] hover:bg-[#C9A227]/20 disabled:opacity-40 cursor-pointer"
                          >
                            <UserCheck className="h-4 w-4" />
                            <span>Approve Backup Support</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
