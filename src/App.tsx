import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { SystemProvider } from './context/SystemContext';
import { FarmerPortalPage } from './pages/FarmerPortalPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { PreparednessHubPage } from './pages/PreparednessHubPage';
import { ReliefHubPage } from './pages/ReliefHubPage';

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <SystemProvider>
          <BrowserRouter>
            <Routes>
              {/* Core 3-Page DeltaShield Architecture */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/farmer" element={<FarmerPortalPage />} />
              <Route path="/relief" element={<ReliefHubPage initialTab="emergency" />} />

              {/* Seamless Aliases into the 3 Core Pages */}
              <Route path="/map" element={<LandingPage />} />
              <Route path="/dashboard/flood-intelligence" element={<LandingPage />} />
              <Route path="/alerts" element={<LandingPage />} />
              <Route path="/dashboard/ai-intelligence" element={<LandingPage />} />
              <Route path="/dashboard/historical-events" element={<LandingPage />} />

              <Route path="/dashboard/claims" element={<FarmerPortalPage />} />

              <Route path="/emergency" element={<ReliefHubPage initialTab="emergency" />} />
              <Route path="/donate" element={<ReliefHubPage initialTab="donate" />} />
              <Route path="/dashboard/relief-transparency" element={<ReliefHubPage initialTab="donate" />} />
              <Route path="/community-reports" element={<ReliefHubPage initialTab="community" />} />
              <Route path="/reports" element={<ReliefHubPage initialTab="community" />} />
              <Route path="/volunteers" element={<ReliefHubPage initialTab="community" />} />
              <Route path="/admin" element={<ReliefHubPage initialTab="admin" />} />
              <Route path="/dashboard/reports" element={<ReliefHubPage initialTab="admin" />} />

              <Route path="/preparedness" element={<PreparednessHubPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SystemProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
