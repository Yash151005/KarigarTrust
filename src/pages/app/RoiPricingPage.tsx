import { RoiCalculatorWidget } from '../../components/RoiCalculatorWidget';

export function RoiPricingPage() {
  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <p className="text-xs font-mono text-[#8A6608] dark:text-[#E7C65E]">
          SUSTAINABILITY · PRICING · UNIT ECONOMICS
        </p>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold mt-1">
          Unit Economics, Pricing &amp; Impact Calculator
        </h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
          Transparent math for sarafa shops, karigars, and associations. Replace any default assumption with real field numbers.
        </p>
      </div>

      <RoiCalculatorWidget />
    </div>
  );
}
