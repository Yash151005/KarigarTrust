import { useState } from 'react';
import { CheckCircle2, KeyRound, LogOut, Phone, ShieldCheck, X } from 'lucide-react';
import { UserRole } from '../engine/types';
import { checkRateLimit } from '../engine/validation';
import { ROLE_LABELS, pickText } from '../i18n/translations';
import { isSupabaseConfigured, storageAdapter } from '../services/storageAdapter';
import { useLedgerStore } from '../store/useLedgerStore';

interface AuthOtpModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthOtpModal({ open, onClose }: AuthOtpModalProps) {
  const { language, role, setRole, authSession, setAuthSession } = useLedgerStore();

  const [phone, setPhone] = useState(authSession?.phone || '+91 98220 41108');
  const [selectedRole, setSelectedRole] = useState<UserRole>(authSession?.role || role);
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    const rl = checkRateLimit('send_phone_otp', 5, 60_000);
    if (!rl.allowed) {
      setErrorMsg(`Too many OTP attempts. Please wait ${rl.retryAfterSec}s.`);
      return;
    }

    setLoading(true);
    const res = await storageAdapter.sendPhoneOtp(phone);
    setLoading(false);

    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    setStatusMsg(res.message);
    setStep('otp');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const rl = checkRateLimit('verify_phone_otp', 8, 60_000);
    if (!rl.allowed) {
      setErrorMsg(`Rate limit reached. Try again in ${rl.retryAfterSec}s.`);
      return;
    }

    setLoading(true);
    const res = await storageAdapter.verifyPhoneOtp(phone, otp, selectedRole);
    setLoading(false);

    if (!res.ok || !res.session) {
      setErrorMsg(res.message);
      return;
    }
    setAuthSession(res.session);
    setRole(selectedRole);
    setStatusMsg(res.message);
    setOtp('');
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Phone OTP Sign In"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#D6D0C4] bg-[#FAF8F4] p-5 shadow-2xl dark:border-[#2E2C28] dark:bg-[#1A1917]">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E5DFD3] dark:border-[#262420]">
          <div>
            <p className="text-[11px] font-mono text-[#8A6608] dark:text-[#E7C65E]">
              {isSupabaseConfigured ? 'SUPABASE PHONE AUTH + OFFLINE FALLBACK' : 'DEMO / OFFLINE OTP MODE'}
            </p>
            <h2 className="font-serif text-xl font-semibold mt-0.5">
              Phone OTP Login (No Password)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#E5DFD3] hover:bg-[#F2EFE8] dark:border-[#2E2C28] dark:hover:bg-[#262420] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {authSession ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-[#15613B]/40 bg-[#ECFDF5] p-4 dark:bg-[#0D2818]">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#14532D] dark:text-[#86EFAC]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>Verified Session Active</span>
              </div>
              <dl className="mt-2.5 space-y-1 text-xs font-mono text-[#166534] dark:text-[#BBF7D0]">
                <div className="flex justify-between">
                  <dt>Phone:</dt>
                  <dd className="font-semibold">{authSession.phone}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Role:</dt>
                  <dd className="font-semibold">{pickText(ROLE_LABELS[authSession.role], language)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Auth Provider:</dt>
                  <dd>{authSession.mode === 'supabase_otp' ? 'Supabase Phone Auth' : 'Offline Simulated OTP'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Linked Shops:</dt>
                  <dd>{authSession.linkedShopIds.length} shops (Multi-tenant RLS)</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-[#E5DFD3] bg-white p-3.5 text-xs dark:border-[#262420] dark:bg-[#141311]">
              <p className="font-semibold flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#9A740E] dark:text-[#E7C65E]" />
                Multi-Shop Karigar Privacy
              </p>
              <p className="mt-1 text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                A karigar linked to multiple shops owns their own balance and Trust Profile. Other shops cannot view balances or trust history unless per-shop consent is granted in <code className="font-mono">trust_consents</code>.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAuthSession(null);
                  setStep('phone');
                  setStatusMsg(null);
                }}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-[#B91C1C]/50 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] dark:text-[#F87171] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[44px] rounded-lg bg-[#181715] text-xs font-semibold text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
              >
                Continue to Ledger
              </button>
            </div>
          </div>
        ) : step === 'phone' ? (
          <form onSubmit={handleSendOtp} className="mt-4 space-y-4">
            {errorMsg && (
              <div role="alert" className="rounded-lg border border-[#B91C1C]/40 bg-[#FEF2F2] p-3 text-xs font-semibold text-[#B91C1C]">
                {errorMsg}
              </div>
            )}

            <div>
              <label htmlFor="otp-phone" className="block text-xs font-semibold mb-1.5">
                Mobile Number (India +91)
              </label>
              <div className="relative">
                <Phone className="h-4 w-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="otp-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98220 41108"
                  className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-white pl-9 pr-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold mb-1.5">Role for this device</span>
              <div className="grid grid-cols-2 gap-2">
                {(['jeweller', 'munim', 'karigar', 'auditor'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSelectedRole(r)}
                    className={`min-h-[42px] rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                      selectedRole === r
                        ? 'border-[#C9A227] bg-[#181715] text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715]'
                        : 'border-[#D6D0C4] bg-white text-[#44403C] dark:border-[#3A3732] dark:bg-[#121110] dark:text-[#D6D3D1]'
                    }`}
                  >
                    {pickText(ROLE_LABELS[r], language)}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
              {isSupabaseConfigured
                ? 'Supabase keys detected: sends a real SMS OTP via Supabase Auth when online, or falls back to Demo OTP 4829 offline.'
                : 'Running in Demo/Offline Mode (no Supabase keys configured). Click Send OTP and enter code 4829.'}
            </p>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] rounded-xl bg-[#181715] text-sm font-semibold text-[#FAF8F4] hover:bg-[#2E2C28] dark:bg-[#C9A227] dark:text-[#181715] disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Sending OTP…' : 'Send OTP Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-4 space-y-4">
            {statusMsg && (
              <div className="rounded-lg border border-[#15613B]/40 bg-[#ECFDF5] p-3 text-xs font-medium text-[#14532D] dark:bg-[#0D2818] dark:text-[#86EFAC]">
                {statusMsg}
              </div>
            )}
            {errorMsg && (
              <div role="alert" className="rounded-lg border border-[#B91C1C]/40 bg-[#FEF2F2] p-3 text-xs font-semibold text-[#B91C1C]">
                {errorMsg}
              </div>
            )}

            <div>
              <label htmlFor="otp-code" className="block text-xs font-semibold mb-1.5">
                Enter OTP sent to <span className="font-mono">{phone}</span>
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="4829"
                  className="w-full min-h-[44px] rounded-lg border border-[#D6D0C4] bg-white pl-9 pr-3 font-mono text-base font-bold tracking-widest dark:border-[#3A3732] dark:bg-[#121110]"
                />
              </div>
              <button
                type="button"
                onClick={() => setOtp('4829')}
                className="mt-1.5 text-[11px] font-mono underline decoration-[#C9A227] text-[#8A6608] dark:text-[#E7C65E] cursor-pointer"
              >
                Auto-fill demo OTP (4829)
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep('phone')}
                className="min-h-[44px] rounded-lg border border-[#D6D0C4] px-4 text-xs font-semibold dark:border-[#3A3732] cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 min-h-[44px] rounded-xl bg-[#15613B] text-sm font-semibold text-white hover:bg-[#114E2F] disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Verifying…' : 'Verify & Sign In'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
