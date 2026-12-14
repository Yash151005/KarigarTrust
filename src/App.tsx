import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { AboutTruthPage } from './pages/AboutTruthPage';
import { LandingPage } from './pages/LandingPage';
import { PresenterModePage } from './pages/PresenterModePage';
import { AgentLogPage } from './pages/app/AgentLogPage';
import { DashboardPage } from './pages/app/DashboardPage';
import { DeveloperPage } from './pages/app/DeveloperPage';
import { DisputesPage } from './pages/app/DisputesPage';
import { FieldNotesPage } from './pages/app/FieldNotesPage';
import { JudgeQaPage } from './pages/app/JudgeQaPage';
import { KarigarChatPage } from './pages/app/KarigarChatPage';
import { KarigarConfirmPage } from './pages/app/KarigarConfirmPage';
import { NewIssuePage } from './pages/app/NewIssuePage';
import { OrdersRiskPage } from './pages/app/OrdersRiskPage';
import { PilotTrackerPage } from './pages/app/PilotTrackerPage';
import { PrivacyConsentPage } from './pages/app/PrivacyConsentPage';
import { ReturnGhatPage } from './pages/app/ReturnGhatPage';
import { RoiPricingPage } from './pages/app/RoiPricingPage';
import { SettlementsPage } from './pages/app/SettlementsPage';
import { SplitScreenPage } from './pages/app/SplitScreenPage';
import { TrustProfilePage } from './pages/app/TrustProfilePage';
import { VerifyStatementPage } from './pages/app/VerifyStatementPage';
import { WhatIfGhatPage } from './pages/app/WhatIfGhatPage';
import { listenStateSync, storageAdapter } from './services/storageAdapter';
import { useLedgerStore } from './store/useLedgerStore';

export default function App() {
  const { theme, highContrast, fontScale, language } = useLedgerStore();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('high-contrast', highContrast);
    root.classList.remove('font-scale-large', 'font-scale-xlarge');
    if (fontScale === 'large') root.classList.add('font-scale-large');
    if (fontScale === 'xlarge') root.classList.add('font-scale-xlarge');
    root.lang = language;
  }, [theme, highContrast, fontScale, language]);

  // Cross-tab offline BroadcastChannel rehydration + online queue flush + Supabase Realtime listener
  useEffect(() => {
    const unsubBroadcast = listenStateSync(() => {
      void useLedgerStore.persist.rehydrate();
    });

    const handleOnline = () => {
      void useLedgerStore.getState().syncNow();
    };
    window.addEventListener('online', handleOnline);

    const unsubRealtime = storageAdapter.subscribeRealtimeLedger(
      'shop-deshpande-pune',
      () => {
        void useLedgerStore.getState().syncNow();
      }
    );

    return () => {
      unsubBroadcast();
      unsubRealtime();
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/verify" element={<VerifyStatementPage />} />
        <Route path="/present" element={<PresenterModePage />} />
        <Route path="/about" element={<AboutTruthPage />} />
        <Route path="/app" element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="split" element={<SplitScreenPage />} />
          <Route path="issue" element={<NewIssuePage />} />
          <Route path="confirm" element={<KarigarConfirmPage />} />
          <Route path="return" element={<ReturnGhatPage />} />
          <Route path="orders" element={<OrdersRiskPage />} />
          <Route path="settlements" element={<SettlementsPage />} />
          <Route path="disputes" element={<DisputesPage />} />
          <Route path="trust" element={<TrustProfilePage />} />
          <Route path="chat" element={<KarigarChatPage />} />
          <Route path="whatif" element={<WhatIfGhatPage />} />
          <Route path="agents" element={<AgentLogPage />} />
          <Route path="field-notes" element={<FieldNotesPage />} />
          <Route path="roi" element={<RoiPricingPage />} />
          <Route path="pilot" element={<PilotTrackerPage />} />
          <Route path="privacy" element={<PrivacyConsentPage />} />
          <Route path="judge-qa" element={<JudgeQaPage />} />
          <Route path="developer" element={<DeveloperPage />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
