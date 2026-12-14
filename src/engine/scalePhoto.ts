import { mgToGramsStr } from './math';

/**
 * Generates an inline SVG data URL showing a realistic digital jeweller's precision scale
 * reading (0.001 g accuracy) with timestamp and purity stamp — works 100% offline with zero stock photos.
 */
export function createSimulatedScalePhoto(
  weightMg: number,
  purityPpt: number,
  label = 'PRECISION SCALE · 0.001g'
): string {
  const reading = mgToGramsStr(weightMg, false);
  const dateStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240" viewBox="0 0 480 240">
    <rect width="480" height="240" rx="14" fill="#1C1B18"/>
    <rect x="16" y="16" width="448" height="208" rx="10" fill="#262420" stroke="#44403C" stroke-width="2"/>
    <text x="34" y="44" fill="#A8A29E" font-family="monospace" font-size="12" letter-spacing="1.2">${label}</text>
    <text x="446" y="44" text-anchor="end" fill="#C9A227" font-family="monospace" font-size="12">TUNCH ${purityPpt}</text>
    <rect x="34" y="60" width="412" height="106" rx="8" fill="#0E2419" stroke="#1E4632" stroke-width="2"/>
    <text x="396" y="134" text-anchor="end" fill="#6EE7B7" font-family="monospace" font-size="56" font-weight="700">${reading}</text>
    <text x="430" y="134" text-anchor="end" fill="#34D399" font-family="monospace" font-size="22" font-weight="600">g</text>
    <text x="50" y="84" fill="#34D399" font-family="monospace" font-size="11">STABLE · TARE 0.000</text>
    <text x="34" y="198" fill="#A8A29E" font-family="monospace" font-size="11">CAPTURED: ${dateStr} · LOCAL PHOTO ATTACHED</text>
    <circle cx="436" cy="194" r="5" fill="#C9A227"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
