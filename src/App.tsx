import { useState } from 'react';
import { AuthView } from './components/auth/AuthView';
import { EnterpriseDashboard } from './components/enterprise/EnterpriseDashboard';
import { IndividualDashboard } from './components/individual/IndividualDashboard';
import { LandingPage } from './components/landing/LandingPage';
import { UserRole, UserSession } from './types';

type AppView = 'landing' | 'auth' | 'dashboard';

export function App() {
  const [view, setView] = useState<AppView>('landing');
  const [selectedRole, setSelectedRole] = useState<UserRole>('individual');
  const [session, setSession] = useState<UserSession | null>(null);

  const handleSelectRole = (role: UserRole) => {
    setSelectedRole(role);
    setView('auth');
  };

  const handleLoginSuccess = (userSession: UserSession) => {
    setSession(userSession);
    setView('dashboard');
  };

  const handleLogout = () => {
    setSession(null);
    setView('landing');
  };

  if (view === 'landing') {
    return <LandingPage onSelectRole={handleSelectRole} />;
  }

  if (view === 'auth') {
    return (
      <AuthView
        role={selectedRole}
        onBack={() => setView('landing')}
        onSwitchRole={(role) => setSelectedRole(role)}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  if (session?.role === 'enterprise') {
    return <EnterpriseDashboard user={session} onLogout={handleLogout} />;
  }

  if (session?.role === 'individual') {
    return <IndividualDashboard user={session} onLogout={handleLogout} />;
  }

  return <LandingPage onSelectRole={handleSelectRole} />;
}

export default App;
