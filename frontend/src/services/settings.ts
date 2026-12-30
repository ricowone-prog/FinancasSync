import { api } from './api';

export interface PublicSettings {
  appName: string;
  appLogo: string | null;
  appFavicon: string | null;
}

export interface UpdateSettingsPayload {
  appName?: string;
  appLogo?: string | null;
  appFavicon?: string | null;
}

export async function getPublicSettings(): Promise<PublicSettings> {
  const { data } = await api.get('/settings');
  return data.data;
}

export async function updateSettings(payload: UpdateSettingsPayload): Promise<PublicSettings> {
  const { data } = await api.put('/admin/settings', payload);
  return data.data;
}