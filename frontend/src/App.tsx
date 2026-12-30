import { useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { useBranding } from './hooks/useBranding';
import { AdminUsers } from './pages/AdminUsers';
import { BrandingSettings } from './pages/BrandingSettings';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { getMe, logout, type SessionUser } from './services/auth';

export function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [branding, reloadBranding] = useBranding();
  const [showAdmin, setShowAdmin] = useState(false);
  const [showBranding, setShowBranding] = useState(false);

  useEffect(() => {
    getMe()
      .then(setUser)
      .finally(() => setLoading(false));
  }, []);

  function handleLogout() {
    void logout().then(() => {
      setUser(null);
      setShowAdmin(false);
      setShowBranding(false);
    });
  }

  if (loading) return <div className="login-page">Carregando...</div>;
  if (!user) return <Login onLogin={setUser} branding={branding} />;

  return (
    <div className="app-shell">
      <TopBar
        user={user}
        branding={branding}
        onOpenAdmin={() => setShowAdmin(true)}
        onOpenBranding={() => setShowBranding(true)}
        onLogout={handleLogout}
      />

      <main className="app-main">
        <Dashboard />
      </main>

      {showAdmin && <AdminUsers onClose={() => setShowAdmin(false)} />}
      {showBranding && (
        <BrandingSettings
          onClose={() => setShowBranding(false)}
          onSaved={() => void reloadBranding()}
        />
      )}
    </div>
  );
}

export default App;