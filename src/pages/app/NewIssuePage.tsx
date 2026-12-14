import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Mic,
  MicOff,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  computeFineMg,
  DEFAULT_GHAT_PCT_BY_CATEGORY,
  fineMgToInr,
  formatINR,
  mgToGramsStr,
} from '../../engine/math';
import { deterministicNlpAdapter } from '../../engine/parser';
import { createSimulatedScalePhoto } from '../../engine/scalePhoto';
import { DesignCategory } from '../../engine/types';
import {
  checkRateLimit,
  parseStrictGramsToIntMg,
  parseStrictPurityPpt,
  RolePermissions,
} from '../../engine/validation';
import { CATEGORY_LABELS, pickText, t } from '../../i18n/translations';
import { buildWhatsAppConfirmLink } from '../../services/whatsapp';
import { useLedgerStore } from '../../store/useLedgerStore';

const SAMPLE_VOICE_INPUTS = [
  'Ramesh ko 50 gram 22 carat sona diya, Diwali tak, chain',
  'शेख इकबाल को ३५.५ ग्राम २२ कैरेट सोना दिया, हार सेट के लिए, शादी तक',
  'प्रकाश ला २५ ग्रॅम ९१६ बांगडी दिवाळी पर्यंत',
];

export function NewIssuePage() {
  const navigate = useNavigate();
  const { language, role, karigars, goldRate22k, createIssue, setRole } = useLedgerStore();

  const [voiceText, setVoiceText] = useState(SAMPLE_VOICE_INPUTS[0]);
  const [listening, setListening] = useState(false);
  const [parseFeedback, setParseFeedback] = useState<string | null>(null);

  const [karigarId, setKarigarId] = useState(karigars[0]?.id || 'kar-ramesh');
  const [weightGramsStr, setWeightGramsStr] = useState('50.000');
  const [purityPreset, setPurityPreset] = useState<string>('916');
  const [customPurity, setCustomPurity] = useState('885');
  const [category, setCategory] = useState<DesignCategory>('chain');
  const [occasion, setOccasion] = useState('Diwali');
  const [dueDate, setDueDate] = useState('2026-11-01');
  const [labourBasis, setLabourBasis] = useState<'per_gram' | 'per_piece'>('per_gram');
  const [labourRate, setLabourRate] = useState('420');
  const [pieceCount, setPieceCount] = useState('1');
  const [agreedGhatPct, setAgreedGhatPct] = useState(
    String(DEFAULT_GHAT_PCT_BY_CATEGORY.chain)
  );
  const [notes, setNotes] = useState('');
  const [scalePhotoUrl, setScalePhotoUrl] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    entryId: string;
    weightMg: number;
    purityPpt: number;
    karigarId: string;
    category: DesignCategory;
  } | null>(null);

  const strictWeight = parseStrictGramsToIntMg(weightGramsStr);
  const weightMg = strictWeight.ok ? strictWeight.mg : 0;
  const strictPurity = parseStrictPurityPpt(
    purityPreset === 'custom' ? customPurity : purityPreset
  );
  const purityPpt = strictPurity.ok ? strictPurity.ppt : 916;
  const fineMg = computeFineMg(weightMg, purityPpt);
  const fineValueInr = fineMgToInr(fineMg, goldRate22k);
  const allowedGhatMg = Math.round((fineMg * (parseFloat(agreedGhatPct) || 0)) / 100);
  const canIssue = RolePermissions.canIssueGold(role);

  const applyParsedInput = (raw: string) => {
    const res = deterministicNlpAdapter.parseIssueInput(raw, karigars);
    if (res.matchedKarigarId) setKarigarId(res.matchedKarigarId);
    if (res.weightGrams !== undefined) setWeightGramsStr(res.weightGrams.toFixed(3));
    if (res.purityPpt !== undefined) {
      if (['916', '999', '750', '585'].includes(String(res.purityPpt))) {
        setPurityPreset(String(res.purityPpt));
      } else {
        setPurityPreset('custom');
        setCustomPurity(String(res.purityPpt));
      }
    }
    if (res.category) {
      setCategory(res.category);
      setAgreedGhatPct(String(DEFAULT_GHAT_PCT_BY_CATEGORY[res.category]));
    }
    if (res.occasion) setOccasion(res.occasion);
    if (res.dueDate) setDueDate(res.dueDate);

    setParseFeedback(
      res.confidenceFields.length > 0
        ? `Parsed ${res.confidenceFields.length} fields (${res.confidenceFields.join(', ')}) offline — review and confirm below.`
        : 'Could not extract structured fields; please type weight & touch or fill manually.'
    );
  };

  const handleSpeechCapture = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      // Deterministic offline fallback when browser lacks Speech API
      applyParsedInput(voiceText);
      setParseFeedback(
        'Browser speech API unavailable offline — parsed the text box using deterministic regex parser.'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = language === 'mr' ? 'mr-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript || '';
        if (transcript) {
          setVoiceText(transcript);
          applyParsedInput(transcript);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setParseFeedback('Microphone unavailable — edit the text above and click Fill Form.');
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      applyParsedInput(voiceText);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScalePhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!canIssue) {
      setFormError('Only Jeweller (Owner) or Munim (Clerk) can issue raw gold.');
      return;
    }

    const rl = checkRateLimit('create_issue', 10, 60_000);
    if (!rl.allowed) {
      setFormError(`Too many rapid submissions. Please wait ${rl.retryAfterSec}s.`);
      return;
    }

    if (!strictWeight.ok) {
      setFormError(strictWeight.error);
      return;
    }
    if (!strictPurity.ok) {
      setFormError(strictPurity.error);
      return;
    }

    const res = createIssue({
      karigarId,
      weightMg: strictWeight.mg,
      purityPpt: strictPurity.ppt,
      category,
      occasion,
      dueDate,
      labourRateInr: Math.max(0, Math.round(Number(labourRate) || 0)),
      labourBasis,
      pieceCount: Math.max(1, Math.round(Number(pieceCount) || 1)),
      agreedGhatPct: Math.max(0, Number(agreedGhatPct) || 0),
      notes:
        notes.trim() ||
        `Issued ${mgToGramsStr(strictWeight.mg)} at ${strictPurity.ppt} touch for ${occasion} ${category}. Agreed ghat ${agreedGhatPct}%.`,
      scalePhotoUrl,
    });
    setSubmittedInfo({
      entryId: res.entryId,
      weightMg: strictWeight.mg,
      purityPpt: strictPurity.ppt,
      karigarId,
      category,
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
          {t('issueTitle', language)}
        </h1>
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E] mt-1">
          {t('nothingFinalNote', language)}
        </p>
      </div>

      {/* Intake Agent: Multilingual Voice / Text Parser */}
      <section className="rounded-xl border border-[#D6D0C4] bg-white p-4 sm:p-5 dark:border-[#2A2825] dark:bg-[#1A1917]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#9A740E] dark:text-[#E7C65E]" />
            <h2 className="text-sm font-semibold">
              Voice / Quick-Type Intake (English, Hindi, Marathi, Hinglish + Devanagari numerals)
            </h2>
          </div>
          <span className="text-[11px] font-mono text-[#57534E] dark:text-[#A8A29E]">
            Offline deterministic parser
          </span>
        </div>

        <div className="mt-3 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={voiceText}
            onChange={(e) => setVoiceText(e.target.value)}
            placeholder={t('voicePromptPlaceholder', language)}
            className="flex-1 min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3.5 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSpeechCapture}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold cursor-pointer ${
                listening
                  ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                  : 'border-[#D6D0C4] bg-white hover:bg-[#F2EFE8] dark:border-[#3A3732] dark:bg-[#22201D]'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              <span>{listening ? 'Listening…' : t('speakBtn', language)}</span>
            </button>
            <button
              type="button"
              onClick={() => applyParsedInput(voiceText)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#C9A227] px-4 text-xs font-semibold text-[#181715] hover:bg-[#B8901D] whitespace-nowrap cursor-pointer"
            >
              {t('parseBtn', language)}
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#57534E] dark:text-[#A8A29E]">Try sample:</span>
          {SAMPLE_VOICE_INPUTS.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setVoiceText(sample);
                applyParsedInput(sample);
              }}
              className="text-left underline decoration-[#C9A227] underline-offset-2 text-[#44403C] hover:text-[#181715] dark:text-[#D6D3D1] dark:hover:text-white cursor-pointer"
            >
              {idx === 0 ? 'Hinglish (50g chain)' : idx === 1 ? 'Hindi (३५.५g हार)' : 'Marathi (२५g बांगडी)'}
            </button>
          ))}
        </div>

        {parseFeedback && (
          <p className="mt-2.5 text-xs font-medium text-[#15613B] dark:text-[#4ADE80]">
            {parseFeedback}
          </p>
        )}
      </section>

      {submittedInfo && (() => {
        const k = karigars.find((item) => item.id === submittedInfo.karigarId);
        const wa = k
          ? buildWhatsAppConfirmLink({
              phone: k.phone,
              karigarName: k.name,
              karigarNameDevanagari: k.nameDevanagari,
              weightMg: submittedInfo.weightMg,
              purityPpt: submittedInfo.purityPpt,
              categoryLabel: pickText(CATEGORY_LABELS[submittedInfo.category], language),
              entryId: submittedInfo.entryId,
              lang: language,
            })
          : null;
        return (
          <div className="rounded-xl border border-[#15613B]/40 bg-[#ECFDF5] p-4 dark:bg-[#0D2818] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-[#15613B] dark:text-[#4ADE80] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#14532D] dark:text-[#86EFAC]">
                    Draft {submittedInfo.entryId} sealed in SHA-256 chain (Awaiting Karigar Confirmation)
                  </p>
                  <p className="text-xs text-[#166534] dark:text-[#BBF7D0] mt-0.5">
                    Share via WhatsApp (zero paid API) or switch to Karigar Confirmation. Balance updates only after the karigar taps &ldquo;Haan, sahi hai&rdquo;.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {wa && (
                  <a
                    href={wa.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#0B4F3B] px-3.5 text-xs font-semibold text-white hover:bg-[#083B2C] whitespace-nowrap"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>Share on WhatsApp (wa.me)</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setRole('karigar');
                    navigate(`/app/confirm?entry=${encodeURIComponent(submittedInfo.entryId)}`);
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#15613B] px-4 text-xs font-semibold text-white hover:bg-[#115030] whitespace-nowrap cursor-pointer"
                >
                  Open Karigar Confirmation →
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Main Structured Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#E5DFD3] bg-white p-5 space-y-5 dark:border-[#262420] dark:bg-[#1A1917]"
      >
        {formError && (
          <div role="alert" className="rounded-lg bg-[#FEF2F2] border border-[#B91C1C]/40 p-3 text-xs font-semibold text-[#B91C1C]">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="issue-karigar" className="block text-xs font-semibold mb-1.5">
              Karigar
            </label>
            <select
              id="issue-karigar"
              value={karigarId}
              onChange={(e) => setKarigarId(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
            >
              {karigars.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name} ({k.nameDevanagari}) — {k.yearsWithShop} yrs
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="issue-category" className="block text-xs font-semibold mb-1.5">
              Design Category
            </label>
            <select
              id="issue-category"
              value={category}
              onChange={(e) => {
                const nextCat = e.target.value as DesignCategory;
                setCategory(nextCat);
                setAgreedGhatPct(String(DEFAULT_GHAT_PCT_BY_CATEGORY[nextCat]));
              }}
              className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
            >
              {(Object.keys(CATEGORY_LABELS) as DesignCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {pickText(CATEGORY_LABELS[cat], language)} (typical {DEFAULT_GHAT_PCT_BY_CATEGORY[cat]}% ghat)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Weight & Purity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="issue-weight" className="block text-xs font-semibold mb-1.5">
              Gross Weight (grams, 3 decimals)
            </label>
            <input
              id="issue-weight"
              type="text"
              inputMode="decimal"
              value={weightGramsStr}
              onChange={(e) => setWeightGramsStr(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-base font-semibold tabular-nums dark:border-[#3A3732] dark:bg-[#121110]"
            />
            <p className="mt-1 text-[11px] font-mono text-[#57534E] dark:text-[#A8A29E]">
              {strictWeight.ok
                ? `Exact integer mg: ${weightMg.toLocaleString('en-IN')} mg (zero float drift)`
                : strictWeight.error}
            </p>
          </div>

          <div>
            <label htmlFor="issue-purity" className="block text-xs font-semibold mb-1.5">
              Purity / Touch (parts per thousand)
            </label>
            <div className="flex gap-2">
              <select
                id="issue-purity"
                value={purityPreset}
                onChange={(e) => setPurityPreset(e.target.value)}
                className="flex-1 min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm font-mono dark:border-[#3A3732] dark:bg-[#121110]"
              >
                <option value="916">22K · 916 touch</option>
                <option value="999">24K · 999 fine</option>
                <option value="750">18K · 750 touch</option>
                <option value="585">14K · 585 touch</option>
                <option value="custom">Custom melted touch…</option>
              </select>
              {purityPreset === 'custom' && (
                <input
                  type="number"
                  min={100}
                  max={1000}
                  value={customPurity}
                  onChange={(e) => setCustomPurity(e.target.value)}
                  aria-label="Custom touch in ppt"
                  className="w-24 min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-2.5 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
                />
              )}
            </div>
          </div>
        </div>

        {/* Deterministic Fine Gold Preview Strip */}
        <div className="rounded-lg border border-[#E5DFD3] bg-[#F6F3EC] p-3.5 dark:border-[#2A2825] dark:bg-[#151412] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
              Deterministic Fine Gold = round({weightMg} mg × {purityPpt} / 1000)
            </p>
            <p className="font-mono text-lg font-semibold tabular-nums mt-0.5">
              {mgToGramsStr(fineMg)} fine ({fineMg.toLocaleString('en-IN')} mg)
            </p>
          </div>
          <div className="text-right font-mono">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">Est. value at ₹{goldRate22k}/g 22K</p>
            <p className="text-base font-semibold text-[#8A6608] dark:text-[#E7C65E]">
              {formatINR(fineValueInr)}
            </p>
          </div>
        </div>

        {/* Occasion, Due Date, Agreed Ghat % */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="issue-occasion" className="block text-xs font-semibold mb-1.5">
              Order / Occasion
            </label>
            <input
              id="issue-occasion"
              type="text"
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>

          <div>
            <label htmlFor="issue-due" className="block text-xs font-semibold mb-1.5">
              Due Date
            </label>
            <input
              id="issue-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm font-mono dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>

          <div>
            <label htmlFor="issue-ghat" className="block text-xs font-semibold mb-1.5">
              Agreed Ghat % ({mgToGramsStr(allowedGhatMg)} fine)
            </label>
            <input
              id="issue-ghat"
              type="number"
              step="0.1"
              min="0"
              max="15"
              value={agreedGhatPct}
              onChange={(e) => setAgreedGhatPct(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
            />
            <p className="mt-1 text-[11px] text-[#A15C07] dark:text-[#FBBF24]">
              {t('ghatTypicalHint', language)}
            </p>
          </div>
        </div>

        {/* Labour (Majoori) Rate */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="labour-basis" className="block text-xs font-semibold mb-1.5">
              Majoori (Labour) Basis
            </label>
            <select
              id="labour-basis"
              value={labourBasis}
              onChange={(e) => setLabourBasis(e.target.value as 'per_gram' | 'per_piece')}
              className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
            >
              <option value="per_gram">₹ per gram</option>
              <option value="per_piece">₹ per piece</option>
            </select>
          </div>
          <div>
            <label htmlFor="labour-rate" className="block text-xs font-semibold mb-1.5">
              Labour Rate (₹)
            </label>
            <input
              id="labour-rate"
              type="number"
              min="0"
              value={labourRate}
              onChange={(e) => setLabourRate(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>
          <div>
            <label htmlFor="piece-count" className="block text-xs font-semibold mb-1.5">
              Pieces
            </label>
            <input
              id="piece-count"
              type="number"
              min="1"
              value={pieceCount}
              onChange={(e) => setPieceCount(e.target.value)}
              className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>
        </div>

        {/* Scale Display Photo */}
        <div className="space-y-2.5">
          <span className="block text-xs font-semibold">
            Scale-Display Photo (Neutral Visual Proof)
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3.5 text-xs font-semibold hover:bg-[#EFECE4] dark:border-[#3A3732] dark:bg-[#121110] cursor-pointer">
              <Upload className="h-4 w-4" />
              <span>{t('attachScalePhoto', language)}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={() =>
                setScalePhotoUrl(
                  createSimulatedScalePhoto(weightMg, purityPpt, 'PRECISION SCALE · LIVE ISSUE')
                )
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#C9A227] bg-[#C9A227]/10 px-3.5 text-xs font-semibold text-[#8A6608] dark:text-[#E7C65E] hover:bg-[#C9A227]/20 cursor-pointer"
            >
              <Camera className="h-4 w-4" />
              <span>{t('simScalePhoto', language)}</span>
            </button>
          </div>
          {scalePhotoUrl && (
            <div className="mt-2 max-w-sm overflow-hidden rounded-lg border border-[#D6D0C4] dark:border-[#3A3732]">
              <img
                src={scalePhotoUrl}
                alt="Attached precision scale display reading"
                className="w-full h-auto block"
              />
            </div>
          )}
        </div>

        <div>
          <label htmlFor="issue-notes" className="block text-xs font-semibold mb-1.5">
            Design / Handover Notes (Optional)
          </label>
          <textarea
            id="issue-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., 22-inch box chain with S-hook, purity verified by XRF"
            className="w-full rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] p-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
          />
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5DFD3] dark:border-[#262420]">
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
            {canIssue
              ? 'Creates an AWAITING_COUNTERSIGN entry sealed with SHA-256.'
              : 'Read-only for current role. Switch to Owner or Munim to issue gold.'}
          </p>
          <button
            type="submit"
            disabled={!canIssue}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#181715] px-6 text-sm font-semibold text-[#FAF8F4] hover:bg-[#2E2C28] disabled:opacity-40 dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
          >
            {t('submitIssue', language)}
          </button>
        </div>
      </form>
    </div>
  );
}
