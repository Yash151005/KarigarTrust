import { useState } from 'react';
import { Info } from 'lucide-react';
import {
  BENCHMARK_GHAT_RANGE_BY_CATEGORY,
  computeFineMg,
  fineMgToInr,
  formatINR,
  gramsToMg,
  mgToGramsStr,
} from '../../engine/math';
import { DesignCategory } from '../../engine/types';
import { CATEGORY_LABELS, pickText, t } from '../../i18n/translations';
import { useLedgerStore } from '../../store/useLedgerStore';

export function WhatIfGhatPage() {
  const { language, karigars, goldRate22k } = useLedgerStore();
  const [category, setCategory] = useState<DesignCategory>('chain');
  const [weightGrams, setWeightGrams] = useState('50');
  const [purityPpt, setPurityPpt] = useState('916');

  const benchmark = BENCHMARK_GHAT_RANGE_BY_CATEGORY[category];
  const fineMg = computeFineMg(
    gramsToMg(parseFloat(weightGrams) || 0),
    parseInt(purityPpt, 10) || 916
  );

  // Compute shop-seeded historical ghat per karigar for this category
  const shopHistoryRows = karigars
    .filter((k) => k.pastOrdersCompleted > 0)
    .map((k) => {
      const actualPct = Number(
        Math.max(0.2, benchmark.typical + k.historicalAvgGhatDiffPct).toFixed(2)
      );
      const lossMg = Math.round((fineMg * actualPct) / 100);
      const benchmarkLossMg = Math.round((fineMg * benchmark.typical) / 100);
      const diffMg = lossMg - benchmarkLossMg;
      return {
        karigar: k,
        actualPct,
        lossMg,
        diffMg,
        diffInr: fineMgToInr(Math.abs(diffMg), goldRate22k),
      };
    });

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
          {t('navWhatIf', language)}
        </h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
          Compare typical design ghat ranges with your own shop&apos;s karigar history before confirming an order.
        </p>
      </div>

      {/* Explicit honest data label */}
      <div className="rounded-xl border border-[#C9A227]/50 bg-[#FCF9F0] p-3.5 text-xs text-[#78350F] dark:bg-[#221F17] dark:text-[#FDE68A] flex items-start gap-2.5">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#A15C07] dark:text-[#FBBF24]" />
        <span>
          <strong>Data provenance notice:</strong> Comparison figures below are computed strictly from{' '}
          <strong>this shop&apos;s seeded data only</strong> (no external market telemetry or unverified claims). Always confirm ghat verbally and digitally with your karigar.
        </span>
      </div>

      {/* Interactive Simulator Controls */}
      <section className="rounded-2xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917] grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="whatif-cat" className="block text-xs font-semibold mb-1.5">
            Design Category
          </label>
          <select
            id="whatif-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value as DesignCategory)}
            className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
          >
            {(Object.keys(CATEGORY_LABELS) as DesignCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {pickText(CATEGORY_LABELS[cat], language)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="whatif-wt" className="block text-xs font-semibold mb-1.5">
            Order Weight (g)
          </label>
          <input
            id="whatif-wt"
            type="number"
            min="1"
            step="0.5"
            value={weightGrams}
            onChange={(e) => setWeightGrams(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm font-semibold dark:border-[#3A3732] dark:bg-[#121110]"
          />
        </div>

        <div>
          <label htmlFor="whatif-ppt" className="block text-xs font-semibold mb-1.5">
            Touch (ppt)
          </label>
          <select
            id="whatif-ppt"
            value={purityPpt}
            onChange={(e) => setPurityPpt(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
          >
            <option value="916">22K (916)</option>
            <option value="999">24K (999)</option>
            <option value="750">18K (750)</option>
          </select>
        </div>
      </section>

      {/* Benchmark Bar */}
      <section className="rounded-2xl border border-[#E5DFD3] bg-white p-5 space-y-4 dark:border-[#262420] dark:bg-[#1A1917]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-lg font-semibold">
            {pickText(CATEGORY_LABELS[category], language)} — Typical Range vs Shop History (Seeded)
          </h2>
          <span className="font-mono text-xs text-[#57534E] dark:text-[#A8A29E]">
            Fine gold base: {mgToGramsStr(fineMg)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#F6F3EC] p-4 dark:bg-[#141311] text-xs font-mono tabular-nums">
          <div>
            <span className="block text-[#57534E] dark:text-[#A8A29E]">Low Benchmark</span>
            <strong className="text-base">{benchmark.min}%</strong>
            <span className="block text-[11px] opacity-80">
              {mgToGramsStr(Math.round((fineMg * benchmark.min) / 100))}
            </span>
          </div>
          <div>
            <span className="block text-[#8A6608] dark:text-[#E7C65E] font-semibold">
              Typical Reference
            </span>
            <strong className="text-base text-[#8A6608] dark:text-[#E7C65E]">
              {benchmark.typical}%
            </strong>
            <span className="block text-[11px] opacity-80">
              {mgToGramsStr(Math.round((fineMg * benchmark.typical) / 100))}
            </span>
          </div>
          <div>
            <span className="block text-[#57534E] dark:text-[#A8A29E]">Upper Range</span>
            <strong className="text-base">{benchmark.max}%</strong>
            <span className="block text-[11px] opacity-80">
              {mgToGramsStr(Math.round((fineMg * benchmark.max) / 100))}
            </span>
          </div>
        </div>

        {/* Shop Karigar Historical Comparison */}
        <div className="space-y-3 pt-2">
          {shopHistoryRows.map((row) => {
            const barWidth = Math.min(100, (row.actualPct / (benchmark.max * 1.25)) * 100);
            return (
              <div key={row.karigar.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <strong>{row.karigar.name}</strong>{' '}
                    <span className="text-[#57534E] dark:text-[#A8A29E]">
                      ({row.karigar.pastOrdersCompleted} seeded orders)
                    </span>
                  </div>
                  <div className="font-mono tabular-nums flex items-center gap-2">
                    <strong>{row.actualPct}%</strong>
                    <span>({mgToGramsStr(row.lossMg)})</span>
                    <span
                      className={
                        row.diffMg <= 0
                          ? 'text-[#15613B] dark:text-[#4ADE80] font-semibold'
                          : 'text-[#A15C07] dark:text-[#FBBF24] font-semibold'
                      }
                    >
                      {row.diffMg <= 0
                        ? `saves ${mgToGramsStr(Math.abs(row.diffMg))} (${formatINR(row.diffInr)})`
                        : `+${mgToGramsStr(row.diffMg)} (${formatINR(row.diffInr)})`}
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EFECE4] dark:bg-[#262420] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      row.diffMg <= 0 ? 'bg-[#15613B]' : 'bg-[#C9A227]'
                    }`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
