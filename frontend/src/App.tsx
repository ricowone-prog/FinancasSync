import { useEffect, useState } from 'react';
import { AdminUsers } from './pages/AdminUsers';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { getMe, logout, type SessionUser } from './services/auth';

export function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAdmin, setShowAdmin] = useState(false);

  useEffect(() => {
    getMe()
      .then(setUser)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="login-page">Carregando...</div>;
  if (!user) return <Login onLogin={setUser} />;

  return (
    <>
      <Dashboard />

      {user.role === 'gestor' && (
        <button className="logout-fab admin-fab" onClick={() => setShowAdmin(true)}>
          Admin
        </button>
      )}

      <button
        className="logout-fab"
        onClick={() => {
          void logout().then(() => setUser(null));
        }}
      >
        Sair — {user.name}
      </button>

      {showAdmin && <AdminUsers onClose={() => setShowAdmin(false)} />}
    </>
  );
}

export default App;