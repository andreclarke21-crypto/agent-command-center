export type AgentId = 'ciel' | 'navi' | 'skye' | 'tempest' | 'red'

export type AgentStatus = 'sleeping' | 'idle' | 'thinking' | 'done'

export interface AgentConfig {
  id: AgentId
  name: string
  color: string
  glowColor: string
  model: string
  role: string
  description: string
  // Position on the canvas (SVG coords, 500x500, center=250,250)
  x: number
  y: number
}

export interface Message {
  id: string
  agent: AgentId
  content: string
  timestamp: number
  isUser?: boolean
}

export interface Task {
  id: string
  text: string
  done: boolean
  createdAt: number
}

export interface EcosystemState {
  activeAgents: AgentId[]
  agentStatus: Record<AgentId, AgentStatus>
  messages: Message[]
  taskList: Task[]
  isProcessing: boolean
}

// SSE event types streamed from the API
export type StreamEvent =
  | { type: 'harness'; agents: AgentId[] }
  | { type: 'thinking'; agent: AgentId; message?: string }
  | { type: 'result'; agent: AgentId; content: string }
  | { type: 'synthesis'; agent: AgentId; content: string }
  | { type: 'tasks'; tasks: Task[] }
  | { type: 'done' }
  | { type: 'error'; message: string }
