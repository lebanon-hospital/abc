'use client'

import { createContext, useContext } from 'react'
import type { GeneralSettings } from '@/lib/site-settings'

const SiteContext = createContext<GeneralSettings | null>(null)

/** Provides dashboard-editable contact info / socials to client components. */
export function SiteProvider({ value, children }: { value: GeneralSettings; children: React.ReactNode }) {
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>
}

export function useSite(): GeneralSettings {
  const value = useContext(SiteContext)
  if (!value) throw new Error('useSite must be used inside <SiteProvider>')
  return value
}
