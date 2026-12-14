import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { AgentModule } from '../../engine/types';
import { AGENT_LABELS, pickText, t } from '../../i18n/translations';
import { useLedgerStore } from '../../store/useLedgerStore';

const ALL_AGENTS: Array<'ALL' | AgentModule> = [
  'ALL',
  'INTAKE',
  'RECONCILER',
  'WASTAGE',
  'DEADLINE',
  'SETTLEMENT',
  'DISPUTE',
  'TRUST_PROFILE',
];

export function AgentLogPage() {
  const { language, agentLogs, contestAgentLog } = useLedgerStore();
  const [filter, setFilter] = useState<'ALL' | AgentModule>('ALL');
  const [contestingLogId, setContestingLogId] = useState<string | null>(null);
  const [contestNote, setContestNote] = useState('');

  const filtered = agentLogs.filter(
    (l) => filter === 'ALL' || l.agent === filter
  );

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
          {t('navAgents', language)}
        </h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
          Every automated action shows its deterministic reasoning, the human gate it waits at, and a Contest control. No agent can finalise a settlement.
        </p>
      </div>

      {/* Interactive Agent Module Filter */}
      <div className="flex flex-wrap gap-1.5">
        {ALL_AGENTS.map((mod) => (
          <button
            key={mod}
            type="button"
            onClick={() => setFilter(mod)}
            className={`min-h-[38px] rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
              filter === mod
                ? 'border-[#C9A227] bg-[#181715] text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715]'
                : 'border-[#E5DFD3] bg-white text-[#44403C] dark:border-[#262420] dark:bg-[#1A1917] dark:text-[#D6D3D1]'
            }`}
          >
            {mod === 'ALL' ? 'All 7 Agents' : pickText(AGENT_LABELS[mod], language)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E5DFD3] bg-white p-8 text-center text-sm text-[#57534E] dark:border-[#262420] dark:bg-[#1A1917]">
          {t('emptyEntries', language)}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((log) => (
            <article
              key={log.id}
              className={`rounded-xl border bg-white p-4 space-y-2.5 dark:bg-[#1A1917] ${
                log.gateStatus === 'CONTESTED'
                  ? 'border-[#B91C1C]'
                  : 'border-[#E5DFD3] dark:border-[#262420]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#8A6608] dark:text-[#E7C65E]">
                    {pickText(AGENT_LABELS[log.agent], language)}
                  </span>
                  <span className="text-[#57534E] dark:text-[#A8A29E]">·</span>
                  <span className="font-mono text-[#57534E] dark:text-[#A8A29E]">
                    {log.timestamp.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>

                {log.gateStatus === 'PASSED' || log.gateStatus === 'NO_GATE_DETERMINISTIC' ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#15613B] dark:text-[#4ADE80]">
                    {log.gateStatus === 'NO_GATE_DETERMINISTIC' ? (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>{pickText(log.humanGate, language)}</span>
                  </span>
                ) : log.gateStatus === 'CONTESTED' ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C] dark:text-[#F87171]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Contested by User</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#A15C07] dark:text-[#FBBF24]">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{pickText(log.humanGate, language)}</span>
                  </span>
                )}
              </div>

              <p className="text-sm font-medium">{pickText(log.summary, language)}</p>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                <strong>Reasoning:</strong> {pickText(log.reasoning, language)}
              </p>

              {log.contestedByUser && log.contestNote && (
                <p className="text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">
                  Human contest note: &ldquo;{log.contestNote}&rdquo;
                </p>
              )}

              <div className="pt-1 flex justify-end">
                {contestingLogId === log.id ? (
                  <div className="w-full flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={contestNote}
                      onChange={(e) => setContestNote(e.target.value)}
                      placeholder="Why are you contesting this agent action?"
                      className="flex-1 min-h-[40px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-xs dark:border-[#3A3732] dark:bg-[#121110]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        contestAgentLog(log.id, contestNote);
                        setContestingLogId(null);
                        setContestNote('');
                      }}
                      className="min-h-[40px] rounded-lg bg-[#B91C1C] px-3.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      Confirm Contest
                    </button>
                    <button
                      type="button"
                      onClick={() => setContestingLogId(null)}
                      className="min-h-[40px] rounded-lg border border-[#D6D0C4] px-3 text-xs font-semibold dark:border-[#3A3732] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={log.contestedByUser}
                    onClick={() => setContestingLogId(log.id)}
                    className="min-h-[36px] rounded-lg border border-[#D6D0C4] px-3 text-xs font-semibold text-[#57534E] hover:border-[#B91C1C] hover:text-[#B91C1C] disabled:opacity-40 dark:border-[#3A3732] dark:text-[#A8A29E] cursor-pointer"
                  >
                    {log.contestedByUser ? 'Contested' : t('contestBtn', language)}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
