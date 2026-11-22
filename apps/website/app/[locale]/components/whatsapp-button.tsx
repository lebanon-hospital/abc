'use client'

import { motion } from 'framer-motion'
import { FaWhatsapp } from 'react-icons/fa6'
import { useSite } from './site-context'
import { waLink } from '@/lib/site-settings'

export function WhatsappButton({ label }: { label: string }) {
  const site = useSite()
  return (
    <motion.a
      href={waLink(site.whatsapp)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      initial={false}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.94 }}
      className="fixed bottom-[calc(88px+env(safe-area-inset-bottom))] lg:bottom-5 z-40 flex size-13 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20 ltr:right-5 rtl:left-5"
    >
      <FaWhatsapp className="size-7" />
      <span className="absolute inline-flex h-full w-full -z-10 animate-ping rounded-full bg-[#25D366] opacity-25" />
    </motion.a>
  )
}
