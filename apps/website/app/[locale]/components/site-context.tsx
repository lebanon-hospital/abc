'use client'

import { createContext, useContext } from 'react'
import type { GeneralSettings, NavigationSettings } from '@/lib/site-settings'

export type SiteContextValue = GeneralSettings & { navigation: NavigationSettings }

const SiteContext = createContext<SiteContextValue | null>(null)

/** Provides dashboard-editable contact info / socials to client components. */
export function SiteProvider({ value, children }: { value: SiteContextValue; children: React.ReactNode }) {
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>
}

export function useSite(): SiteContextValue {
  const value = useContext(SiteContext)
  if (!value) throw new Error('useSite must be used inside <SiteProvider>')
  return value
}
