import { mgToGramsStr } from '../engine/math';
import { Language } from '../engine/types';

function sanitizePhoneDigits(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

/**
 * Builds a zero-paid-API WhatsApp deep link (https://wa.me/...) with a pre-filled
 * Hindi / Marathi / English confirmation message and direct browser confirmation URL.
 */
export function buildWhatsAppConfirmLink(params: {
  phone: string;
  karigarName: string;
  karigarNameDevanagari: string;
  weightMg: number;
  purityPpt: number;
  categoryLabel: string;
  entryId: string;
  lang: Language;
}): { url: string; message: string; confirmPageUrl: string } {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://karigartrust.app';
  const confirmPageUrl = `${origin}/app/confirm?entry=${encodeURIComponent(params.entryId)}`;
  const wt = mgToGramsStr(params.weightMg);
  const karat =
    params.purityPpt === 916
      ? '22K (916)'
      : params.purityPpt === 999
        ? '24K (999)'
        : `${params.purityPpt} touch`;

  let message: string;
  if (params.lang === 'hi') {
    message = `नमस्ते ${params.karigarNameDevanagari} जी, आपको ${wt}, ${karat}, ${params.categoryLabel} के लिए सोना मिला है। कृपया नीचे दिए लिंक पर एक टैप में पुष्टि करें ("हाँ, सही है"):\n${confirmPageUrl}`;
  } else if (params.lang === 'mr') {
    message = `नमस्कार ${params.karigarNameDevanagari} जी, तुम्हाला ${wt}, ${karat}, ${params.categoryLabel} साठी सोने मिळाले आहे. कृपया खालील लिंकवर एक टॅप करून संमती द्या ("हो, बरोबर आहे"):\n${confirmPageUrl}`;
  } else {
    message = `Namaste ${params.karigarName} ji, aapko ${wt}, ${karat}, ${params.categoryLabel} ke liye mila hai. Confirm in browser (no app install needed):\n${confirmPageUrl}`;
  }

  const digits = sanitizePhoneDigits(params.phone);
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  return { url, message, confirmPageUrl };
}

/**
 * Builds a zero-paid-API WhatsApp onboarding invite link for a karigar.
 */
export function buildWhatsAppInviteLink(params: {
  phone: string;
  karigarName: string;
  shopName: string;
  lang: Language;
}): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://karigartrust.app';
  const appUrl = `${origin}/app/confirm`;
  const msg =
    params.lang === 'mr'
      ? `नमस्कार ${params.karigarName} जी, ${params.shopName} आता KarigarTrust दुहेरी सोन्याचे लेजर वापरत आहे. कोणतेही अ‍ॅप इन्स्टॉल न करता तुमचे हिशोब पहा: ${appUrl}`
      : params.lang === 'hi'
        ? `नमस्ते ${params.karigarName} जी, ${params.shopName} अब KarigarTrust साझा गोल्ड लेजर इस्तेमाल कर रहा है। बिना ऐप इंस्टॉल किए अपना खाता देखें: ${appUrl}`
        : `Namaste ${params.karigarName} ji, ${params.shopName} now tracks job-work on KarigarTrust two-sided gold ledger. View & confirm directly in your browser (no app install): ${appUrl}`;
  return `https://wa.me/${sanitizePhoneDigits(params.phone)}?text=${encodeURIComponent(msg)}`;
}
