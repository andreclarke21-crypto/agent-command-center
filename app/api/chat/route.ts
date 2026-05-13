import Anthropic from '@anthropic-ai/sdk'
import type { AgentId, StreamEvent, Task } from '@/lib/types'
import {
  AGENTS,
  CIEL_SYSTEM_PROMPT,
  NAVI_SYSTEM_PROMPT,
  SKYE_SYSTEM_PROMPT,
  TEMPEST_SYSTEM_PROMPT,
  RED_SYSTEM_PROMPT,
} from '@/lib/agents'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

function encode(event: StreamEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`
}

async function fetchWebContent(url: string): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AgentBot/1.0)' },
      signal: AbortSignal.timeout(10000),
    })
    const html = await res.text()
    // Strip HTML tags and collapse whitespace
    const text = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    return text.slice(0, 8000)
  } catch {
    return `Could not fetch content from ${url}`
  }
}

async function runNaviAgent(
  message: string,
  urls: string[],
  send: (event: StreamEvent) => void
): Promise<string> {
  send({ type: 'thinking', agent: 'navi' })

  const contents = await Promise.all(urls.map(fetchWebContent))
  const webContext = urls.map((url, i) => `URL: ${url}\n\n${contents[i]}`).join('\n\n---\n\n')

  const response = await client.messages.create({
    model: AGENTS.navi.model,
    max_tokens: 1024,
    system: NAVI_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `User request: ${message}\n\nWeb content:\n${webContext}`,
      },
    ],
  })

  const result = response.content[0].type === 'text' ? response.content[0].text : ''
  send({ type: 'result', agent: 'navi', content: result })
  return result
}

async function runSkyeAgent(
  message: string,
  pdfText: string,
  send: (event: StreamEvent) => void
): Promise<string> {
  send({ type: 'thinking', agent: 'skye' })

  const response = await client.messages.create({
    model: AGENTS.skye.model,
    max_tokens: 1024,
    system: SKYE_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `User request: ${message}\n\nPDF content:\n${pdfText.slice(0, 8000)}`,
      },
    ],
  })

  const result = response.content[0].type === 'text' ? response.content[0].text : ''
  send({ type: 'result', agent: 'skye', content: result })
  return result
}

async function runTempestAgent(
  message: string,
  currentTasks: Task[],
  send: (event: StreamEvent) => void
): Promise<{ result: string; tasks: Task[] }> {
  send({ type: 'thinking', agent: 'tempest' })

  const response = await client.messages.create({
    model: AGENTS.tempest.model,
    max_tokens: 512,
    system: TEMPEST_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Current task list: ${JSON.stringify(currentTasks)}\n\nUser request: ${message}`,
      },
    ],
  })

  const raw = response.content[0].type === 'text' ? response.content[0].text : ''

  // Parse task JSON if present
  let tasks = currentTasks
  const jsonMatch = raw.match(/```json\n([\s\S]*?)\n```/)
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[1])
      if (parsed.action === 'add' && parsed.tasks) {
        const newTasks = parsed.tasks.map((t: { text: string; done?: boolean }) => ({
          id: `task-${Date.now()}-${Math.random()}`,
          text: t.text,
          done: t.done ?? false,
          createdAt: Date.now(),
        }))
        tasks = [...currentTasks, ...newTasks]
      } else if (parsed.action === 'clear') {
        tasks = []
      } else if (parsed.action === 'complete' && parsed.tasks) {
        const doneIds = new Set(parsed.tasks.map((t: { id: string }) => t.id))
        tasks = currentTasks.map(t => doneIds.has(t.id) ? { ...t, done: true } : t)
      }
    } catch { /* ignore parse errors */ }
  }

  // Strip JSON block from user-facing message
  const displayText = raw.replace(/```json[\s\S]*?```/, '').trim()
  send({ type: 'result', agent: 'tempest', content: displayText })
  send({ type: 'tasks', tasks })
  return { result: displayText, tasks }
}

async function runRedAgent(
  message: string,
  urls: string[],
  send: (event: StreamEvent) => void
): Promise<string> {
  send({ type: 'thinking', agent: 'red' })

  const targets = urls.length > 0 ? urls : [message]

  const response = await client.messages.create({
    model: AGENTS.red.model,
    max_tokens: 512,
    system: RED_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Analyze the following for security threats:\n${targets.join('\n')}\n\nUser context: ${message}`,
      },
    ],
  })

  const result = response.content[0].type === 'text' ? response.content[0].text : ''
  send({ type: 'result', agent: 'red', content: result })
  return result
}

export async function POST(request: Request) {
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: StreamEvent) => {
        controller.enqueue(encoder.encode(encode(event)))
      }

      try {
        const formData = await request.formData()
        const message = formData.get('message') as string
        const agentsRaw = formData.get('agents') as string
        const urlsRaw = formData.get('urls') as string | null
        const file = formData.get('file') as File | null

        const agents: AgentId[] = JSON.parse(agentsRaw)
        const urls: string[] = urlsRaw ? JSON.parse(urlsRaw) : []

        // Confirm harness decision to client
        send({ type: 'harness', agents })

        // Extract PDF text if present
        let pdfText = ''
        if (file && agents.includes('skye')) {
          const buffer = Buffer.from(await file.arrayBuffer())
          try {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
          const pdfParse = require('pdf-parse') as (buf: Buffer) => Promise<{ text: string }>
            const parsed = await pdfParse(buffer)
            pdfText = parsed.text
          } catch {
            pdfText = 'Could not extract PDF content.'
          }
        }

        // Current tasks placeholder — in a real app you'd persist these
        const currentTasks: Task[] = []

        // Run sub-agents in parallel where possible
        const agentResults: Record<string, string> = {}

        const subAgentPromises: Promise<void>[] = []

        if (agents.includes('navi') && urls.length > 0) {
          subAgentPromises.push(
            runNaviAgent(message, urls, send).then(r => { agentResults.navi = r })
          )
        }

        if (agents.includes('skye') && pdfText) {
          subAgentPromises.push(
            runSkyeAgent(message, pdfText, send).then(r => { agentResults.skye = r })
          )
        }

        if (agents.includes('red')) {
          subAgentPromises.push(
            runRedAgent(message, urls, send).then(r => { agentResults.red = r })
          )
        }

        if (agents.includes('tempest')) {
          subAgentPromises.push(
            runTempestAgent(message, currentTasks, send).then(r => { agentResults.tempest = r.result })
          )
        }

        await Promise.all(subAgentPromises)

        // Ciel synthesizes
        send({ type: 'thinking', agent: 'ciel' })

        const agentContext = Object.entries(agentResults)
          .map(([agent, result]) => `${agent.toUpperCase()} REPORT:\n${result}`)
          .join('\n\n')

        const cielMessages: Anthropic.MessageParam[] = [
          {
            role: 'user',
            content: agentContext
              ? `User request: ${message}\n\nAgent reports:\n${agentContext}\n\nProvide a concise synthesis.`
              : message,
          },
        ]

        const cielResponse = await client.messages.create({
          model: AGENTS.ciel.model,
          max_tokens: 1024,
          system: CIEL_SYSTEM_PROMPT,
          messages: cielMessages,
        })

        const synthesis = cielResponse.content[0].type === 'text' ? cielResponse.content[0].text : ''
        send({ type: 'synthesis', agent: 'ciel', content: synthesis })
        send({ type: 'done' })
      } catch (err) {
        send({ type: 'error', message: (err as Error).message })
        send({ type: 'done' })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
