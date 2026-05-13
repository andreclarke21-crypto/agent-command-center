'use client'

import { useEcosystem } from './EcosystemProvider'

export function EmergencyMode({ children }: { children: React.ReactNode }) {
  const { activeAgents, agentStatus } = useEcosystem()
  const redActive = activeAgents.includes('red') && agentStatus.red !== 'sleeping'

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {children}

      {redActive && (
        <>
          {/* Viewport pulsing red border */}
          <div
            className="pointer-events-none absolute inset-0 z-50 nx-anim-emergency"
            style={{
              border: '2px solid rgba(255, 45, 85, 0.7)',
            }}
          />
          {/* Alert tag in top-left */}
          <div
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-50 nx-header"
            style={{
              transform: 'translate(-50%, 6px)',
              padding: '4px 14px',
              fontSize: '10px',
              color: '#fff',
              background: 'rgba(255,45,85,0.85)',
              boxShadow: '0 0 18px rgba(255,45,85,0.7)',
              letterSpacing: '0.3em',
              animation: 'nx-blink 1s ease-in-out infinite',
            }}
          >
            ALERT // Security Breach Detected
          </div>
        </>
      )}
    </div>
  )
}
