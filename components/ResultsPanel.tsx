'use client'

import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import { useEcosystem } from './EcosystemProvider'
import { AGENTS } from '@/lib/agents'
import type { Message } from '@/lib/types'

function MessageBubble({ msg }: { msg: Message }) {
  const agent = AGENTS[msg.agent]

  if (msg.isUser) {
    return (
      <motion.div
        className="flex justify-end"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="max-w-[85%] rounded-2xl rounded-tr-sm px-4 py-2.5 bg-gray-700/60 border border-gray-600/30">
          <p className="text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">{msg.content}</p>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      className="flex gap-2.5"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35 }}
    >
      {/* Agent indicator dot */}
      <div className="shrink-0 mt-1">
        <div
          className="w-2 h-2 rounded-full"
          style={{
            background: agent.color,
            boxShadow: `0 0 6px ${agent.glowColor}`,
          }}
        />
      </div>

      <div className="flex-1 min-w-0">
        {/* Agent label */}
        <div className="flex items-center gap-1.5 mb-1">
          <span
            className="text-xs font-semibold tracking-wide"
            style={{ color: agent.color }}
          >
            {agent.name}
          </span>
          <span className="text-[10px] text-gray-600 uppercase tracking-wider">
            {agent.role}
          </span>
        </div>

        {/* Message content */}
        <div
          className="rounded-2xl rounded-tl-sm px-4 py-2.5 border text-sm text-gray-200 leading-relaxed prose-invert"
          style={{
            background: `${agent.color}08`,
            borderColor: `${agent.color}20`,
          }}
        >
          <ReactMarkdown
            components={{
              p: ({ children }) => <p className="mb-1.5 last:mb-0 text-sm text-gray-200">{children}</p>,
              h1: ({ children }) => <h1 className="text-base font-bold text-white mb-1">{children}</h1>,
              h2: ({ children }) => <h2 className="text-sm font-bold text-white mb-1">{children}</h2>,
              h3: ({ children }) => <h3 className="text-sm font-semibold text-gray-100 mb-1">{children}</h3>,
              ul: ({ children }) => <ul className="list-disc list-inside mb-1.5 space-y-0.5">{children}</ul>,
              ol: ({ children }) => <ol className="list-decimal list-inside mb-1.5 space-y-0.5">{children}</ol>,
              li: ({ children }) => <li className="text-sm text-gray-200">{children}</li>,
              code: ({ children, className }) => {
                const isBlock = className?.startsWith('language-')
                return isBlock ? (
                  <code className="block bg-black/30 rounded p-2 text-xs font-mono text-green-400 overflow-x-auto">
                    {children}
                  </code>
                ) : (
                  <code className="bg-black/30 rounded px-1 text-xs font-mono text-green-400">{children}</code>
                )
              },
              strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
              a: ({ href, children }) => (
                <a href={href} className="text-sky-400 hover:underline" target="_blank" rel="noopener noreferrer">
                  {children}
                </a>
              ),
            }}
          >
            {msg.content}
          </ReactMarkdown>
        </div>
      </div>
    </motion.div>
  )
}

function TaskPanel() {
  const { taskList } = useEcosystem()
  if (taskList.length === 0) return null

  return (
    <motion.div
      className="border border-white/5 rounded-xl p-3 bg-white/[0.02]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="flex items-center gap-1.5 mb-2">
        <div className="w-1.5 h-1.5 rounded-full bg-gray-300" style={{ boxShadow: '0 0 6px rgba(229,231,235,0.5)' }} />
        <span className="text-xs font-semibold text-gray-300">Tempest · Tasks</span>
      </div>
      <ul className="space-y-1">
        {taskList.map(task => (
          <li key={task.id} className="flex items-start gap-2 text-xs text-gray-400">
            <span className={task.done ? 'text-green-400' : 'text-gray-600'}>
              {task.done ? '✓' : '○'}
            </span>
            <span className={task.done ? 'line-through text-gray-600' : ''}>{task.text}</span>
          </li>
        ))}
      </ul>
    </motion.div>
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
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="shrink-0 px-5 py-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-sky-400 shadow-[0_0_6px_rgba(135,206,235,0.8)]" />
          <h2 className="text-sm font-semibold text-gray-200 tracking-wide">Command Feed</h2>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 scrollbar-thin">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center gap-3">
            <div className="text-gray-700 text-sm">No transmissions yet.</div>
            <div className="text-gray-800 text-xs">Type a message or upload a PDF to begin.</div>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map(msg => (
            <MessageBubble key={msg.id} msg={msg} />
          ))}
        </AnimatePresence>

        {/* Thinking indicators */}
        <AnimatePresence>
          {thinkingAgents.map(id => (
            <motion.div
              key={`thinking-${id}`}
              className="flex items-center gap-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div
                className="w-2 h-2 rounded-full"
                style={{
                  background: AGENTS[id as keyof typeof AGENTS]?.color,
                }}
              />
              <span
                className="text-xs"
                style={{ color: AGENTS[id as keyof typeof AGENTS]?.color }}
              >
                {AGENTS[id as keyof typeof AGENTS]?.name}
              </span>
              <motion.div
                className="flex gap-1"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1, repeat: Infinity }}
              >
                <span className="text-gray-600 text-xs">thinking</span>
                <span className="text-gray-600 text-xs">···</span>
              </motion.div>
            </motion.div>
          ))}
        </AnimatePresence>

        <div ref={bottomRef} />
      </div>

      {/* Task panel */}
      <div className="shrink-0 px-5 pb-4">
        <TaskPanel />
      </div>
    </div>
  )
}
