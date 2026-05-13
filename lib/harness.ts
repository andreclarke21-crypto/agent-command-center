import type { AgentId } from './types'

const URL_PATTERN = /https?:\/\/[^\s]+/i
const TASK_PATTERN = /\b(task|todo|to-do|remind(er)?|schedule|add|create|list tasks?|what('s| is) on my list)\b/i
const SECURITY_PATTERN = /\b(ip|domain|threat|suspicious|malware|virus|scan|security|reputation|phishing|hack|breach|safe\?|check this)\b/i

export function classifyInput(text: string, hasPDF: boolean): AgentId[] {
  const active: Set<AgentId> = new Set(['ciel'])

  if (hasPDF) {
    active.add('skye')
  }

  if (URL_PATTERN.test(text)) {
    active.add('navi')
    active.add('red') // URLs always get a security check
  }

  if (TASK_PATTERN.test(text)) {
    active.add('tempest')
  }

  if (SECURITY_PATTERN.test(text)) {
    active.add('red')
  }

  return Array.from(active)
}

export function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s]+/gi)
  return matches ?? []
}
