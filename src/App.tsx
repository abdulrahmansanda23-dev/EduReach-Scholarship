import React from 'react';
import { EduReachProvider, useEduReach } from './context/EduReachContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OnboardingScreen, SplashScreen } from './components/SplashAndOnboarding';
import { AuthScreen } from './components/AuthScreen';
import { ConfigRequiredScreen } from './components/ConfigRequiredScreen';
import { MainShell } from './components/MainShell';

const EduReachRouter: React.FC = () => {
  const { stage, isAuthenticated, authLoading, isSupabaseBackend, isDemoSession } = useEduReach();

  if (!isSupabaseBackend && !isDemoSession) return <ConfigRequiredScreen />;
  if (stage === 'splash') return <SplashScreen />;
  if (stage === 'onboarding') return <OnboardingScreen />;
  if (stage === 'auth') return <AuthScreen />;
  if (authLoading && !isAuthenticated) return <SplashScreen />;
  if (!isAuthenticated) return <AuthScreen />;
  return <MainShell />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <EduReachProvider>
        <EduReachRouter />
      </EduReachProvider>
    </ErrorBoundary>
  );
}
