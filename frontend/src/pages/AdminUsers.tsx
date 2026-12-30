import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  createAccessCode,
  createUser,
  listAccessCodes,
  listPasswordRequests,
  listUsers,
  resolvePasswordRequest,
  revokeAccessCode,
  updateUser,
  type AccessCodeInfo,
  type AdminUser,
  type PasswordRequest,
} from '../services/admin';
import type { UserRole } from '../services/auth';

function errorMessage(err: unknown, fallback: string): string {
  return (
    (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback
  );
}

export function AdminUsers({ onClose }: { onClose: () => void }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [requests, setRequests] = useState<PasswordRequest[]>([]);
  const [codes, setCodes] = useState<AccessCodeInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [newUser, setNewUser] = useState({ name: '', email: '', role: 'usuario' as UserRole });
  const [codeUserId, setCodeUserId] = useState('');
  const [codeHours, setCodeHours] = useState(24);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [u, r, c] = await Promise.all([
        listUsers(),
        listPasswordRequests(),
        listAccessCodes(),
      ]);
      setUsers(u);
      setRequests(r);
      setCodes(c);
      if (!codeUserId && u.length > 0) setCodeUserId(u[0].id);
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível carregar os dados administrativos.'));
    } finally {
      setLoading(false);
    }
  }, [codeUserId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function handleCreateUser(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const { temporaryPassword } = await createUser(newUser);
      setNotice(`Usuário criado. Senha temporária: ${temporaryPassword}`);
      setNewUser({ name: '', email: '', role: 'usuario' });
      await reload();
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível criar o usuário.'));
    }
  }

  async function handleToggleActive(user: AdminUser) {
    setError(null);
    try {
      await updateUser(user.id, { isActive: !user.isActive });
      await reload();
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível alterar o status.'));
    }
  }

  async function handleChangeRole(user: AdminUser, role: UserRole) {
    setError(null);
    try {
      await updateUser(user.id, { role });
      await reload();
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível alterar o perfil.'));
    }
  }

  async function handleResetPassword(user: AdminUser) {
    setError(null);
    const temp = `Sync#${Math.random().toString(36).slice(2, 10)}`;
    try {
      await updateUser(user.id, { password: temp });
      setNotice(`Senha de ${user.email} redefinida. Senha temporária: ${temp}`);
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível redefinir a senha.'));
    }
  }

  async function handleResolve(request: PasswordRequest) {
    setError(null);
    try {
      const { temporaryPassword } = await resolvePasswordRequest(request.id);
      setNotice(
        `Senha de ${request.userEmail} redefinida. Senha temporária: ${temporaryPassword}`,
      );
      await reload();
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível atender ao pedido.'));
    }
  }

  async function handleGenerateCode(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!codeUserId) {
      setError('Selecione um usuário.');
      return;
    }
    try {
      const { code, expiresAt } = await createAccessCode(codeUserId, codeHours);
      setNotice(`Código: ${code} — válido até ${new Date(expiresAt).toLocaleString('pt-BR')}`);
      await reload();
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível gerar o código.'));
    }
  }

  async function handleRevokeCode(id: string) {
    setError(null);
    try {
      await revokeAccessCode(id);
      await reload();
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível revogar o código.'));
    }
  }

  return (
    <div className="admin-overlay">
      <div className="admin-panel">
        <header className="admin-header">
          <h2>Administração</h2>
          <button type="button" className="admin-close" onClick={onClose}>
            Fechar
          </button>
        </header>

        {error && <p className="login-error">{error}</p>}
        {notice && <p className="login-notice">{notice}</p>}

        {loading ? (
          <p className="admin-muted">Carregando...</p>
        ) : (
          <>
            <section className="admin-section">
              <h3>Novo colaborador</h3>
              <form className="admin-form" onSubmit={handleCreateUser}>
                <input
                  placeholder="Nome"
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  required
                />
                <input
                  type="email"
                  placeholder="E-mail"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  required
                />
                <select
                  value={newUser.role}
                  onChange={(e) =>
                    setNewUser({ ...newUser, role: e.target.value as UserRole })
                  }
                >
                  <option value="usuario">Usuário</option>
                  <option value="gestor">Gestor</option>
                </select>
                <button type="submit">Criar</button>
              </form>
            </section>

            <section className="admin-section">
              <h3>Usuários ({users.length})</h3>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>E-mail</th>
                    <th>Perfil</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>
                        <select
                          value={u.role}
                          onChange={(e) => void handleChangeRole(u, e.target.value as UserRole)}
                        >
                          <option value="usuario">Usuário</option>
                          <option value="gestor">Gestor</option>
                        </select>
                      </td>
                      <td>{u.isActive ? 'Ativo' : 'Inativo'}</td>
                      <td className="admin-actions">
                        <button type="button" onClick={() => void handleToggleActive(u)}>
                          {u.isActive ? 'Desativar' : 'Ativar'}
                        </button>
                        <button type="button" onClick={() => void handleResetPassword(u)}>
                          Nova senha
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="admin-section">
              <h3>Pedidos de senha ({requests.length})</h3>
              {requests.length === 0 ? (
                <p className="admin-muted">Nenhum pedido pendente.</p>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Usuário</th>
                      <th>E-mail</th>
                      <th>Pedido em</th>
                      <th>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((r) => (
                      <tr key={r.id}>
                        <td>{r.userName}</td>
                        <td>{r.userEmail}</td>
                        <td>{new Date(r.createdAt).toLocaleString('pt-BR')}</td>
                        <td>
                          <button type="button" onClick={() => void handleResolve(r)}>
                            Gerar senha
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <section className="admin-section">
              <h3>Código temporário de acesso</h3>
              <form className="admin-form" onSubmit={handleGenerateCode}>
                <select value={codeUserId} onChange={(e) => setCodeUserId(e.target.value)}>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.email}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={codeHours}
                  onChange={(e) => setCodeHours(Number(e.target.value))}
                />
                <button type="submit">Gerar código</button>
              </form>

              {codes.length === 0 ? (
                <p className="admin-muted">Nenhum código gerado.</p>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Usuário</th>
                      <th>Validade</th>
                      <th>Usado</th>
                      <th>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {codes.map((c) => (
                      <tr key={c.id}>
                        <td>{c.userEmail}</td>
                        <td>{new Date(c.expiresAt).toLocaleString('pt-BR')}</td>
                        <td>{c.usedAt ? new Date(c.usedAt).toLocaleString('pt-BR') : 'Não'}</td>
                        <td>
                          <button type="button" onClick={() => void handleRevokeCode(c.id)}>
                            Revogar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}