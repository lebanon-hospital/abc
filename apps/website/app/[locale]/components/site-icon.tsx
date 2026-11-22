import { Award, Building2, HeartPulse, Microscope, ShieldCheck, Stethoscope, Syringe, Users, type LucideProps } from 'lucide-react'
import type { IconName } from '@/lib/site-settings'

const icons = {
  award: Award,
  'heart-pulse': HeartPulse,
  users: Users,
  stethoscope: Stethoscope,
  microscope: Microscope,
  'shield-check': ShieldCheck,
  syringe: Syringe,
  'building-2': Building2,
} satisfies Record<IconName, React.ComponentType<LucideProps>>

/** Renders an icon chosen in the dashboard; unknown names fall back to a stethoscope. */
export function SiteIcon({ name, ...props }: { name: IconName } & LucideProps) {
  const Icon = icons[name] ?? Stethoscope
  return <Icon {...props} />
}
