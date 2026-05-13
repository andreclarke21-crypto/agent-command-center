'use client'

import { EcosystemProvider } from '@/components/EcosystemProvider'
import { EcosystemCanvas } from '@/components/EcosystemCanvas'
import { ChatInput } from '@/components/ChatInput'
import { ResultsPanel } from '@/components/ResultsPanel'
import { TopNav } from '@/components/TopNav'
import { SystemSidebar } from '@/components/SystemSidebar'
import { EmergencyMode } from '@/components/EmergencyMode'

export default function Home() {
  return (
    <EcosystemProvider>
      <EmergencyMode>
        <div className="flex flex-col h-screen w-screen overflow-hidden"
          style={{ background: 'var(--nx-bg)' }}
        >
          <TopNav />

          {/* Main 3-column body */}
          <div className="flex flex-1 overflow-hidden">
            {/* Left sidebar (collapses on narrow screens) */}
            <div className="hidden xl:flex">
              <SystemSidebar />
            </div>

            {/* Center: canvas */}
            <main
              className="relative flex-1 overflow-hidden"
              style={{
                borderRight: '1px solid var(--nx-border)',
                borderLeft: '1px solid var(--nx-border)',
              }}
            >
              <EcosystemCanvas />
            </main>

            {/* Right: command feed */}
            <div
              className="shrink-0 flex flex-col overflow-hidden"
              style={{ width: 460 }}
            >
              <ResultsPanel />
            </div>
          </div>

          {/* Full-width bottom operator console */}
          <ChatInput />
        </div>
      </EmergencyMode>
    </EcosystemProvider>
  )
}
