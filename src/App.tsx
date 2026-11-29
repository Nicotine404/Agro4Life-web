/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiagnosisPage } from './pages/DiagnosisPage';
import { AiAnalysisPage } from './pages/AiAnalysisPage';
import { CommunityPage } from './pages/CommunityPage';
import { AgroPocketPage } from './pages/AgroPocketPage';
import { AlertsPage } from './pages/AlertsPage';
import { ProfilePage } from './pages/ProfilePage';

const AppRouter: React.FC = () => {
  const { route } = useApp();

  switch (route) {
    case 'auth':
      return <AuthPage />;
    case 'dashboard':
      return <DashboardPage />;
    case 'diagnosis':
      return <DiagnosisPage />;
    case 'analysis':
      return <AiAnalysisPage />;
    case 'community':
      return <CommunityPage />;
    case 'agropocket':
      return <AgroPocketPage />;
    case 'alerts':
      return <AlertsPage />;
    case 'profile':
      return <ProfilePage />;
    case 'landing':
    default:
      return <LandingPage />;
  }
};

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
