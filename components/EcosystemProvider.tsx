'use client'

import { createContext, useContext, useState, useCallback, useRef } from 'react'
import type { AgentId, AgentStatus, Message, Task, StreamEvent } from '@/lib/types'
import { classifyInput, extractUrls } from '@/lib/harness'

interface SessionTelemetry {
  mountTime: number
  apiCallsRemaining: number
  apiCallsMade: number
  lastResponseMs: number
  avgResponseMs: number
  tasksCompleted: number
}

interface EcosystemContextValue {
  activeAgents: AgentId[]
  agentStatus: Record<AgentId, AgentStatus>
  messages: Message[]
  taskList: Task[]
  isProcessing: boolean
  sendMessage: (text: string, file?: File | null) => Promise<void>
  previewAgents: (text: string, hasPDF: boolean) => void
  pendingAgents: AgentId[]
  telemetry: SessionTelemetry
}

const API_CALL_BUDGET = 1000

const defaultStatus: Record<AgentId, AgentStatus> = {
  ciel: 'idle',
  navi: 'sleeping',
  skye: 'sleeping',
  tempest: 'sleeping',
  red: 'sleeping',
}

const EcosystemContext = createContext<EcosystemContextValue | null>(null)

export function EcosystemProvider({ children }: { children: React.ReactNode }) {
  const [activeAgents, setActiveAgents] = useState<AgentId[]>(['ciel'])
  const [agentStatus, setAgentStatus] = useState<Record<AgentId, AgentStatus>>(defaultStatus)
  const [messages, setMessages] = useState<Message[]>([])
  const [taskList, setTaskList] = useState<Task[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [pendingAgents, setPendingAgents] = useState<AgentId[]>([])
  const [telemetry, setTelemetry] = useState<SessionTelemetry>(() => ({
    mountTime: Date.now(),
    apiCallsRemaining: API_CALL_BUDGET,
    apiCallsMade: 0,
    lastResponseMs: 0,
    avgResponseMs: 0,
    tasksCompleted: 0,
  }))
  const abortRef = useRef<AbortController | null>(null)
  const requestStartRef = useRef<number>(0)

  const setStatus = useCallback((agent: AgentId, status: AgentStatus) => {
    setAgentStatus(prev => ({ ...prev, [agent]: status }))
  }, [])

  const setMultiStatus = useCallback((agents: AgentId[], status: AgentStatus) => {
    setAgentStatus(prev => {
      const next = { ...prev }
      agents.forEach(a => { next[a] = status })
      return next
    })
  }, [])

  const addMessage = useCallback((agent: AgentId, content: string, isUser?: boolean): Message => {
    const msg: Message = {
      id: `${Date.now()}-${Math.random()}`,
      agent,
      content,
      timestamp: Date.now(),
      isUser,
    }
    setMessages(prev => [...prev, msg])
    return msg
  }, [])

  const previewAgents = useCallback((text: string, hasPDF: boolean) => {
    if (!text.trim() && !hasPDF) {
      setPendingAgents([])
      return
    }
    setPendingAgents(classifyInput(text, hasPDF))
  }, [])

  const sendMessage = useCallback(async (text: string, file?: File | null) => {
    if (isProcessing) return

    const hasPDF = !!file && file.type === 'application/pdf'
    const agents = classifyInput(text, hasPDF)

    // Add user message
    addMessage('ciel', text, true)
    setPendingAgents([])
    setIsProcessing(true)
    requestStartRef.current = Date.now()
    setTelemetry(prev => ({
      ...prev,
      apiCallsMade: prev.apiCallsMade + 1,
      apiCallsRemaining: Math.max(0, prev.apiCallsRemaining - 1),
    }))

    // Wake up active agents
    setActiveAgents(agents)
    const sleepingAgents: AgentId[] = ['ciel', 'navi', 'skye', 'tempest', 'red'].filter(
      a => !agents.includes(a as AgentId)
    ) as AgentId[]
    setMultiStatus(agents, 'idle')
    setMultiStatus(sleepingAgents, 'sleeping')

    // Build form data
    const formData = new FormData()
    formData.append('message', text)
    formData.append('agents', JSON.stringify(agents))
    if (file) formData.append('file', file)

    const urls = extractUrls(text)
    if (urls.length > 0) formData.append('urls', JSON.stringify(urls))

    abortRef.current = new AbortController()

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        body: formData,
        signal: abortRef.current.signal,
      })

      if (!response.ok || !response.body) throw new Error('Stream failed')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const raw = line.slice(6).trim()
          if (!raw) continue

          let event: StreamEvent
          try {
            event = JSON.parse(raw)
          } catch {
            continue
          }

          switch (event.type) {
            case 'harness':
              setActiveAgents(event.agents)
              setMultiStatus(event.agents, 'idle')
              break

            case 'thinking':
              setStatus(event.agent, 'thinking')
              break

            case 'result':
              setStatus(event.agent, 'done')
              addMessage(event.agent, event.content)
              setTelemetry(prev => ({ ...prev, tasksCompleted: prev.tasksCompleted + 1 }))
              setTimeout(() => setStatus(event.agent, 'idle'), 1500)
              break

            case 'synthesis':
              setStatus(event.agent, 'done')
              addMessage(event.agent, event.content)
              setTimeout(() => setStatus(event.agent, 'idle'), 1500)
              break

            case 'tasks':
              setTaskList(event.tasks)
              break

            case 'done':
              {
                const elapsed = Date.now() - requestStartRef.current
                setTelemetry(prev => {
                  const calls = prev.apiCallsMade || 1
                  const newAvg = Math.round(
                    (prev.avgResponseMs * (calls - 1) + elapsed) / calls
                  )
                  return { ...prev, lastResponseMs: elapsed, avgResponseMs: newAvg }
                })
              }
              // Return non-ciel agents to sleep after a moment
              setTimeout(() => {
                setActiveAgents(['ciel'])
                setMultiStatus(['navi', 'skye', 'tempest', 'red'], 'sleeping')
                setStatus('ciel', 'idle')
              }, 2000)
              break

            case 'error':
              addMessage('ciel', `Error: ${event.message}`)
              break
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        addMessage('ciel', 'Connection lost. Please try again.')
      }
    } finally {
      setIsProcessing(false)
    }
  }, [isProcessing, addMessage, setStatus, setMultiStatus])

  return (
    <EcosystemContext.Provider value={{
      activeAgents,
      agentStatus,
      messages,
      taskList,
      isProcessing,
      sendMessage,
      previewAgents,
      pendingAgents,
      telemetry,
    }}>
      {children}
    </EcosystemContext.Provider>
  )
}

export function useEcosystem() {
  const ctx = useContext(EcosystemContext)
  if (!ctx) throw new Error('useEcosystem must be used inside EcosystemProvider')
  return ctx
}
