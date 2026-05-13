'use client'

import { motion } from 'framer-motion'
import type { AgentConfig, AgentStatus } from '@/lib/types'

interface AgentNodeProps {
  agent: AgentConfig
  status: AgentStatus
  isCiel?: boolean
  floatOffset?: { y: number[]; duration: number }
}

const NODE_SIZE = {
  ciel: 92,
  other: 66,
}

export function AgentNode({ agent, status, isCiel = false, floatOffset }: AgentNodeProps) {
  const size = isCiel ? NODE_SIZE.ciel : NODE_SIZE.other
  const float = floatOffset ?? { y: [0, -8, 0], duration: 5 }

  const isSleeping = status === 'sleeping'
  const isThinking = status === 'thinking'

  // Breathing scale keyframes — more pronounced for thinking, gentle at idle
  const breatheScale = isSleeping
    ? [0.88, 0.88]
    : isThinking
    ? [1, 1.14, 0.97, 1.1, 1]
    : [1, 1.08, 0.98, 1.06, 1]

  const breatheDuration = isThinking ? 0.9 : 3.2

  return (
    <motion.div
      className="absolute flex flex-col items-center select-none"
      style={{
        left: agent.x - size / 2,
        top: agent.y - size / 2,
        width: size,
        gap: 6,
      }}
      animate={!isCiel ? { y: float.y } : {}}
      transition={!isCiel ? { duration: float.duration, repeat: Infinity, ease: 'easeInOut' } : {}}
    >
      {/* ── Ciel-only: dramatic triple-layer glow ── */}
      {isCiel && (
        <>
          {/* Outermost halo */}
          <motion.div
            className="absolute rounded-full pointer-events-none"
            style={{
              width: size + 120,
              height: size + 120,
              top: -(120 / 2),
              left: -(120 / 2),
              background: `radial-gradient(circle, rgba(135,206,235,0.18) 0%, transparent 65%)`,
            }}
            animate={{ opacity: [0.5, 1, 0.5], scale: [1, 1.08, 1] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Mid halo */}
          <motion.div
            className="absolute rounded-full pointer-events-none"
            style={{
              width: size + 60,
              height: size + 60,
              top: -30,
              left: -30,
              background: `radial-gradient(circle, rgba(135,206,235,0.35) 0%, transparent 60%)`,
            }}
            animate={{ opacity: [0.6, 1, 0.6], scale: [1, 1.12, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          />
        </>
      )}

      {/* Standard outer glow (all agents) */}
      <motion.div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: size + 32,
          height: size + 32,
          top: -16,
          left: -16,
          background: `radial-gradient(circle, ${agent.glowColor} 0%, transparent 68%)`,
        }}
        animate={{
          opacity: isSleeping ? 0 : isThinking ? [0.7, 1, 0.7] : [0.35, 0.7, 0.35],
          scale: isThinking ? [1, 1.35, 1] : [1, 1.15, 1],
        }}
        transition={{ duration: isThinking ? 0.85 : 2.8, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Main orb — breathing */}
      <motion.div
        className="rounded-full border-2 relative z-10 flex items-center justify-center overflow-hidden"
        style={{
          width: size,
          height: size,
          borderColor: agent.color,
          background: `radial-gradient(circle at 32% 30%, ${agent.color}55, ${agent.color}18 60%, transparent)`,
          boxShadow: isSleeping
            ? `0 0 6px ${agent.glowColor}`
            : isCiel
            ? `0 0 40px ${agent.glowColor}, 0 0 80px ${agent.color}30, inset 0 0 20px ${agent.color}25`
            : `0 0 24px ${agent.glowColor}, inset 0 0 12px ${agent.color}20`,
        }}
        animate={{
          scale: breatheScale,
          opacity: isSleeping ? 0.22 : 1,
        }}
        transition={{
          scale: { duration: breatheDuration, repeat: Infinity, ease: 'easeInOut' },
          opacity: { duration: 0.6 },
        }}
      >
        {/* Inner highlight shimmer */}
        <motion.div
          className="absolute rounded-full"
          style={{
            width: size * 0.38,
            height: size * 0.38,
            top: '18%',
            left: '18%',
            background: `radial-gradient(circle, ${agent.color}90, transparent 70%)`,
          }}
          animate={{
            opacity: isSleeping ? 0 : isThinking ? [0.5, 1, 0.5] : [0.25, 0.65, 0.25],
            scale: isThinking ? [1, 1.4, 1] : [1, 1.25, 1],
          }}
          transition={{ duration: isThinking ? 0.7 : 2.4, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Core bright dot */}
        <motion.div
          className="rounded-full z-10"
          style={{
            width: size * 0.18,
            height: size * 0.18,
            background: agent.color,
            boxShadow: `0 0 8px ${agent.color}`,
          }}
          animate={{
            opacity: isSleeping ? 0 : isThinking ? [0.7, 1, 0.7] : [0.4, 0.9, 0.4],
            scale: isThinking ? [1, 1.6, 1] : [1, 1.3, 1],
          }}
          transition={{ duration: isThinking ? 0.6 : 1.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.div>

      {/* Label */}
      <motion.div
        className="text-center z-10 pointer-events-none"
        animate={{ opacity: isSleeping ? 0.28 : 1 }}
        transition={{ duration: 0.5 }}
      >
        <div
          className={`font-bold tracking-wide leading-tight ${isCiel ? 'text-base' : 'text-sm'}`}
          style={{
            color: agent.color,
            textShadow: isSleeping ? 'none' : `0 0 12px ${agent.glowColor}`,
          }}
        >
          {agent.name}
        </div>
        <div className="text-[10px] text-gray-500 tracking-widest uppercase mt-0.5">
          {agent.role}
        </div>
      </motion.div>
    </motion.div>
  )
}
