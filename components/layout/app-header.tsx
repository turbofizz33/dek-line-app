'use client'

import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

interface AppHeaderProps {
  title: string
  backHref?: string
  right?: ReactNode
  primaryColor?: string
  secondaryColor?: string
  accentColor?: string
}

const C = {
  primary: '#132f38',
  secondary: '#2a7b88',
  accent: '#7ecfd6',
}

export function AppHeader({
  title,
  backHref,
  right,
  primaryColor = C.primary,
  secondaryColor = C.secondary,
  accentColor = C.accent,
}: AppHeaderProps) {
  return (
    <div
      style={{
        background: primaryColor,
        padding: '14px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        borderBottom: `2px solid ${secondaryColor}88`,
        position: 'sticky',
        top: 0,
        zIndex: 20,
      }}
    >
      {backHref && (
        <Link
          href={backHref}
          style={{
            background: `${secondaryColor}33`,
            color: accentColor,
            borderRadius: 8,
            padding: '8px 10px',
            display: 'flex',
            alignItems: 'center',
            textDecoration: 'none',
          }}
        >
          <ArrowLeft size={20} strokeWidth={2.5} />
        </Link>
      )}
      <span
        style={{
          fontSize: 20,
          fontWeight: 900,
          letterSpacing: '1.5px',
          textTransform: 'uppercase',
          fontStyle: 'italic',
          flex: 1,
          color: '#e0f0f3',
        }}
      >
        {title}
      </span>
      {right}
    </div>
  )
}
