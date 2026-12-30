import type { SessionUser } from '../services/auth';
import type { PublicSettings } from '../services/settings';

interface TopBarProps {
  user: SessionUser;
  branding: PublicSettings;
  onOpenAdmin: () => void;
  onOpenBranding: () => void;
  onLogout: () => void;
}

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function TopBar({
  user,
  branding,
  onOpenAdmin,
  onOpenBranding,
  onLogout,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-brand">
        {branding.appLogo ? (
          <img className="topbar-logo" src={branding.appLogo} alt={branding.appName} />
        ) : (
          <span className="topbar-logo topbar-logo-fallback">
            {branding.appName.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="topbar-title">{branding.appName}</span>
      </div>

      <div className="topbar-actions">
        {user.role === 'gestor' && (
          <>
            <button type="button" className="topbar-btn" onClick={onOpenBranding}>
              Configurações
            </button>
            <button type="button" className="topbar-btn" onClick={onOpenAdmin}>
              Admin
            </button>
          </>
        )}

        <span className="topbar-user">
          <span className="topbar-avatar">{initialsOf(user.name) || '?'}</span>
          <span className="topbar-username">{user.name}</span>
        </span>

        <button type="button" className="topbar-btn topbar-btn-danger" onClick={onLogout}>
          Sair
        </button>
      </div>
    </header>
  );
}