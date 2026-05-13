'use client'

import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import { useEcosystem } from './EcosystemProvider'
import { AGENTS } from '@/lib/agents'
import type { Message } from '@/lib/types'

function formatTs(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
}

function LogLine({ msg }: { msg: Message }) {
  const agent = AGENTS[msg.agent]
  const ts = formatTs(msg.timestamp)

  if (msg.isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, x: -4 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.25 }}
        className="nx-mono text-[12px] leading-relaxed py-1"
      >
        <span style={{ color: 'var(--nx-text-dim)' }}>[{ts}]</span>{' '}
        <span className="nx-header text-[11px]" style={{ color: 'var(--nx-cyan)' }}>
          [OPERATOR]
        </span>{' '}
        <span style={{ color: '#e0f5ff' }}>{msg.content}</span>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -4 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      className="nx-mono text-[12px] leading-relaxed py-1 border-l"
      style={{
        borderColor: `${agent.color}50`,
        paddingLeft: 10,
        marginLeft: 2,
        boxShadow: `inset 2px 0 6px -2px ${agent.glowColor}`,
      }}
    >
      <div className="flex items-baseline gap-2 mb-1">
        <span style={{ color: 'var(--nx-text-dim)' }}>[{ts}]</span>
        <span
          className="nx-header text-[11px]"
          style={{ color: agent.color, textShadow: `0 0 6px ${agent.glowColor}` }}
        >
          [{agent.name.toUpperCase()}]
        </span>
        <span className="nx-header text-[9px]" style={{ color: 'var(--nx-text-dim)' }}>
          {agent.role}
        </span>
      </div>
      <div className="text-[12px] leading-relaxed" style={{ color: '#d8eaf2' }}>
        <ReactMarkdown
          components={{
            p: ({ children }) => <p className="mb-1 last:mb-0">{children}</p>,
            h1: ({ children }) => (
              <h1 className="text-sm font-bold mb-1" style={{ color: agent.color }}>
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2 className="text-[13px] font-bold mb-1" style={{ color: agent.color }}>
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 className="text-[12px] font-semibold mb-1" style={{ color: '#fff' }}>
                {children}
              </h3>
            ),
            ul: ({ children }) => <ul className="list-none ml-0 mb-1 space-y-0.5">{children}</ul>,
            ol: ({ children }) => <ol className="list-decimal list-inside mb-1 space-y-0.5">{children}</ol>,
            li: ({ children }) => (
              <li className="text-[12px]" style={{ color: '#d8eaf2' }}>
                <span style={{ color: 'var(--nx-cyan)' }}>›</span> {children}
              </li>
            ),
            code: ({ children, className }) => {
              const isBlock = className?.startsWith('language-')
              return isBlock ? (
                <code
                  className="block rounded p-2 text-[11px] font-mono overflow-x-auto"
                  style={{
                    background: 'rgba(0,8,16,0.85)',
                    border: '1px solid var(--nx-border)',
                    color: 'var(--nx-green)',
                  }}
                >
                  {children}
                </code>
              ) : (
                <code
                  className="rounded px-1 text-[11px] font-mono"
                  style={{ background: 'rgba(0,8,16,0.7)', color: 'var(--nx-green)' }}
                >
                  {children}
                </code>
              )
            },
            strong: ({ children }) => (
              <strong className="font-semibold" style={{ color: '#fff' }}>
                {children}
              </strong>
            ),
            a: ({ href, children }) => (
              <a
                href={href}
                style={{ color: 'var(--nx-cyan)' }}
                className="hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                {children}
              </a>
            ),
          }}
        >
          {msg.content}
        </ReactMarkdown>
      </div>
    </motion.div>
  )
}

function TaskPanel() {
  const { taskList } = useEcosystem()
  if (taskList.length === 0) return null

  return (
    <div
      className="border p-3 nx-mono text-[11px]"
      style={{
        borderColor: 'var(--nx-border)',
        background: 'rgba(0,12,24,0.6)',
      }}
    >
      <div className="flex items-center gap-1.5 mb-2">
        <div
          className="w-1.5 h-1.5 rounded-full"
          style={{ background: '#E5E7EB', boxShadow: '0 0 6px rgba(229,231,235,0.5)' }}
        />
        <span className="nx-header text-[10px]" style={{ color: '#E5E7EB' }}>
          Tempest // Task Queue
        </span>
      </div>
      <ul className="space-y-1">
        {taskList.map(task => (
          <li key={task.id} className="flex items-start gap-2">
            <span style={{ color: task.done ? 'var(--nx-green)' : 'var(--nx-cyan)' }}>
              {task.done ? '[✓]' : '[ ]'}
            </span>
            <span
              style={{
                color: task.done ? 'var(--nx-text-dim)' : '#d8eaf2',
                textDecoration: task.done ? 'line-through' : 'none',
              }}
            >
              {task.text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ResultsPanel() {
  const { messages, isProcessing, agentStatus } = useEcosystem()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const thinkingAgents = Object.entries(agentStatus)
    .filter(([, s]) => s === 'thinking')
    .map(([id]) => id)

  return (
    <div className="relative flex flex-col h-full overflow-hidden nx-panel nx-crt">
      <div className="nx-bracket nx-bracket-tl" />
      <div className="nx-bracket nx-bracket-tr" />
      <div className="nx-bracket nx-bracket-bl" />
      <div className="nx-bracket nx-bracket-br" />

      {/* Header */}
      <div
        className="relative shrink-0 px-4 py-3 z-10"
        style={{ borderBottom: '1px solid var(--nx-border)' }}
      >
        <div className="flex items-center gap-2">
          <div className="w-1 h-4" style={{ background: 'var(--nx-cyan)', boxShadow: '0 0 6px var(--nx-cyan)' }} />
          <h2 className="nx-header text-[11px]" style={{ color: 'var(--nx-cyan)' }}>
            Command Feed
          </h2>
          <span style={{ color: 'var(--nx-text-dim)' }}>//</span>
          <div className="flex items-center gap-1.5">
            <div
              className="w-1.5 h-1.5 rounded-full nx-anim-pulse-dot"
              style={{
                background: isProcessing ? 'var(--nx-orange)' : 'var(--nx-green)',
                color: isProcessing ? 'var(--nx-orange)' : 'var(--nx-green)',
              }}
            />
            <span
              className="nx-header text-[10px]"
              style={{ color: isProcessing ? 'var(--nx-orange)' : 'var(--nx-green)' }}
            >
              {isProcessing ? 'STREAMING' : 'LIVE'}
            </span>
          </div>
          <div
            className="ml-auto nx-header text-[9px]"
            style={{ color: 'var(--nx-text-dim)' }}
          >
            ENTRIES: {messages.length}
          </div>
        </div>
      </div>

      {/* Log feed */}
      <div className="relative flex-1 overflow-y-auto scrollbar-nexus px-4 py-3 z-10">
        {messages.length === 0 && (
          <div className="flex flex-col gap-2 nx-mono text-[11px]">
            <div style={{ color: 'var(--nx-text-dim)' }}>
              [{formatTs(Date.now())}] [SYS] Awaiting operator input.
            </div>
            <div style={{ color: 'var(--nx-text-dim)' }}>
              [{formatTs(Date.now())}] [SYS] Type a transmission or attach a PDF to begin.
            </div>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map(msg => (
            <LogLine key={msg.id} msg={msg} />
          ))}
        </AnimatePresence>

        <AnimatePresence>
          {thinkingAgents.map(id => {
            const agent = AGENTS[id as keyof typeof AGENTS]
            return (
              <motion.div
                key={`thinking-${id}`}
                className="nx-mono text-[11px] py-1 flex items-center gap-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <span style={{ color: 'var(--nx-text-dim)' }}>[{formatTs(Date.now())}]</span>
                <span className="nx-header" style={{ color: agent.color }}>
                  [{agent.name.toUpperCase()}]
                </span>
                <motion.span
                  style={{ color: 'var(--nx-text-dim)' }}
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1, repeat: Infinity }}
                >
                  processing ›››
                </motion.span>
              </motion.div>
            )
          })}
        </AnimatePresence>

        {/* Blinking cursor (when idle) */}
        {!isProcessing && (
          <div className="nx-mono text-[12px] py-1 flex items-center gap-1">
            <span style={{ color: 'var(--nx-text-dim)' }}>[{formatTs(Date.now())}]</span>
            <span className="nx-header text-[10px]" style={{ color: 'var(--nx-cyan)' }}>
              [SYS]
            </span>
            <span
              className="nx-anim-caret inline-block w-2 h-3"
              style={{ background: 'var(--nx-cyan)', boxShadow: '0 0 6px var(--nx-cyan)' }}
            />
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Task panel */}
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <div className="relative shrink-0 px-4 pb-3 z-10">
        <TaskPanel />
      </div>
    </div>
  )
}
