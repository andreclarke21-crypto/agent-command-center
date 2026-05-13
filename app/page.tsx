'use client'

import { EcosystemProvider } from '@/components/EcosystemProvider'
import { EcosystemCanvas } from '@/components/EcosystemCanvas'
import { ChatInput } from '@/components/ChatInput'
import { ResultsPanel } from '@/components/ResultsPanel'

export default function Home() {
  return (
    <EcosystemProvider>
      <div className="flex flex-col h-screen bg-[#050508] text-white overflow-hidden">
        {/* Header */}
        <header className="shrink-0 flex items-center justify-between px-6 py-3 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(135,206,235,0.9)] animate-pulse" />
            <h1 className="text-sm font-semibold tracking-[0.15em] uppercase text-gray-300">
              Agent Command Center
            </h1>
          </div>
          <div className="text-[10px] text-gray-700 tracking-widest uppercase">
            v1.0 · 5 agents
          </div>
        </header>

        {/* Main layout */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left: Ecosystem Canvas */}
          <div className="flex flex-col border-r border-white/5"
            style={{ width: '55%', minWidth: 420 }}
          >
            {/* Canvas area */}
            <div className="flex-1 overflow-hidden">
              <EcosystemCanvas />
            </div>

            {/* Chat input */}
            <div className="shrink-0 border-t border-white/5">
              <ChatInput />
            </div>
          </div>

          {/* Right: Results panel */}
          <div className="flex-1 overflow-hidden">
            <ResultsPanel />
          </div>
        </div>
      </div>
    </EcosystemProvider>
  )
}
