import { api } from './api';
import type { UserRole } from './auth';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface PasswordRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  status: 'PENDING' | 'RESOLVED';
  createdAt: string;
}

export interface AccessCodeInfo {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
}

export async function listUsers(): Promise<AdminUser[]> {
  const { data } = await api.get('/admin/users');
  return data.data;
}

export async function createUser(payload: {
  name: string;
  email: string;
  role: UserRole;
}): Promise<{ user: AdminUser; temporaryPassword: string }> {
  const { data } = await api.post('/admin/users', payload);
  return data.data;
}

export async function updateUser(
  id: string,
  payload: { name?: string; role?: UserRole; isActive?: boolean; password?: string },
): Promise<AdminUser> {
  const { data } = await api.patch(`/admin/users/${id}`, payload);
  return data.data;
}

export async function listPasswordRequests(): Promise<PasswordRequest[]> {
  const { data } = await api.get('/admin/password-requests');
  return data.data;
}

export async function resolvePasswordRequest(
  id: string,
): Promise<{ temporaryPassword: string; user: AdminUser }> {
  const { data } = await api.post(`/admin/password-requests/${id}/resolve`);
  return data.data;
}

export async function listAccessCodes(): Promise<AccessCodeInfo[]> {
  const { data } = await api.get('/admin/access-codes');
  return data.data;
}

export async function createAccessCode(
  userId: string,
  hours: number,
): Promise<{ code: string; expiresAt: string }> {
  const { data } = await api.post('/admin/access-codes', { userId, hours });
  return data.data;
}

export async function revokeAccessCode(id: string): Promise<void> {
  await api.delete(`/admin/access-codes/${id}`);
}