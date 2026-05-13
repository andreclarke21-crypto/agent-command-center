'use client'

import { useEffect, useState } from 'react'
import { useEcosystem } from './EcosystemProvider'

function formatUptime(ms: number): string {
  const s = Math.floor(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export function TopNav() {
  const { agentStatus, activeAgents, telemetry, isProcessing } = useEcosystem()
  const [now, setNow] = useState<Date | null>(null)
  const [uptime, setUptime] = useState('00:00:00')

  useEffect(() => {
    setNow(new Date())
    setUptime(formatUptime(Date.now() - telemetry.mountTime))
    const id = setInterval(() => {
      setNow(new Date())
      setUptime(formatUptime(Date.now() - telemetry.mountTime))
    }, 1000)
    return () => clearInterval(id)
  }, [telemetry.mountTime])

  const redActive = activeAgents.includes('red') && agentStatus.red !== 'sleeping'
  const onlineCount = (Object.values(agentStatus) as string[]).filter(s => s !== 'sleeping').length

  const threatLevel = redActive ? 'CRITICAL' : isProcessing ? 'ELEVATED' : 'NOMINAL'
  const threatColor = redActive
    ? 'var(--nx-red)'
    : isProcessing
      ? 'var(--nx-orange)'
      : 'var(--nx-green)'

  const dateStr = now
    ? now.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }).toUpperCase()
    : '---'
  const timeStr = now
    ? now.toLocaleTimeString('en-US', { hour12: false })
    : '--:--:--'

  return (
    <header
      className="relative shrink-0 nx-panel-strong overflow-hidden"
      style={{
        borderTop: 'none',
        borderLeft: 'none',
        borderRight: 'none',
        borderBottom: '1px solid var(--nx-border-strong)',
        boxShadow: '0 1px 0 rgba(0,212,255,0.15), 0 8px 24px rgba(0,0,0,0.5)',
      }}
    >
      <div className="relative flex items-center justify-between px-6 py-3 text-[11px]">
        {/* LEFT */}
        <div className="flex items-center gap-3 min-w-[320px]">
          <div
            className="w-2 h-2 rounded-full nx-anim-pulse-dot"
            style={{ background: 'var(--nx-cyan)', color: 'var(--nx-cyan)' }}
          />
          <span className="nx-header text-[11px]" style={{ color: 'var(--nx-cyan)' }}>
            NEXUS
          </span>
          <span style={{ color: 'var(--nx-text-dim)' }}>//</span>
          <span className="nx-header text-[11px]" style={{ color: 'var(--nx-text)' }}>
            Agent Command System
          </span>
          <span style={{ color: 'var(--nx-text-dim)', letterSpacing: '0.1em' }}>v2.1</span>
        </div>

        {/* CENTER */}
        <div className="flex items-center gap-6 nx-mono">
          <div className="flex items-baseline gap-2">
            <span style={{ color: 'var(--nx-text-dim)' }}>{dateStr}</span>
            <span
              className="text-base font-semibold tabular-nums"
              style={{ color: 'var(--nx-cyan)', textShadow: '0 0 8px rgba(0,212,255,0.5)' }}
            >
              {timeStr}
            </span>
          </div>
          <div
            className="flex items-center gap-2 px-3 py-1 border"
            style={{ borderColor: threatColor, background: 'rgba(0,16,32,0.6)' }}
          >
            <div
              className="w-1.5 h-1.5 rounded-full nx-anim-pulse-dot"
              style={{ background: threatColor, color: threatColor }}
            />
            <span style={{ color: 'var(--nx-text-dim)' }} className="nx-header">
              Threat
            </span>
            <span className="nx-header font-bold" style={{ color: threatColor }}>
              {threatLevel}
            </span>
          </div>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-4 nx-mono min-w-[320px] justify-end">
          <div className="flex items-center gap-1.5">
            <span style={{ color: 'var(--nx-text-dim)' }} className="nx-header text-[10px]">
              Uptime
            </span>
            <span className="tabular-nums" style={{ color: 'var(--nx-text)' }}>
              {uptime}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span style={{ color: 'var(--nx-text-dim)' }} className="nx-header text-[10px]">
              Agents
            </span>
            <span style={{ color: 'var(--nx-green)' }} className="tabular-nums">
              {onlineCount}/5
            </span>
          </div>
          <div
            className="flex items-center gap-1.5 px-2 py-1 border"
            style={{ borderColor: 'var(--nx-border)', background: 'rgba(0,16,32,0.5)' }}
          >
            <div
              className="w-1.5 h-1.5 rounded-full nx-anim-pulse-dot"
              style={{ background: 'var(--nx-green)', color: 'var(--nx-green)' }}
            />
            <span className="nx-header text-[10px]" style={{ color: 'var(--nx-text-dim)' }}>
              API
            </span>
            <span className="nx-header text-[10px]" style={{ color: 'var(--nx-green)' }}>
              LINK
            </span>
          </div>
        </div>
      </div>

      {/* Bottom border glow */}
      <div
        className="absolute bottom-0 left-0 right-0 h-px pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, var(--nx-cyan) 50%, transparent 100%)',
          boxShadow: '0 0 8px rgba(0,212,255,0.7)',
        }}
      />

      {/* Subtle horizontal scan line */}
      <div
        className="absolute top-0 left-0 w-[40%] h-full pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(0,212,255,0.06) 50%, transparent 100%)',
          animation: 'nx-scan-h 9s linear infinite',
        }}
      />
    </header>
  )
}
