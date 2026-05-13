'use client'

import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useEcosystem } from './EcosystemProvider'
import { AGENTS } from '@/lib/agents'
import type { AgentId } from '@/lib/types'

export function ChatInput() {
  const { sendMessage, isProcessing, previewAgents, pendingAgents } = useEcosystem()
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleTextChange = useCallback((val: string) => {
    setText(val)
    previewAgents(val, !!file)
  }, [file, previewAgents])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null
    setFile(f)
    previewAgents(text, !!f)
  }, [text, previewAgents])

  const handleSubmit = useCallback(async () => {
    const trimmed = text.trim()
    if (!trimmed && !file) return
    if (isProcessing) return
    const currentFile = file
    const currentText = trimmed
    setText('')
    setFile(null)
    if (fileRef.current) fileRef.current.value = ''
    previewAgents('', false)
    await sendMessage(currentText, currentFile)
  }, [text, file, isProcessing, sendMessage, previewAgents])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const harnessAgents = pendingAgents as AgentId[]
  const harnessSummary =
    harnessAgents.length > 0
      ? harnessAgents.map(a => AGENTS[a].name.toUpperCase()).join(' + ')
      : '---'

  return (
    <div
      className="relative w-full nx-panel-strong"
      style={{
        borderTop: '1px solid var(--nx-border-strong)',
        borderBottom: 'none',
        borderLeft: 'none',
        borderRight: 'none',
        boxShadow: '0 -1px 0 rgba(0,212,255,0.15), 0 -8px 24px rgba(0,0,0,0.5)',
      }}
    >
      {/* Top edge glow */}
      <div
        className="absolute top-0 left-0 right-0 h-px pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, var(--nx-cyan) 50%, transparent 100%)',
          boxShadow: '0 0 8px rgba(0,212,255,0.7)',
        }}
      />

      <div className="px-6 py-3 flex flex-col gap-2">
        {/* Harness preview row */}
        <div className="flex items-center gap-3 nx-mono text-[10px]">
          <span className="nx-header text-[10px]" style={{ color: 'var(--nx-text-dim)' }}>
            HARNESS ACTIVE:
          </span>
          <AnimatePresence mode="wait">
            <motion.div
              key={harnessSummary}
              initial={{ opacity: 0, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -2 }}
              transition={{ duration: 0.2 }}
              className="flex items-center gap-2"
            >
              {harnessAgents.length === 0 ? (
                <span style={{ color: 'var(--nx-text-dim)' }}>---</span>
              ) : (
                harnessAgents.map((id, i) => (
                  <span key={id} className="flex items-center gap-2">
                    {i > 0 && <span style={{ color: 'var(--nx-text-dim)' }}>+</span>}
                    <span
                      className="nx-header text-[10px] px-2 py-0.5 border"
                      style={{
                        color: AGENTS[id].color,
                        borderColor: `${AGENTS[id].color}80`,
                        background: `${AGENTS[id].color}12`,
                        boxShadow: `0 0 6px ${AGENTS[id].glowColor}`,
                      }}
                    >
                      {AGENTS[id].name}
                    </span>
                  </span>
                ))
              )}
            </motion.div>
          </AnimatePresence>

          <AnimatePresence>
            {file && (
              <motion.span
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="ml-auto nx-header text-[10px] px-2 py-0.5 border flex items-center gap-2"
                style={{
                  color: 'var(--nx-orange)',
                  borderColor: 'rgba(255,149,0,0.5)',
                  background: 'rgba(255,149,0,0.08)',
                }}
              >
                <span>PAYLOAD: {file.name}</span>
                <button
                  className="hover:text-red-400 transition-colors"
                  onClick={() => {
                    setFile(null)
                    if (fileRef.current) fileRef.current.value = ''
                    previewAgents(text, false)
                  }}
                >
                  ✕
                </button>
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Input row */}
        <div className="flex items-stretch gap-3">
          {/* OPERATOR label */}
          <div
            className="shrink-0 flex items-center px-3 nx-header text-[11px]"
            style={{
              color: 'var(--nx-cyan)',
              background: 'rgba(0,212,255,0.06)',
              border: '1px solid var(--nx-border-strong)',
              letterSpacing: '0.2em',
              textShadow: '0 0 6px rgba(0,212,255,0.6)',
            }}
          >
            OPERATOR //
          </div>

          {/* Terminal input */}
          <div className="flex-1 nx-input flex items-center gap-2 px-3 py-2">
            <span
              className="nx-mono text-[13px] shrink-0"
              style={{ color: 'var(--nx-cyan)', textShadow: '0 0 6px rgba(0,212,255,0.6)' }}
            >
              ›
            </span>
            <textarea
              className="flex-1 bg-transparent text-[13px] resize-none outline-none nx-mono leading-6"
              style={{ color: '#e0f5ff', minHeight: 24, maxHeight: 96 }}
              placeholder="Awaiting transmission. Address Ciel directly..."
              value={text}
              onChange={e => handleTextChange(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={isProcessing}
              onInput={e => {
                const t = e.target as HTMLTextAreaElement
                t.style.height = 'auto'
                t.style.height = `${Math.min(t.scrollHeight, 96)}px`
              }}
            />
            {!text && !isProcessing && (
              <span
                className="nx-anim-caret inline-block w-1.5 h-3.5 shrink-0"
                style={{ background: 'var(--nx-cyan)', boxShadow: '0 0 6px var(--nx-cyan)' }}
              />
            )}
          </div>

          {/* ATTACH FILE */}
          <input
            ref={fileRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            className="nx-btn shrink-0"
            onClick={() => fileRef.current?.click()}
            disabled={isProcessing}
            title="Attach PDF"
          >
            ATTACH FILE
          </button>

          {/* TRANSMIT */}
          <motion.button
            className="nx-btn nx-btn-primary shrink-0"
            onClick={handleSubmit}
            disabled={isProcessing || (!text.trim() && !file)}
            whileTap={{ scale: 0.96 }}
            animate={isProcessing ? { opacity: [0.5, 1, 0.5] } : { opacity: 1 }}
            transition={isProcessing ? { duration: 1.2, repeat: Infinity } : { duration: 0.2 }}
          >
            {isProcessing ? 'TRANSMITTING ···' : 'TRANSMIT ›'}
          </motion.button>
        </div>
      </div>
    </div>
  )
}
