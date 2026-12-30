New-File 'frontend\src\services\auth.ts' @'
import { api } from './api';

export type UserRole = 'gestor' | 'usuario';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  mustChangePassword: boolean;
}

export async function login(email: string, password: string): Promise<SessionUser> {
  const { data } = await api.post('/auth/login', { email, password });
  return data.data;
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout');
}

export async function getMe(): Promise<SessionUser | null> {
  try {
    const { data } = await api.get('/auth/me');
    return data.data;
  } catch {
    return null;
  }
}
'@