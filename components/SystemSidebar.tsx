'use client'

import { useEffect, useState } from 'react'
import { AGENT_LIST, AGENTS } from '@/lib/agents'
import { useEcosystem } from './EcosystemProvider'
import type { AgentId, AgentStatus } from '@/lib/types'

function statusLabel(s: AgentStatus): string {
  if (s === 'sleeping') return 'STANDBY'
  if (s === 'thinking') return 'ACTIVE'
  if (s === 'done') return 'ACTIVE'
  return 'ONLINE'
}

function statusColor(s: AgentStatus, agentColor: string): string {
  if (s === 'sleeping') return 'rgba(120,140,160,0.6)'
  if (s === 'thinking' || s === 'done') return agentColor
  return 'var(--nx-green)'
}

// Deterministic-ish fake response time per agent (slowly drifts)
function useFakeResponseTime(seed: number, base: number): number {
  const [ms, setMs] = useState(base)
  useEffect(() => {
    const drift = () => {
      const wobble = Math.sin((Date.now() / 800) + seed) * 12
      setMs(Math.max(40, Math.round(base + wobble + (Math.random() - 0.5) * 8)))
    }
    drift()
    const id = setInterval(drift, 1400)
    return () => clearInterval(id)
  }, [seed, base])
  return ms
}

function PanelHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <div
        className="w-1 h-3"
        style={{ background: 'var(--nx-cyan)', boxShadow: '0 0 6px var(--nx-cyan)' }}
      />
      <h3 className="nx-header text-[10px]" style={{ color: 'var(--nx-cyan)' }}>
        {title}
      </h3>
      <div
        className="flex-1 h-px"
        style={{
          background: 'linear-gradient(90deg, var(--nx-border-strong) 0%, transparent 100%)',
        }}
      />
    </div>
  )
}

function AgentModule({ agentId, baseMs }: { agentId: AgentId; baseMs: number }) {
  const { agentStatus } = useEcosystem()
  const agent = AGENTS[agentId]
  const status = agentStatus[agentId]
  const responseMs = useFakeResponseTime(baseMs, baseMs)
  const label = statusLabel(status)
  const color = statusColor(status, agent.color)
  const isSleeping = status === 'sleeping'
  const isActive = status === 'thinking' || status === 'done'

  // Health bar: idle ~92%, thinking pulses near full, sleeping ~50%
  const hp = isSleeping ? 0.5 : isActive ? 0.95 : 0.92

  return (
    <div
      className="relative p-2.5 border nx-anim-breathe"
      style={{
        borderColor: isSleeping ? 'rgba(100,130,160,0.18)' : `${agent.color}40`,
        background: isSleeping ? 'rgba(0,12,24,0.4)' : `${agent.color}08`,
        opacity: isSleeping ? 0.65 : 1,
      }}
    >
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          <div
            className="w-1.5 h-1.5 rounded-full nx-anim-pulse-dot"
            style={{ background: color, color }}
          />
          <span
            className="nx-header text-[10px]"
            style={{ color: agent.color, textShadow: `0 0 6px ${agent.glowColor}` }}
          >
            {agent.name}
          </span>
        </div>
        <span className="nx-header text-[9px] tabular-nums" style={{ color }}>
          {label}
        </span>
      </div>

      <div className="text-[9px] mb-1.5" style={{ color: 'var(--nx-text-dim)' }}>
        {agent.role}
      </div>

      {/* Health bar */}
      <div className="flex items-center gap-2">
        <div
          className="flex-1 h-1 relative overflow-hidden"
          style={{ background: 'rgba(0,20,40,0.7)', border: '1px solid rgba(0,212,255,0.15)' }}
        >
          <div
            className="absolute inset-y-0 left-0 right-0 nx-anim-health"
            style={
              {
                '--hp': hp,
                background: `linear-gradient(90deg, ${agent.color}, ${agent.color}aa)`,
                boxShadow: `0 0 6px ${agent.glowColor}`,
              } as React.CSSProperties
            }
          />
        </div>
        <span
          className="text-[9px] tabular-nums w-[44px] text-right"
          style={{ color: 'var(--nx-text-dim)' }}
        >
          {isSleeping ? '---' : `${responseMs}ms`}
        </span>
      </div>
    </div>
  )
}

function HarnessRow({ agentId }: { agentId: AgentId }) {
  const { agentStatus } = useEcosystem()
  const agent = AGENTS[agentId]
  const status = agentStatus[agentId]
  const armed = status !== 'sleeping'

  return (
    <div className="flex items-center justify-between py-1">
      <div className="flex items-center gap-2">
        <div
          className="w-1 h-1 rounded-full"
          style={{
            background: armed ? agent.color : 'rgba(120,140,160,0.5)',
            boxShadow: armed ? `0 0 4px ${agent.glowColor}` : 'none',
          }}
        />
        <span
          className="nx-header text-[10px]"
          style={{ color: armed ? agent.color : 'var(--nx-text-dim)' }}
        >
          {agent.name}
        </span>
      </div>

      {/* Switch */}
      <div
        className="relative w-8 h-3 border"
        style={{
          borderColor: armed ? `${agent.color}80` : 'rgba(100,130,160,0.3)',
          background: armed ? `${agent.color}25` : 'rgba(0,12,24,0.6)',
          boxShadow: armed ? `inset 0 0 6px ${agent.glowColor}` : 'none',
        }}
      >
        <div
          className="absolute top-[1px] w-[10px] h-[7px] transition-all duration-300"
          style={{
            left: armed ? '20px' : '2px',
            background: armed ? agent.color : 'rgba(140,160,180,0.7)',
            boxShadow: armed ? `0 0 6px ${agent.glowColor}` : 'none',
          }}
        />
      </div>
    </div>
  )
}

function MeterRow({
  label,
  value,
  accent = 'var(--nx-cyan)',
}: {
  label: string
  value: string
  accent?: string
}) {
  return (
    <div className="flex items-center justify-between py-1 border-b border-dashed last:border-b-0"
      style={{ borderColor: 'rgba(0,212,255,0.08)' }}
    >
      <span className="nx-header text-[9px]" style={{ color: 'var(--nx-text-dim)' }}>
        {label}
      </span>
      <span className="nx-mono text-[11px] tabular-nums font-semibold" style={{ color: accent }}>
        {value}
      </span>
    </div>
  )
}

function formatUptime(ms: number): string {
  const s = Math.floor(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export function SystemSidebar() {
  const { telemetry } = useEcosystem()
  const [uptime, setUptime] = useState('00:00:00')

  useEffect(() => {
    const tick = () => setUptime(formatUptime(Date.now() - telemetry.mountTime))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [telemetry.mountTime])

  // Deterministic-ish per-agent base ms
  const baseMs: Record<AgentId, number> = {
    ciel: 142,
    navi: 218,
    skye: 256,
    tempest: 178,
    red: 198,
  }

  return (
    <aside
      className="relative shrink-0 nx-panel flex flex-col overflow-y-auto scrollbar-nexus"
      style={{
        width: 280,
        borderTop: 'none',
        borderBottom: 'none',
        borderLeft: 'none',
      }}
    >
      <div className="nx-bracket nx-bracket-tl" />
      <div className="nx-bracket nx-bracket-tr" />
      <div className="nx-bracket nx-bracket-bl" />
      <div className="nx-bracket nx-bracket-br" />

      <div className="p-4 flex flex-col gap-5">
        {/* SYSTEM STATUS */}
        <section>
          <PanelHeader title="System Status" />
          <div className="flex flex-col gap-2">
            {AGENT_LIST.map(a => (
              <AgentModule key={a.id} agentId={a.id} baseMs={baseMs[a.id]} />
            ))}
          </div>
        </section>

        {/* HARNESS */}
        <section>
          <PanelHeader title="Harness Array" />
          <div
            className="p-2.5 border"
            style={{
              borderColor: 'var(--nx-border)',
              background: 'rgba(0,12,24,0.5)',
            }}
          >
            {AGENT_LIST.map(a => (
              <HarnessRow key={a.id} agentId={a.id} />
            ))}
          </div>
        </section>

        {/* RESOURCES */}
        <section>
          <PanelHeader title="Resources" />
          <div
            className="p-2.5 border flex flex-col"
            style={{
              borderColor: 'var(--nx-border)',
              background: 'rgba(0,12,24,0.5)',
            }}
          >
            <MeterRow
              label="API Calls Remaining"
              value={String(telemetry.apiCallsRemaining)}
              accent="var(--nx-green)"
            />
            <MeterRow
              label="Avg Response"
              value={telemetry.avgResponseMs > 0 ? `${telemetry.avgResponseMs}ms` : '---'}
            />
            <MeterRow
              label="Last Response"
              value={telemetry.lastResponseMs > 0 ? `${telemetry.lastResponseMs}ms` : '---'}
            />
            <MeterRow
              label="Tasks Completed"
              value={String(telemetry.tasksCompleted)}
              accent="var(--nx-cyan)"
            />
            <MeterRow label="Uptime" value={uptime} accent="var(--nx-green)" />
          </div>
        </section>
      </div>
    </aside>
  )
}
