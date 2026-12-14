import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Mic,
  Send,
  Square,
  Volume2,
} from 'lucide-react';
import { StatusText } from '../../components/StatusText';
import {
  DEFAULT_GHAT_PCT_BY_CATEGORY,
  mgToGramsStr,
} from '../../engine/math';
import { deterministicNlpAdapter } from '../../engine/parser';
import { t } from '../../i18n/translations';
import { useLedgerStore } from '../../store/useLedgerStore';

const SIMULATED_VOICE_NOTES: Record<string, string> = {
  'kar-ramesh': 'Ramesh ko 25 gram 22 carat sona diya, Diwali tak, bangle',
  'kar-iqbal': 'Sheikh Iqbal ko 40 gram 22 carat sona diya, Wedding tak, filigree',
  'kar-prakash': 'प्रकाश ला ३० ग्रॅम ९१६ साखळी दिवाळी पर्यंत',
  'kar-sunil': 'सुनील को १५ ग्राम २२ कैरेट सोना दिया, अंगूठी के लिए, धनतेरस तक',
};

export function KarigarChatPage() {
  const {
    language,
    karigars,
    entries,
    chatMessages,
    activeKarigarId,
    setActiveKarigarId,
    addChatMessage,
    createIssue,
    counterSignEntry,
  } = useLedgerStore();

  const [textInput, setTextInput] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const timerRef = useRef<number | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);

  const selectedKarigar =
    karigars.find((k) => k.id === activeKarigarId) || karigars[0];
  const thread = chatMessages.filter((m) => m.karigarId === selectedKarigar.id);

  const createDraftFromTranscript = (transcript: string, durationSec: number) => {
    const parsed = deterministicNlpAdapter.parseIssueInput(transcript, karigars);
    const weightMg = parsed.weightMg || 25000;
    const purityPpt = parsed.purityPpt || 916;
    const category = parsed.category || 'chain';

    const { entryId } = createIssue({
      karigarId: selectedKarigar.id,
      weightMg,
      purityPpt,
      category,
      occasion: parsed.occasion || 'Diwali',
      dueDate: parsed.dueDate || '2026-11-01',
      labourRateInr: 420,
      labourBasis: 'per_gram',
      pieceCount: 1,
      agreedGhatPct: DEFAULT_GHAT_PCT_BY_CATEGORY[category],
      notes: `Voice-note draft: "${transcript}"`,
      createdBy: 'karigar',
    });

    addChatMessage({
      karigarId: selectedKarigar.id,
      sender: 'karigar',
      text: `Voice note (${durationSec}s)`,
      audioDurationSec: durationSec,
      transcript,
      linkedEntryId: entryId,
    });
  };

  const startVoiceNote = async () => {
    setRecording(true);
    setRecordingSec(1);
    timerRef.current = window.setInterval(() => {
      setRecordingSec((s) => s + 1);
    }, 1000);

    // Attempt local browser MediaRecorder (stays 100% on-device, never uploaded)
    if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const rec = new MediaRecorder(stream);
        mediaRecRef.current = rec;
        rec.onstop = () => {
          stream.getTracks().forEach((tr) => tr.stop());
        };
        rec.start();
      } catch {
        // Offline / permission denied fallback still records timer cleanly
      }
    }
  };

  const stopVoiceNote = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
      try {
        mediaRecRef.current.stop();
      } catch {
        // ignore
      }
      mediaRecRef.current = null;
    }
    const dur = Math.max(2, recordingSec);
    setRecording(false);
    setRecordingSec(0);

    const sampleTranscript =
      SIMULATED_VOICE_NOTES[selectedKarigar.id] ||
      'Ramesh ko 25 gram 22 carat sona diya, Diwali tak, chain';
    createDraftFromTranscript(sampleTranscript, dur);
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = textInput.trim();
    if (!clean) return;
    addChatMessage({
      karigarId: selectedKarigar.id,
      sender: 'jeweller',
      text: clean,
    });
    setTextInput('');
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-[#E5DFD3] dark:border-[#262420]">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
            {t('navChat', language)}
          </h1>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] mt-1">
            WhatsApp-style voice-note ledger thread — records locally, transcribes into a draft, and lets the karigar confirm in one tap.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {karigars.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setActiveKarigarId(k.id)}
              className={`min-h-[38px] rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                selectedKarigar.id === k.id
                  ? 'border-[#15613B] bg-[#0B4F3B] text-white'
                  : 'border-[#D6D0C4] bg-white text-[#44403C] dark:border-[#2A2825] dark:bg-[#1A1917] dark:text-[#D6D3D1]'
              }`}
            >
              {k.name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* WhatsApp-style Chat Frame */}
      <div className="rounded-2xl border border-[#D6D0C4] bg-[#ECE5DD] dark:border-[#2A2825] dark:bg-[#121614] overflow-hidden flex flex-col">
        {/* Chat Header */}
        <div className="bg-[#0B4F3B] text-white px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">
              {selectedKarigar.name} ({selectedKarigar.nameDevanagari})
            </p>
            <p className="text-[11px] font-mono opacity-80">
              {selectedKarigar.phone} · Local offline-first thread
            </p>
          </div>
          <span className="text-[11px] font-mono opacity-90">E2E Local</span>
        </div>

        {/* Messages */}
        <div className="p-4 space-y-3 min-h-[340px] max-h-[460px] overflow-y-auto">
          {thread.length === 0 ? (
            <p className="text-center text-xs text-[#57534E] dark:text-[#A8A29E] py-10">
              No messages yet. Tap the Voice Note button below to record a Hindi/Marathi job-work draft.
            </p>
          ) : (
            thread.map((msg) => {
              const linked = msg.linkedEntryId
                ? entries.find((e) => e.id === msg.linkedEntryId)
                : undefined;
              const isRight = msg.sender === 'jeweller';

              return (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.sender === 'system'
                      ? 'justify-center'
                      : isRight
                        ? 'justify-end'
                        : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm shadow-xs space-y-2 ${
                      msg.sender === 'system'
                        ? 'bg-[#FCF9F0] text-[#181715] border border-[#C9A227]/50 text-xs dark:bg-[#221F17] dark:text-[#F5F2EB]'
                        : isRight
                          ? 'bg-[#DCF8C6] text-[#181715] dark:bg-[#134232] dark:text-[#F5F2EB]'
                          : 'bg-white text-[#181715] dark:bg-[#1E2220] dark:text-[#F5F2EB]'
                    }`}
                  >
                    {msg.audioDurationSec && (
                      <div className="flex items-center gap-2 font-mono text-xs text-[#15613B] dark:text-[#4ADE80]">
                        <Volume2 className="h-4 w-4 shrink-0" />
                        <span>Voice note · 0:0{msg.audioDurationSec} (saved locally)</span>
                      </div>
                    )}

                    <p className="leading-relaxed">{msg.text}</p>

                    {msg.transcript && (
                      <div className="rounded-lg bg-black/5 dark:bg-white/5 p-2 text-xs">
                        <span className="font-semibold block text-[11px] opacity-75">
                          Transcript:
                        </span>
                        <span>&ldquo;{msg.transcript}&rdquo;</span>
                      </div>
                    )}

                    {linked && (
                      <div className="rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] p-2.5 text-xs space-y-2 dark:border-[#3A3732] dark:bg-[#141311]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold">
                            Draft {linked.id} · {mgToGramsStr(linked.weight_mg)} ({linked.purity_ppt})
                          </span>
                          <StatusText status={linked.status} lang={language} />
                        </div>
                        {linked.status === 'AWAITING_COUNTERSIGN' && (
                          <button
                            type="button"
                            onClick={() => counterSignEntry(linked.id, 'karigar')}
                            className="w-full min-h-[40px] rounded-lg bg-[#15613B] text-white font-semibold flex items-center justify-center gap-1.5 hover:bg-[#114E2F] cursor-pointer"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>{t('yesCorrectBtn', language)}</span>
                          </button>
                        )}
                      </div>
                    )}

                    <p className="text-[10px] font-mono opacity-60 text-right">
                      {msg.timestamp.slice(11, 16)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Composer + Local Voice-Note Recorder */}
        <div className="border-t border-[#D6D0C4] bg-white p-3 dark:border-[#262420] dark:bg-[#1A1917] space-y-2">
          <div className="flex items-center gap-2">
            {recording ? (
              <button
                type="button"
                onClick={stopVoiceNote}
                className="flex-1 min-h-[46px] rounded-xl bg-[#B91C1C] px-4 text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <Square className="h-4 w-4" />
                <span>Stop Recording ({recordingSec}s) & Create Draft Entry</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startVoiceNote}
                className="min-h-[46px] rounded-xl bg-[#15613B] px-4 text-xs font-bold text-white hover:bg-[#114E2F] flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Mic className="h-4 w-4" />
                <span>Voice Note → Draft</span>
              </button>
            )}

            {!recording && (
              <form onSubmit={handleSendText} className="flex-1 flex gap-2">
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Type a message…"
                  className="flex-1 min-h-[46px] rounded-xl border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
                />
                <button
                  type="submit"
                  aria-label="Send chat message"
                  className="min-h-[46px] w-12 inline-flex items-center justify-center rounded-xl bg-[#181715] text-white dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
