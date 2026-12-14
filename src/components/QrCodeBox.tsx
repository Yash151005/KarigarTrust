import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeBoxProps {
  value: string;
  size?: number;
  label?: string;
}

export function QrCodeBox({ value, size = 128, label }: QrCodeBoxProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      color: { dark: '#181715', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) {
          setDataUrl(url);
          setError(false);
        }
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  if (error) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center border border-[#D6D0C4] bg-white p-2 text-center text-[11px] font-mono text-[#57534E]"
      >
        QR unavailable
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="animate-pulse rounded-md border border-[#E5DFD3] bg-[#F2EFE8] dark:border-[#2A2825] dark:bg-[#22201D]"
        aria-label="Generating QR code"
      />
    );
  }

  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <div className="rounded-lg border border-[#D6D0C4] bg-white p-2">
        <img
          src={dataUrl}
          alt={label || 'Verification QR code'}
          width={size}
          height={size}
          className="block"
        />
      </div>
      {label && (
        <span className="text-[11px] font-mono text-[#57534E] dark:text-[#A8A29E]">
          {label}
        </span>
      )}
    </div>
  );
}
