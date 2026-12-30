New-File 'frontend\src\App.tsx' @'
import { useEffect, useState } from 'react';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';
import { getMe, logout, type SessionUser } from './services/auth';

export function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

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
      <button
        className="logout-fab"
        onClick={() => {
          void logout().then(() => setUser(null));
        }}
      >
        Sair — {user.name}
      </button>
    </>
  );
}

export default App;
'@