import { useCallback, useEffect, useState } from 'react';
import { getPublicSettings, type PublicSettings } from '../services/settings';

export const FALLBACK_BRANDING: PublicSettings = {
  appName: 'FinançasSync',
  appLogo: null,
  appFavicon: null,
};

export function applyBranding(settings: PublicSettings) {
  if (settings.appName) document.title = settings.appName;

  if (settings.appFavicon) {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = settings.appFavicon;
  }
}

export function useBranding(): [PublicSettings, () => Promise<void>] {
  const [branding, setBranding] = useState<PublicSettings>(FALLBACK_BRANDING);

  const reload = useCallback(async () => {
    try {
      const settings = await getPublicSettings();
      setBranding(settings);
      applyBranding(settings);
    } catch {
      setBranding(FALLBACK_BRANDING);
      applyBranding(FALLBACK_BRANDING);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return [branding, reload];
}