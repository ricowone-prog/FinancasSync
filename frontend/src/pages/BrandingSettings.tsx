import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { getPublicSettings, updateSettings } from '../services/settings';

const MAX_BYTES = 900 * 1024;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo'));
    reader.readAsDataURL(file);
  });
}

export function BrandingSettings({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const [appName, setAppName] = useState('');
  const [logo, setLogo] = useState<string | null>(null);
  const [favicon, setFavicon] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    getPublicSettings()
      .then((s) => {
        setAppName(s.appName);
        setLogo(s.appLogo);
        setFavicon(s.appFavicon);
      })
      .catch(() => setError('Não foi possível carregar as configurações.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleFile(event: ChangeEvent<HTMLInputElement>, target: 'logo' | 'favicon') {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!file.type.startsWith('image/')) {
      setError('Selecione um arquivo de imagem.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('A imagem precisa ter menos de 900 KB.');
      return;
    }

    try {
      const dataUrl = await readAsDataUrl(file);
      if (target === 'logo') setLogo(dataUrl);
      else setFavicon(dataUrl);
    } catch {
      setError('Não foi possível ler a imagem.');
    } finally {
      event.target.value = '';
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      await updateSettings({ appName, appLogo: logo, appFavicon: favicon });
      setNotice('Configurações salvas.');
      onSaved();
    } catch (err) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Não foi possível salvar.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-overlay">
      <div className="admin-panel">
        <header className="admin-header">
          <h2>Configurações do aplicativo</h2>
          <button type="button" className="admin-close" onClick={onClose}>
            Fechar
          </button>
        </header>

        {loading ? (
          <p className="admin-muted">Carregando...</p>
        ) : (
          <form className="admin-form-col" onSubmit={handleSubmit}>
            {error && <p className="login-error">{error}</p>}
            {notice && <p className="login-notice">{notice}</p>}

            <label className="admin-label">
              Nome do aplicativo
              <input
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                maxLength={60}
                required
              />
            </label>

            <label className="admin-label">
              Logomarca
              <input type="file" accept="image/*" onChange={(e) => void handleFile(e, 'logo')} />
            </label>
            <div className="admin-preview">
              {logo ? (
                <img src={logo} alt="Prévia da logomarca" className="admin-preview-logo" />
              ) : (
                <span className="admin-muted">Nenhuma logomarca definida.</span>
              )}
              {logo && (
                <button type="button" className="admin-remove" onClick={() => setLogo(null)}>
                  Remover
                </button>
              )}
            </div>

            <label className="admin-label">
              Favicon (ícone da aba)
              <input type="file" accept="image/*" onChange={(e) => void handleFile(e, 'favicon')} />
            </label>
            <div className="admin-preview">
              {favicon ? (
                <img src={favicon} alt="Prévia do favicon" className="admin-preview-favicon" />
              ) : (
                <span className="admin-muted">Nenhum favicon definido.</span>
              )}
              {favicon && (
                <button type="button" className="admin-remove" onClick={() => setFavicon(null)}>
                  Remover
                </button>
              )}
            </div>

            <button type="submit" className="admin-save" disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar configurações'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}