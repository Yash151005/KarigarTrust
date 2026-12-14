import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileJson,
  Lock,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { SHOP_NAME } from '../../data/seedData';
import { buildSignedOrderAuditJson, checkRateLimit } from '../../engine/validation';
import { useLedgerStore } from '../../store/useLedgerStore';

const DPDP_COPY = {
  en: {
    subtitle: 'India Digital Personal Data Protection (DPDP) Act — Plain-Language Notice',
    title: 'Your Data, Your Consent, Your Control',
    whatStoredTitle: '1. What Is Stored',
    whatStoredBody:
      'Integer milligram weights, touch/purity (ppt), scale-display photos, timestamps, SHA-256 entry hashes, mobile number for OTP confirmation, and your explicit consent timestamps.',
    whoSeesTitle: '2. Who Can See Your Data',
    whoSeesBody:
      'Only the two parties to an entry (Shop Owner/Munim and the specific Karigar) can see that job-work record. A karigar working with multiple shops owns their own balance and Trust Profile — other shops cannot see it unless per-shop consent is turned ON (enforced by Postgres Row Level Security).',
    rightsTitle: '3. Withdraw Consent, Export, or Delete',
    rightsBody:
      'You can withdraw Trust Profile sharing at any time, download a full machine-readable JSON copy of your records, or submit an account deletion request. Personal identifiers (phone/name) are erased while anonymised SHA-256 ledger hashes remain intact for financial audit continuity.',
  },
  hi: {
    subtitle: 'भारत डिजिटल पर्सनल डेटा प्रोटेक्शन (DPDP) अधिनियम — सरल भाषा में सूचना',
    title: 'आपका डेटा, आपकी सहमति, आपका नियंत्रण',
    whatStoredTitle: '1. क्या डेटा सहेजा जाता है',
    whatStoredBody:
      'सटीक मिलीग्राम वजन, टच/शुद्धता (ppt), कांटे की फोटो, समय-मुहर, SHA-256 हैश, OTP पुष्टि के लिए मोबाइल नंबर और आपकी सहमति का रिकॉर्ड।',
    whoSeesTitle: '2. आपका डेटा कौन देख सकता है',
    whoSeesBody:
      'केवल वही दो पक्ष (दुकान मालिक/मुनीम और संबंधित कारीगर) उस जॉब-वर्क एंट्री को देख सकते हैं। कई दुकानों के साथ काम करने वाले कारीगर का बैलेंस और ट्रस्ट प्रोफाइल निजी रहता है — बिना अनुमति दूसरी दुकान नहीं देख सकती।',
    rightsTitle: '3. सहमति वापस लें, डेटा डाउनलोड या डिलीट करें',
    rightsBody:
      'आप कभी भी ट्रस्ट प्रोफाइल शेयरिंग बंद कर सकते हैं, अपने पूरे रिकॉर्ड की JSON कॉपी डाउनलोड कर सकते हैं, या अकाउंट डिलीट करने का अनुरोध भेज सकते हैं।',
  },
  mr: {
    subtitle: 'भारत डिजिटल पर्सनल डेटा प्रोटेक्शन (DPDP) कायदा — सोप्या भाषेतील सूचना',
    title: 'तुमचा डेटा, तुमची संमती, तुमचे नियंत्रण',
    whatStoredTitle: '1. कोणता डेटा साठवला जातो',
    whatStoredBody:
      'अचूक मिलिग्रॅम वजन, टच/शुद्धता (ppt), काट्याचा फोटो, वेळ, SHA-256 हॅश, OTP संमतीसाठी मोबाईल क्रमांक आणि तुमच्या संमतीची नोंद.',
    whoSeesTitle: '2. तुमचा डेटा कोण पाहू शकते',
    whoSeesBody:
      'फक्त त्या व्यवहारातील दोन पक्ष (दुकान मालक/मुनीम आणि संबंधित कारागीर) ती नोंद पाहू शकतात. अनेक दुकानांसाठी काम करणाऱ्या कारागीराचा बॅलन्स आणि ट्रस्ट प्रोफाइल खाजगी राहते — संमतीशिवाय इतर दुकान पाहू शकत नाही.',
    rightsTitle: '3. संमती मागे घ्या, डेटा डाउनलोड किंवा डिलीट करा',
    rightsBody:
      'तुम्ही कधीही ट्रस्ट प्रोफाइल शेअरिंग बंद करू शकता, तुमच्या संपूर्ण नोंदींची JSON प्रत डाउनलोड करू शकता किंवा खाते हटवण्याची विनंती पाठवू शकता.',
  },
};

export function PrivacyConsentPage() {
  const {
    language,
    karigars,
    orders,
    entries,
    settlements,
    disputes,
    authSession,
    deletionRequests,
    submitDeletionRequest,
  } = useLedgerStore();

  const copy = DPDP_COPY[language];
  const [selectedOrderId, setSelectedOrderId] = useState(orders[0]?.id || '');
  const [requesterPhone, setRequesterPhone] = useState(
    authSession?.phone || karigars[0]?.phone || '+91 98220 41108'
  );
  const [reason, setReason] = useState('Closing account / removing personal phone number');
  const [notice, setNotice] = useState<string | null>(null);

  const handleDownloadMyData = () => {
    const bundle = {
      schema: 'karigartrust.dpdp-data-export.v1',
      exportedAt: new Date().toISOString(),
      shopName: SHOP_NAME,
      session: authSession,
      karigarConsents: karigars.map((k) => ({
        id: k.id,
        name: k.name,
        phone: k.phone,
        trustSharingEnabled: k.trustSharingEnabled,
      })),
      orders,
      entries,
      settlements,
      disputes,
      deletionRequests,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `karigartrust-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Downloaded full DPDP personal data export (JSON).');
  };

  const handleDownloadSignedOrder = () => {
    const order = orders.find((o) => o.id === selectedOrderId);
    if (!order) return;
    const orderEntries = entries.filter((e) => e.orderId === order.id);
    const jsonStr = buildSignedOrderAuditJson(order, orderEntries, SHOP_NAME);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `karigartrust-signed-audit-${order.code.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice(`Downloaded cryptographically signed Audit JSON for order ${order.code}.`);
  };

  const handleDeletionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rl = checkRateLimit('dpdp_delete_request', 3, 60_000);
    if (!rl.allowed) {
      setNotice(`Rate limit active — wait ${rl.retryAfterSec}s before submitting again.`);
      return;
    }
    if (!requesterPhone.trim()) return;
    submitDeletionRequest(requesterPhone.trim(), reason.trim() || 'User requested deletion');
    setNotice(
      `Account deletion request logged for ${requesterPhone.trim()} (personal identifiers scheduled for erasure; anonymised ledger hashes preserved for audit).`
    );
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="pb-4 border-b border-[#E5DFD3] dark:border-[#262420]">
        <p className="text-xs font-mono text-[#15613B] dark:text-[#4ADE80] flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5" />
          <span>{copy.subtitle}</span>
        </p>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold mt-1">
          {copy.title}
        </h1>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-[#15613B]/40 bg-[#ECFDF5] p-4 text-xs font-semibold text-[#14532D] dark:bg-[#0D2818] dark:text-[#86EFAC] flex items-center gap-2"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* 3 Plain-Language DPDP Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917] space-y-2">
          <h2 className="font-serif text-base font-semibold">{copy.whatStoredTitle}</h2>
          <p className="text-xs text-[#44403C] dark:text-[#D6D3D1] leading-relaxed">
            {copy.whatStoredBody}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917] space-y-2">
          <h2 className="font-serif text-base font-semibold">{copy.whoSeesTitle}</h2>
          <p className="text-xs text-[#44403C] dark:text-[#D6D3D1] leading-relaxed">
            {copy.whoSeesBody}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5DFD3] bg-white p-5 dark:border-[#262420] dark:bg-[#1A1917] space-y-2">
          <h2 className="font-serif text-base font-semibold">{copy.rightsTitle}</h2>
          <p className="text-xs text-[#44403C] dark:text-[#D6D3D1] leading-relaxed">
            {copy.rightsBody}
          </p>
        </div>
      </div>

      {/* Data Portability & Signed Audit Export */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-[#D6D0C4] bg-white p-5 space-y-3 dark:border-[#2A2825] dark:bg-[#1A1917]">
          <div className="flex items-center gap-2">
            <Download className="h-5 w-5 text-[#15613B] dark:text-[#4ADE80]" />
            <h2 className="font-serif text-lg font-semibold">Download My Data (DPDP Export)</h2>
          </div>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
            Export a complete JSON archive of your ledger entries, orders, settlements, and consent history in one click. Works 100% offline.
          </p>
          <button
            type="button"
            onClick={handleDownloadMyData}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#15613B] px-4 text-xs font-semibold text-white hover:bg-[#114E2F] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Download My Data (.json)</span>
          </button>
        </section>

        <section className="rounded-2xl border border-[#D6D0C4] bg-white p-5 space-y-3 dark:border-[#2A2825] dark:bg-[#1A1917]">
          <div className="flex items-center gap-2">
            <FileJson className="h-5 w-5 text-[#9A740E] dark:text-[#E7C65E]" />
            <h2 className="font-serif text-lg font-semibold">Signed Order Audit Export</h2>
          </div>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
            Generate a SHA-256 signed JSON audit bundle for any single order — suitable for sarafa association mediation or accounting verification.
          </p>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Select order for signed audit export"
              value={selectedOrderId}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="flex-1 min-h-[44px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-xs font-mono dark:border-[#3A3732] dark:bg-[#121110]"
            >
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.code} ({o.status})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleDownloadSignedOrder}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#181715] px-4 text-xs font-semibold text-[#FAF8F4] dark:bg-[#C9A227] dark:text-[#181715] cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Export Signed JSON</span>
            </button>
          </div>
        </section>
      </div>

      {/* Delete My Account Request */}
      <section className="rounded-2xl border border-[#B91C1C]/35 bg-white p-5 space-y-4 dark:border-[#B91C1C]/40 dark:bg-[#1A1917]">
        <div className="flex items-center gap-2">
          <Trash2 className="h-5 w-5 text-[#B91C1C] dark:text-[#F87171]" />
          <h2 className="font-serif text-lg font-semibold">Delete My Account Request</h2>
        </div>
        <p className="text-xs text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
          Under India&apos;s DPDP Act, you may request deletion of your personal profile (name, phone number, device tokens). Cryptographic entry hashes in shared shop ledgers are anonymised rather than deleted so the counterparty&apos;s hash chain stays verifiable.
        </p>

        <form onSubmit={handleDeletionSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="del-phone" className="block text-xs font-semibold mb-1">
              Registered Mobile Number
            </label>
            <input
              id="del-phone"
              type="tel"
              required
              value={requesterPhone}
              onChange={(e) => setRequesterPhone(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 font-mono text-sm dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>
          <div>
            <label htmlFor="del-reason" className="block text-xs font-semibold mb-1">
              Reason (Optional)
            </label>
            <input
              id="del-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[#D6D0C4] bg-[#FAF8F4] px-3 text-sm dark:border-[#3A3732] dark:bg-[#121110]"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full min-h-[42px] rounded-xl bg-[#B91C1C] px-4 text-xs font-semibold text-white hover:bg-[#991B1B] cursor-pointer"
            >
              Submit Deletion Request
            </button>
          </div>
        </form>

        {deletionRequests.length > 0 && (
          <div className="pt-3 border-t border-[#EFECE4] dark:border-[#262420] space-y-2">
            <p className="text-xs font-semibold">Logged Deletion Requests ({deletionRequests.length})</p>
            {deletionRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs font-mono text-[#991B1B] dark:bg-[#2A1515] dark:text-[#FCA5A5] flex flex-wrap justify-between gap-2"
              >
                <span>
                  {req.id} · {req.phoneOrParty} · {req.reason}
                </span>
                <strong>{req.status}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
