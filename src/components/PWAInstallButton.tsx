import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export function PWAInstallButton({ compact = false, className = '' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#C9A227] bg-[#C9A227]/15 font-semibold text-[#8A6608] hover:bg-[#C9A227]/25 dark:text-[#E7C65E] whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs min-h-[36px]' : 'px-3.5 py-2 text-xs min-h-[40px]'
        } ${className}`}
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  // Fallback for iOS Safari or browsers where beforeinstallprompt hasn't fired yet
  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D6D0C4] bg-white font-semibold text-[#44403C] hover:bg-[#F2EFE8] dark:border-[#3A3732] dark:bg-[#1B1A18] dark:text-[#D6D3D1] whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs min-h-[36px]' : 'px-3.5 py-2 text-xs min-h-[40px]'
        } ${className}`}
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{isIOS ? 'Install (iOS)' : 'Install PWA'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-[#D6D0C4] bg-white p-5 shadow-2xl dark:border-[#2E2C28] dark:bg-[#1A1917] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold">
                Install KarigarTrust Offline
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="p-1.5 rounded-lg hover:bg-[#F2EFE8] dark:hover:bg-[#262420] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {isIOS ? (
              <p className="text-xs text-[#44403C] dark:text-[#D6D3D1] leading-relaxed">
                1. Tap the <strong>Share</strong> icon in Safari.<br />
                2. Scroll down and choose <strong>Add to Home Screen</strong>.<br />
                3. KarigarTrust launches fullscreen and saves entries offline.
              </p>
            ) : (
              <p className="text-xs text-[#44403C] dark:text-[#D6D3D1] leading-relaxed">
                Open your browser menu (<strong>⋮</strong>) and tap{' '}
                <strong>Install KarigarTrust</strong> or{' '}
                <strong>Add to Home Screen</strong>. Service worker caching is active so the ledger works with zero internet.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[42px] rounded-xl bg-[#181715] text-xs font-semibold text-white dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
