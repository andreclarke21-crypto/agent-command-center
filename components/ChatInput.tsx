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

  const agentsToShow = pendingAgents.filter(a => a !== 'ciel') as AgentId[]

  return (
    <div className="flex flex-col gap-2 px-4 pb-4 pt-2">
      {/* Agent wake preview */}
      <AnimatePresence>
        {agentsToShow.length > 0 && (
          <motion.div
            className="flex items-center gap-2 px-3 py-1.5"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
          >
            <span className="text-xs text-gray-500">Waking:</span>
            {agentsToShow.map(id => (
              <span
                key={id}
                className="text-xs font-medium px-2 py-0.5 rounded-full border"
                style={{
                  color: AGENTS[id].color,
                  borderColor: `${AGENTS[id].color}40`,
                  background: `${AGENTS[id].color}10`,
                }}
              >
                {AGENTS[id].name}
              </span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* File badge */}
      <AnimatePresence>
        {file && (
          <motion.div
            className="flex items-center gap-2 px-3 py-1.5"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
          >
            <span className="text-xs text-amber-400 font-medium px-2 py-0.5 rounded-full border border-amber-400/30 bg-amber-400/10">
              📄 {file.name}
            </span>
            <button
              className="text-xs text-gray-500 hover:text-red-400 transition-colors"
              onClick={() => {
                setFile(null)
                if (fileRef.current) fileRef.current.value = ''
                previewAgents(text, false)
              }}
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input row */}
      <div className="flex items-end gap-2 bg-gray-900 border border-gray-700/50 rounded-xl px-4 py-3 focus-within:border-sky-500/50 transition-colors">
        {/* PDF upload button */}
        <button
          className="text-gray-500 hover:text-amber-400 transition-colors shrink-0 mb-0.5"
          onClick={() => fileRef.current?.click()}
          title="Upload PDF"
          disabled={isProcessing}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".pdf"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Text area */}
        <textarea
          className="flex-1 bg-transparent text-gray-100 text-sm placeholder-gray-600 resize-none outline-none min-h-[24px] max-h-32 leading-6"
          placeholder="Ask Ciel anything..."
          value={text}
          onChange={e => handleTextChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          disabled={isProcessing}
          style={{ height: 'auto' }}
          onInput={e => {
            const t = e.target as HTMLTextAreaElement
            t.style.height = 'auto'
            t.style.height = `${t.scrollHeight}px`
          }}
        />

        {/* Send button */}
        <motion.button
          className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-30"
          style={{
            background: isProcessing ? 'transparent' : 'rgba(135,206,235,0.15)',
            color: '#87CEEB',
            border: '1px solid rgba(135,206,235,0.3)',
          }}
          onClick={handleSubmit}
          disabled={isProcessing || (!text.trim() && !file)}
          whileTap={{ scale: 0.95 }}
          animate={isProcessing ? { opacity: [0.4, 0.8, 0.4] } : { opacity: 1 }}
          transition={isProcessing ? { duration: 1.2, repeat: Infinity } : {}}
        >
          {isProcessing ? '···' : '→'}
        </motion.button>
      </div>
    </div>
  )
}
