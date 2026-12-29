"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { DEFAULT_SITE_SETTINGS, type SiteSettingsDTO } from "@/lib/site-settings";

interface SiteSettingsContextValue {
  settings: SiteSettingsDTO;
  setSettings: (next: SiteSettingsDTO) => void;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue>({
  settings: DEFAULT_SITE_SETTINGS,
  setSettings: () => {},
});

export function SiteSettingsProvider({
  initialSettings,
  children,
}: {
  initialSettings: SiteSettingsDTO;
  children: ReactNode;
}) {
  const [settings, setSettings] = useState<SiteSettingsDTO>(initialSettings);

  return (
    <SiteSettingsContext.Provider value={{ settings, setSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings(): SiteSettingsContextValue {
  return useContext(SiteSettingsContext);
}
