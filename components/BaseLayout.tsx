'use client'

import { motion } from 'framer-motion'
import {
  ROOMS,
  CORRIDORS,
  CANVAS_W,
  CANVAS_H,
  WALL_SW,
  LABEL_POS,
  type CorridorDef,
} from '@/lib/rooms'
import type { AgentId, AgentStatus } from '@/lib/types'

const CORRIDOR_FLOOR = 'rgba(20,24,34,0.96)'
const CORRIDOR_EDGE = 'rgba(160,170,200,0.28)'

interface BaseLayoutProps {
  agentStatus: Record<AgentId, AgentStatus>
}

// ─────────────────────────────────────────────────────────────
// Deterministic data
// ─────────────────────────────────────────────────────────────

// Matrix code columns for Na'vi
const MATRIX_CHARS = '01ﾊﾐﾋｰｳｼﾅﾓﾆｻﾜﾂｵﾘｱﾎﾃﾏｹ'
const MATRIX_COLS = Array.from({ length: 11 }, (_, ci) => ({
  x: 297 + ci * 14,
  speed: 3.0 + (ci % 3) * 0.5,
  delay: (ci * 0.4) % 2.8,
  chars: Array.from({ length: 12 }, (_, ri) => ({
    char: MATRIX_CHARS[(ci * 13 + ri * 7 + 3) % MATRIX_CHARS.length],
    y: ri * 9,
    opacity: 0.15 + ((11 - ri) / 11) * 0.85,
  })),
}))

// Tempest dust motes
const TEMPEST_DUST = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  startX: 580 + (i * 17 + 3) % 130,
  startY: 230 + (i * 13 + 7) % 175,
  size: (i % 4 === 0) ? 0.95 : (i % 3 === 0) ? 0.7 : 0.55,
  xDrift: [0, ((i % 2 === 0) ? 1 : -1) * (4 + i % 5), 0, ((i % 2 === 0) ? -1 : 1) * (3 + i % 3), 0] as number[],
  yDrift: [0, -((i % 4) * 2 + 3), -((i % 5) * 2 + 1), -((i % 3) * 2 + 4), 0] as number[],
  duration: 10 + (i % 5) * 1.6,
  delay: (i * 0.35) % 4,
  baseOpacity: 0.4 + (i % 3) * 0.18,
}))

// Tempest book spine palette
const BOOK_COLORS = [
  'rgba(229,231,235,0.5)',
  'rgba(167,139,250,0.6)',
  'rgba(135,206,235,0.6)',
  'rgba(245,158,11,0.55)',
  'rgba(239,68,68,0.5)',
  'rgba(255,236,170,0.6)',
  'rgba(150,180,210,0.55)',
  'rgba(180,220,160,0.5)',
  'rgba(200,150,220,0.55)',
]
const bookColor = (seed: number) => BOOK_COLORS[Math.abs(seed) % BOOK_COLORS.length]

// Ciel particle flecks orbiting the spire
const CIEL_PARTICLES = Array.from({ length: 12 }, (_, i) => ({
  angle: (i / 12) * 360,
  radius: 55 + (i % 3) * 8,
  duration: 14 + (i % 5) * 2,
  delay: (i * 0.5) % 3,
}))

// Red hex grate floor
const RED_FLOOR_HEXES = (() => {
  const r = 4.4
  const colStep = 1.5 * r
  const rowStep = Math.sqrt(3) * r
  const out: Array<{ cx: number; cy: number; key: string }> = []
  for (let col = 0; col < 24; col++) {
    for (let row = 0; row < 28; row++) {
      const cx = 35 + col * colStep
      const cy = 225 + row * rowStep + (col % 2) * (rowStep / 2)
      if (cx >= 32 && cx <= 188 && cy >= 223 && cy <= 417) {
        out.push({ cx, cy, key: `${col}-${row}` })
      }
    }
  }
  return out
})()

function hexPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30)
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`
  }).join(' ')
}

// Ciel wall blinking status LEDs — placed around the inside of the circle
const CIEL_WALL_LEDS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * 2 * Math.PI - Math.PI / 2
  const r = 118
  return {
    cx: 380 + r * Math.cos(angle),
    cy: 320 + r * Math.sin(angle),
    speed: 1.3 + (i % 4) * 0.25,
    delay: (i % 7) * 0.3,
  }
})

// ─────────────────────────────────────────────────────────────
// CIEL — Circular Command Center  (cx=380, cy=320, r=130)
//   Inner floor radius: 116 (r minus half-wall plus margin)
// ─────────────────────────────────────────────────────────────

function CielSpire() {
  return (
    <g>
      {/* Hexagonal floor platform */}
      <polygon
        points={hexPoints(380, 380, 32)}
        fill="rgba(135,206,235,0.16)"
        stroke="#87CEEB" strokeWidth={0.9} strokeOpacity={0.75}
      />
      <polygon
        points={hexPoints(380, 380, 24)}
        fill="rgba(135,206,235,0.10)"
        stroke="#87CEEB" strokeWidth={0.7} strokeOpacity={0.55}
      />
      <polygon
        points={hexPoints(380, 380, 16)}
        fill="rgba(135,206,235,0.20)"
        stroke="#87CEEB" strokeWidth={0.6} strokeOpacity={0.7}
      />
      {/* Platform tick marks */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * 2 * Math.PI
        return (
          <line key={i}
            x1={380 + 26 * Math.cos(a)} y1={380 + 26 * Math.sin(a)}
            x2={380 + 30 * Math.cos(a)} y2={380 + 30 * Math.sin(a)}
            stroke="#87CEEB" strokeWidth={0.6} strokeOpacity={0.6}
          />
        )
      })}

      {/* Vertical light pillar */}
      <motion.rect
        x={376} y={245}
        width={8} height={130}
        rx={4}
        fill="url(#ciel-pillar-grad)"
        animate={{ opacity: [0.55, 0.95, 0.55] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Wider beam glow */}
      <motion.rect
        x={368} y={250}
        width={24} height={120}
        rx={10}
        fill="url(#ciel-pillar-wide-grad)"
        animate={{ opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Rotating rings around the pillar (top-down → horizontal ellipses) */}
      <motion.ellipse
        cx={380} cy={370} rx={42} ry={11}
        fill="none" stroke="#87CEEB" strokeWidth={1.1} strokeDasharray="7 5"
        animate={{ rotate: 360 }}
        transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '380px 370px' }}
      />
      <motion.ellipse
        cx={380} cy={340} rx={34} ry={9}
        fill="none" stroke="#87CEEB" strokeWidth={0.9} strokeDasharray="5 4"
        animate={{ rotate: -360 }}
        transition={{ duration: 11, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '380px 340px' }}
      />
      <motion.ellipse
        cx={380} cy={310} rx={26} ry={7}
        fill="none" stroke="#87CEEB" strokeWidth={0.8} strokeDasharray="4 3"
        animate={{ rotate: 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '380px 310px' }}
      />
      <motion.ellipse
        cx={380} cy={280} rx={18} ry={5}
        fill="none" stroke="#87CEEB" strokeWidth={0.7} strokeDasharray="3 2"
        animate={{ rotate: -360 }}
        transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '380px 280px' }}
      />

      {/* Top floating energy orb */}
      <motion.g
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <motion.circle cx={380} cy={250} r={22}
          fill="rgba(135,206,235,0.13)"
          animate={{ opacity: [0.45, 0.85, 0.45], r: [20, 24, 20] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.circle cx={380} cy={250} r={12}
          fill="rgba(135,206,235,0.35)"
          animate={{ opacity: [0.55, 0.9, 0.55] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.circle cx={380} cy={250} r={6}
          fill="rgba(255,255,255,0.92)"
          animate={{ opacity: [0.8, 1, 0.8], r: [5, 7, 5] }}
          transition={{ duration: 2.0, repeat: Infinity, ease: 'easeInOut' }}
        />
        <circle cx={380} cy={250} r={2.6} fill="#FFFFFF" />
      </motion.g>

      {/* Particle flecks orbiting the pillar */}
      {CIEL_PARTICLES.map((p, i) => (
        <motion.g key={`p-${i}`}
          animate={{ rotate: 360 }}
          transition={{ duration: p.duration, repeat: Infinity, ease: 'linear', delay: p.delay }}
          style={{ transformOrigin: '380px 320px' }}
        >
          <motion.circle
            cx={380} cy={320 - p.radius}
            r={1.3}
            fill="#87CEEB"
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.5 + (i % 3) * 0.4, repeat: Infinity, ease: 'easeInOut', delay: p.delay }}
            style={{ filter: 'drop-shadow(0 0 3px #87CEEB)' }}
          />
        </motion.g>
      ))}
    </g>
  )
}

function CielFurniture() {
  return (
    <g>
      {/* Checkered tile floor clipped to circle */}
      <g clipPath="url(#ciel-circle-clip)">
        <rect x={250} y={190} width={260} height={260} fill="url(#ciel-tiles)" />

        {/* Hologram scanline sweeping across the floor */}
        <motion.g
          animate={{ y: [0, 240, 0] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <rect x={252} y={195} width={256} height={1.4} fill="rgba(135,206,235,0.55)" />
          <rect x={252} y={197} width={256} height={0.7} fill="rgba(135,206,235,0.25)" />
          <rect x={252} y={199} width={256} height={0.4} fill="rgba(135,206,235,0.15)" />
        </motion.g>
      </g>

      {/* 8 wall-mounted terminals around the inside of the circle */}
      {Array.from({ length: 8 }, (_, i) => {
        const angle = (i / 8) * 2 * Math.PI - Math.PI / 2
        // Skip positions where corridors are (top, bottom, left, right cardinal)
        if (i === 0 || i === 2 || i === 4 || i === 6) return null
        const r = 102
        const x = 380 + r * Math.cos(angle)
        const y = 320 + r * Math.sin(angle)
        return (
          <g key={`term-${i}`}>
            {/* glow halo */}
            <motion.circle cx={x} cy={y} r={10} fill="rgba(135,206,235,0.18)"
              animate={{ opacity: [0.35, 0.7, 0.35] }}
              transition={{ duration: 2.5 + (i % 2) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.18 }} />
            {/* terminal housing */}
            <rect x={x - 7} y={y - 5} width={14} height={10} rx={1.5}
              fill="rgba(135,206,235,0.18)" stroke="#87CEEB" strokeWidth={0.6} strokeOpacity={0.65} />
            <rect x={x - 5.8} y={y - 3.8} width={11.6} height={6} rx={0.6} fill="rgba(135,206,235,0.4)" />
            <motion.line x1={x - 5} y1={y - 2} x2={x + 5} y2={y - 2}
              stroke="#87CEEB" strokeWidth={0.45}
              animate={{ opacity: [0.25, 0.95, 0.25] }}
              transition={{ duration: 1.3 + (i % 3) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.22 }} />
            <motion.line x1={x - 5} y1={y - 0.4} x2={x + 2} y2={y - 0.4}
              stroke="#87CEEB" strokeWidth={0.4}
              animate={{ opacity: [0.15, 0.7, 0.15] }}
              transition={{ duration: 1.6 + (i % 2) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 + 0.4 }} />
            <motion.circle cx={x} cy={y + 3.4} r={0.7} fill="#87CEEB"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.3 + (i % 2) * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }} />
          </g>
        )
      })}

      {/* Wall blinking status LEDs around inside perimeter */}
      {CIEL_WALL_LEDS.map((l, i) => (
        <motion.circle key={`led-${i}`}
          cx={l.cx} cy={l.cy} r={0.9}
          fill="#87CEEB"
          animate={{ opacity: [0.25, 1, 0.25] }}
          transition={{ duration: l.speed, repeat: Infinity, ease: 'easeInOut', delay: l.delay }}
          style={{ filter: 'drop-shadow(0 0 2px #87CEEB)' }}
        />
      ))}

      {/* The holographic spire dominates the upper center */}
      <CielSpire />
    </g>
  )
}

// ─────────────────────────────────────────────────────────────
// NA'VI — Server Room  (floor 270,40 → 490,160)
// ─────────────────────────────────────────────────────────────
function NaviFurniture() {
  return (
    <g>
      {/* Circuit board floor */}
      <rect x={270} y={40} width={220} height={120} fill="url(#navi-circuit)" />

      {/* Heavy energy conduit lines across floor */}
      <g>
        <line x1={285} y1={100} x2={475} y2={100} stroke="#A78BFA" strokeWidth={0.7} strokeOpacity={0.6} strokeDasharray="4 3" />
        <line x1={285} y1={130} x2={475} y2={130} stroke="#A78BFA" strokeWidth={0.7} strokeOpacity={0.6} strokeDasharray="4 3" />
        <line x1={310} y1={50} x2={310} y2={155} stroke="#A78BFA" strokeWidth={0.7} strokeOpacity={0.6} strokeDasharray="4 3" />
        <line x1={450} y1={50} x2={450} y2={155} stroke="#A78BFA" strokeWidth={0.7} strokeOpacity={0.6} strokeDasharray="4 3" />
        {[[310, 100], [380, 100], [450, 100], [310, 130], [450, 130]].map(([cx, cy], i) => (
          <motion.circle key={i} cx={cx} cy={cy} r={1.8} fill="#A78BFA"
            animate={{ opacity: [0.45, 1, 0.45] }}
            transition={{ duration: 1.4 + (i % 3) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.25 }}
            style={{ filter: 'drop-shadow(0 0 3px #A78BFA)' }} />
        ))}
      </g>

      {/* Server rack towers — left wall (6 tall units) */}
      {[48, 66, 84, 102, 120, 138].map((y, i) => (
        <g key={`L${i}`}>
          <rect x={273} y={y - 0.5} width={17} height={17} fill="rgba(167,139,250,0.10)" />
          <rect x={275} y={y} width={13} height={16} rx={1.2} fill="rgba(40,28,75,0.92)" stroke="#A78BFA" strokeWidth={0.6} strokeOpacity={0.7} />
          {[2, 4, 6, 8].map(dy => (
            <line key={dy} x1={276} y1={y + dy} x2={287} y2={y + dy} stroke="#A78BFA" strokeWidth={0.3} strokeOpacity={0.45} />
          ))}
          <rect x={276.5} y={y + 10} width={10} height={2.6} fill="rgba(22,255,128,0.32)" />
          <motion.circle cx={278} cy={y + 14} r={0.75} fill="#16FF80"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.1 + (i % 3) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.18 }} />
          <motion.circle cx={281} cy={y + 14} r={0.75} fill="#A78BFA"
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.4 + (i % 2) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.22 + 0.2 }} />
          <motion.circle cx={284} cy={y + 14} r={0.75} fill="#EF4444"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.3 + (i % 3) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 + 0.5 }} />
        </g>
      ))}

      {/* Server rack towers — right wall */}
      {[48, 66, 84, 102, 120, 138].map((y, i) => (
        <g key={`R${i}`}>
          <rect x={470} y={y - 0.5} width={17} height={17} fill="rgba(167,139,250,0.10)" />
          <rect x={472} y={y} width={13} height={16} rx={1.2} fill="rgba(40,28,75,0.92)" stroke="#A78BFA" strokeWidth={0.6} strokeOpacity={0.7} />
          {[2, 4, 6, 8].map(dy => (
            <line key={dy} x1={473} y1={y + dy} x2={484} y2={y + dy} stroke="#A78BFA" strokeWidth={0.3} strokeOpacity={0.45} />
          ))}
          <rect x={473.5} y={y + 10} width={10} height={2.6} fill="rgba(22,255,128,0.32)" />
          <motion.circle cx={475} cy={y + 14} r={0.75} fill="#16FF80"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.2 + (i % 3) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.25 + 0.4 }} />
          <motion.circle cx={478} cy={y + 14} r={0.75} fill="#A78BFA"
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.5 + (i % 2) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 + 0.7 }} />
          <motion.circle cx={481} cy={y + 14} r={0.75} fill="#EF4444"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.4 + (i % 3) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.27 + 1.0 }} />
        </g>
      ))}

      {/* Top wall monitors */}
      {([300, 330, 360, 400, 430, 460] as const).map((x, i) => (
        <g key={`mon-${i}`}>
          <motion.rect x={x - 1.5} y={31.5} width={18} height={12}
            fill="rgba(22,255,128,0.12)"
            animate={{ opacity: [0.3, 0.7, 0.3] }}
            transition={{ duration: 1.4 + (i % 3) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }} />
          <rect x={x} y={33} width={15} height={9} rx={1} fill="rgba(167,139,250,0.22)" stroke="#A78BFA" strokeWidth={0.5} strokeOpacity={0.7} />
          <rect x={x + 1} y={34} width={13} height={5.5} rx={0.5} fill="rgba(22,255,128,0.2)" />
          <motion.line x1={x + 1.5} y1={36} x2={x + 13.5} y2={36}
            stroke="#16FF80" strokeWidth={0.45}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.1 + (i % 3) * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 }} />
        </g>
      ))}

      {/* Matrix code scrolling on back wall (clipped to floor) */}
      <g clipPath="url(#navi-floor-clip)">
        {MATRIX_COLS.map((col, i) => (
          <motion.g key={`matrix-${i}`}
            animate={{ y: [-40, 110] }}
            transition={{ duration: col.speed, repeat: Infinity, ease: 'linear', delay: col.delay }}
          >
            {col.chars.map((c, ci) => (
              <text key={ci} x={col.x} y={45 + c.y}
                fill="#16FF80" fillOpacity={c.opacity}
                style={{ fontSize: '6.5px', fontFamily: 'ui-monospace, monospace', fontWeight: 700 }}
              >
                {c.char}
              </text>
            ))}
          </motion.g>
        ))}
      </g>

      {/* Central processing node — bigger now */}
      <rect x={355} y={88} width={50} height={28} rx={2.5}
        fill="rgba(167,139,250,0.18)" stroke="#A78BFA" strokeWidth={0.7} strokeOpacity={0.65} />
      <rect x={358} y={91} width={44} height={15} rx={1.2} fill="rgba(167,139,250,0.32)" />
      <motion.line x1={360} y1={96} x2={400} y2={96}
        stroke="#16FF80" strokeWidth={0.45}
        animate={{ opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.line x1={360} y1={100} x2={392} y2={100}
        stroke="#16FF80" strokeWidth={0.45}
        animate={{ opacity: [0.2, 0.85, 0.2] }}
        transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }} />
      <motion.line x1={360} y1={103.5} x2={388} y2={103.5}
        stroke="#16FF80" strokeWidth={0.45}
        animate={{ opacity: [0.3, 0.8, 0.3] }}
        transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }} />
      {[362, 369, 376, 383, 390, 397].map((cx, i) => (
        <motion.circle key={i} cx={cx} cy={111} r={1.1}
          fill={i % 2 === 0 ? '#A78BFA' : '#16FF80'}
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.2 + (i % 3) * 0.2, repeat: Infinity, delay: i * 0.2 }} />
      ))}
    </g>
  )
}

// ─────────────────────────────────────────────────────────────
// SKYE — Workshop  (floor 270,480 → 490,600)
// ─────────────────────────────────────────────────────────────
function SkyeFurniture() {
  return (
    <g>
      {/* Wooden plank floor */}
      <rect x={270} y={480} width={220} height={120} fill="url(#skye-wood)" />

      {/* Circuit etchings on wood */}
      <g opacity={0.3}>
        <line x1={285} y1={510} x2={475} y2={510} stroke="#F59E0B" strokeWidth={0.4} />
        <line x1={285} y1={550} x2={475} y2={550} stroke="#F59E0B" strokeWidth={0.4} />
        <line x1={320} y1={500} x2={320} y2={580} stroke="#F59E0B" strokeWidth={0.4} />
        <line x1={380} y1={500} x2={380} y2={580} stroke="#F59E0B" strokeWidth={0.4} />
        <line x1={440} y1={500} x2={440} y2={580} stroke="#F59E0B" strokeWidth={0.4} />
        {[[320, 510], [380, 510], [440, 510], [320, 550], [380, 550], [440, 550]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={1.4} fill="#F59E0B" opacity={0.55} />
        ))}
      </g>

      {/* Flickering amber light overlay */}
      <motion.rect x={270} y={480} width={220} height={120}
        fill="rgba(255,200,80,0.08)"
        animate={{ opacity: [1, 0.55, 1, 0.85, 1, 1, 0.45, 1, 0.9, 1] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'linear' }} />

      {/* Top workbench */}
      <rect x={278} y={481} width={204} height={13} rx={1.5}
        fill="rgba(120,80,45,0.85)" stroke="#F59E0B" strokeWidth={0.6} strokeOpacity={0.6} />
      <line x1={278} y1={487} x2={482} y2={487} stroke="rgba(70,45,20,0.55)" strokeWidth={0.4} />

      {/* CRT monitors on top desk — 5 of them */}
      {([[290, 481], [328, 481], [366, 481], [404, 481], [442, 481]] as const).map(([x, y], i) => (
        <g key={`crt-${i}`}>
          <motion.rect x={x - 2} y={y - 14} width={20} height={17}
            fill="rgba(245,158,11,0.2)"
            animate={{ opacity: [0.4, 0.85, 0.4] }}
            transition={{ duration: 2.2 + i * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 }} />
          <rect x={x} y={y - 12} width={16} height={14} rx={3}
            fill="rgba(70,50,35,0.92)" stroke="#F59E0B" strokeWidth={0.6} strokeOpacity={0.75} />
          <rect x={x + 1.8} y={y - 10.5} width={12.4} height={8} rx={1.2} fill="rgba(245,158,11,0.45)" />
          <motion.rect x={x + 1.8} width={12.4} height={0.7}
            fill="rgba(255,220,140,0.9)"
            animate={{ y: [y - 10, y - 3, y - 10] }}
            transition={{ duration: 1.6 + i * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }} />
          <motion.rect x={x + 1.8} y={y - 10.5} width={12.4} height={8} rx={1.2}
            fill="rgba(0,0,0,0.65)"
            animate={{ opacity: [0, 0, 0.35, 0, 0, 0.18, 0] }}
            transition={{ duration: 4.5 + i * 0.7, repeat: Infinity, ease: 'linear', delay: i * 0.6 }} />
          <motion.circle cx={x + 13.5} cy={y + 1.4} r={0.55} fill="#16FF80"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.4 + i * 0.2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.25 }} />
        </g>
      ))}

      {/* Keyboards in front of CRTs */}
      {[294, 332, 370, 408, 446].map((x, i) => (
        <g key={`kb-${i}`}>
          <rect x={x} y={488} width={12} height={3.5} rx={0.5}
            fill="rgba(80,55,25,0.8)" stroke="#F59E0B" strokeWidth={0.4} strokeOpacity={0.6} />
          {[0, 1.7, 3.4, 5.1, 6.8, 8.5, 10.2].map((dx, j) => (
            <rect key={j} x={x + 0.7 + dx} y={488.8} width={1} height={1.9} fill="rgba(245,158,11,0.45)" />
          ))}
        </g>
      ))}

      {/* Right side: tower PC */}
      <rect x={460} y={500} width={12} height={26} rx={1}
        fill="rgba(60,40,25,0.92)" stroke="#F59E0B" strokeWidth={0.55} strokeOpacity={0.65} />
      <line x1={462} y1={504} x2={470} y2={504} stroke="#F59E0B" strokeWidth={0.4} strokeOpacity={0.55} />
      <line x1={462} y1={507} x2={470} y2={507} stroke="#F59E0B" strokeWidth={0.4} strokeOpacity={0.45} />
      <rect x={462.5} y={511} width={7} height={5} fill="rgba(245,158,11,0.3)" />
      <motion.circle cx={466} cy={522} r={1.2} fill="#F59E0B"
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 1.4, repeat: Infinity }} />

      {/* Left side: tape reel deck */}
      <rect x={283} y={503} width={18} height={11} rx={1}
        fill="rgba(60,40,25,0.92)" stroke="#F59E0B" strokeWidth={0.55} strokeOpacity={0.6} />
      <motion.circle cx={288} cy={508.5} r={3} fill="none" stroke="#F59E0B" strokeWidth={0.55} strokeOpacity={0.75}
        animate={{ rotate: 360 }}
        transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '288px 508.5px' }} />
      <motion.circle cx={296} cy={508.5} r={3} fill="none" stroke="#F59E0B" strokeWidth={0.55} strokeOpacity={0.75}
        animate={{ rotate: 360 }}
        transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '296px 508.5px' }} />

      {/* Tool rack on right wall */}
      <g>
        <rect x={478} y={530} width={7} height={56} rx={0.8}
          fill="rgba(60,40,25,0.85)" stroke="#F59E0B" strokeWidth={0.5} strokeOpacity={0.6} />
        <rect x={479.5} y={533} width={4} height={3} fill="rgba(245,158,11,0.6)" />
        <rect x={481} y={536} width={1} height={5} fill="rgba(80,55,25,0.9)" />
        <rect x={480} y={545} width={2} height={1.5} fill="rgba(245,158,11,0.55)" />
        <rect x={480.7} y={546.5} width={0.8} height={6} fill="rgba(180,180,200,0.65)" />
        <rect x={480} y={558} width={3} height={1.5} fill="rgba(180,180,200,0.55)" />
        <line x1={481.5} y1={559.5} x2={481.5} y2={567} stroke="rgba(180,180,200,0.55)" strokeWidth={0.5} />
        <rect x={479.5} y={572} width={4} height={2} fill="rgba(180,180,200,0.5)" />
        {[535, 545, 555, 565, 578].map((y, i) => (
          <line key={i} x1={478.5} y1={y} x2={484.5} y2={y} stroke="rgba(245,158,11,0.4)" strokeWidth={0.25} />
        ))}
      </g>

      {/* Document piles along bottom */}
      {[285, 305, 325, 350, 375, 400, 425, 450].map((x, i) => (
        <g key={`d-${i}`}>
          <rect x={x} y={588} width={12 + (i % 2) * 4} height={6.5} rx={0.5}
            fill="rgba(245,158,11,0.25)" stroke="#F59E0B" strokeWidth={0.4} strokeOpacity={0.5} />
          <line x1={x + 2} y1={591} x2={x + 9 + (i % 2) * 3} y2={591}
            stroke="#F59E0B" strokeWidth={0.3} strokeOpacity={0.45} />
        </g>
      ))}

      {/* Floppy disks */}
      {([[300, 596], [340, 596], [400, 596], [435, 596]] as const).map(([x, y], i) => (
        <g key={`fd-${i}`}>
          <rect x={x} y={y} width={6.5} height={6.5} rx={0.6}
            fill="rgba(60,40,25,0.92)" stroke="#F59E0B" strokeWidth={0.4} strokeOpacity={0.6} />
          <rect x={x + 1.5} y={y + 0.5} width={3.5} height={1.8} fill="rgba(245,158,11,0.6)" />
          <circle cx={x + 3.2} cy={y + 4.3} r={0.65} fill="#F59E0B" opacity={0.6} />
        </g>
      ))}

      {/* Desk lamp */}
      <line x1={475} y1={494} x2={475} y2={500} stroke="#F59E0B" strokeWidth={1.1} strokeOpacity={0.55} />
      <motion.circle cx={475} cy={502} r={3}
        fill="rgba(245,158,11,0.6)" stroke="#F59E0B" strokeWidth={0.5} strokeOpacity={0.7}
        animate={{ opacity: [0.65, 1, 0.7, 1, 0.5, 1] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }} />
    </g>
  )
}

// ─────────────────────────────────────────────────────────────
// TEMPEST — Library  (floor 575,230 → 725,410)
// ─────────────────────────────────────────────────────────────
function TempestFurniture() {
  return (
    <g>
      {/* Stone tile floor */}
      <rect x={575} y={230} width={150} height={180} fill="url(#tempest-stones)" />

      {/* Top bookshelf along upper wall — colored spines */}
      <rect x={583} y={232} width={134} height={11} rx={1}
        fill="rgba(60,55,75,0.9)" stroke="#E5E7EB" strokeWidth={0.5} strokeOpacity={0.6} />
      {Array.from({ length: 44 }, (_, j) => {
        const x = 584 + j * 3
        const w = 2 + ((j % 3) === 0 ? 0.7 : 0)
        return <rect key={`tsb-${j}`} x={x} y={234} width={w} height={8} fill={bookColor(j * 5 + 1)} />
      })}

      {/* Left bookshelf */}
      <rect x={577} y={245} width={11} height={158} rx={1}
        fill="rgba(60,55,75,0.9)" stroke="#E5E7EB" strokeWidth={0.5} strokeOpacity={0.6} />
      {[247, 261, 275, 289, 303, 317, 331, 345, 359, 373, 387].map((y, i) => (
        <g key={`Lbk-${i}`}>
          <line x1={577} y1={y + 11} x2={588} y2={y + 11} stroke="#E5E7EB" strokeWidth={0.3} strokeOpacity={0.35} />
          {[578.5, 580.8, 583.1, 585.4].map((x, j) => (
            <rect key={j} x={x} y={y} width={1.9 + ((i + j) % 3 === 0 ? 0.6 : 0)} height={11}
              fill={bookColor(i * 7 + j * 3)} />
          ))}
        </g>
      ))}

      {/* Right bookshelf */}
      <rect x={712} y={245} width={11} height={158} rx={1}
        fill="rgba(60,55,75,0.9)" stroke="#E5E7EB" strokeWidth={0.5} strokeOpacity={0.6} />
      {[247, 261, 275, 289, 303, 317, 331, 345, 359, 373, 387].map((y, i) => (
        <g key={`Rbk-${i}`}>
          <line x1={712} y1={y + 11} x2={723} y2={y + 11} stroke="#E5E7EB" strokeWidth={0.3} strokeOpacity={0.35} />
          {[713.5, 715.8, 718.1, 720.4].map((x, j) => (
            <rect key={j} x={x} y={y} width={1.9 + ((i + j) % 4 === 0 ? 0.6 : 0)} height={11}
              fill={bookColor(i * 5 + j * 11 + 2)} />
          ))}
        </g>
      ))}

      {/* Chandelier in center — multi-layer glow */}
      <g>
        <motion.circle cx={650} cy={290} r={28}
          fill="rgba(255,235,170,0.10)"
          animate={{ opacity: [0.4, 0.8, 0.4], r: [26, 30, 26] }}
          transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.circle cx={650} cy={290} r={16}
          fill="rgba(255,235,170,0.22)"
          animate={{ opacity: [0.55, 0.9, 0.55] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.circle cx={650} cy={290} r={9}
          fill="rgba(255,250,225,0.85)"
          animate={{ opacity: [0.8, 1, 0.8], r: [8, 10, 8] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }} />
        <circle cx={650} cy={290} r={3.6} fill="#FFFCEA" />
        {/* Hanging crystals */}
        {[[638, 296], [662, 296], [644, 304], [656, 304], [650, 308]].map(([cx, cy], i) => (
          <motion.g key={i}
            animate={{ y: [0, 1.5, 0] }}
            transition={{ duration: 3 + i * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
          >
            <line x1={650} y1={290} x2={cx} y2={cy} stroke="rgba(229,231,235,0.35)" strokeWidth={0.4} />
            <circle cx={cx} cy={cy} r={1.4} fill="rgba(255,250,225,0.85)" />
          </motion.g>
        ))}
      </g>

      {/* Reading desk (lower-center) */}
      <rect x={628} y={362} width={44} height={26} rx={2.5}
        fill="rgba(70,65,80,0.75)" stroke="#E5E7EB" strokeWidth={0.6} strokeOpacity={0.65} />
      <rect x={630} y={364} width={40} height={22} rx={1.5} fill="rgba(229,231,235,0.08)" />
      {/* Open book on desk */}
      <rect x={636} y={368} width={28} height={14} rx={0.6}
        fill="rgba(255,250,235,0.6)" stroke="#E5E7EB" strokeWidth={0.4} strokeOpacity={0.75} />
      <line x1={650} y1={368} x2={650} y2={382} stroke="rgba(80,75,90,0.6)" strokeWidth={0.5} />
      {[371, 374, 377, 380].map(y => (
        <g key={`pg-${y}`}>
          <line x1={638} y1={y} x2={649} y2={y} stroke="rgba(80,75,90,0.55)" strokeWidth={0.3} />
          <line x1={651} y1={y} x2={662} y2={y} stroke="rgba(80,75,90,0.55)" strokeWidth={0.3} />
        </g>
      ))}

      {/* Floating books around the chandelier */}
      {([
        [598, 274, 0,   3.4],
        [702, 268, 1.6, 3.8],
        [612, 340, 0.5, 4.0],
        [695, 345, 1.1, 3.6],
      ] as const).map(([x, y, delay, dur], i) => (
        <motion.g key={`fb-${i}`}
          animate={{ y: [0, -5, 0], rotate: [-2, 2, -2] }}
          transition={{ duration: dur, repeat: Infinity, ease: 'easeInOut', delay }}
          style={{ transformOrigin: `${x + 5}px ${y + 4}px` }}
        >
          <rect x={x} y={y} width={11} height={9} rx={0.5}
            fill="rgba(229,231,235,0.28)" stroke="#E5E7EB" strokeWidth={0.5} strokeOpacity={0.65} />
          <line x1={x + 4} y1={y} x2={x + 4} y2={y + 9} stroke="#E5E7EB" strokeWidth={0.4} strokeOpacity={0.55} />
          <line x1={x + 5.5} y1={y + 2.5} x2={x + 10} y2={y + 2.5}
            stroke="#E5E7EB" strokeWidth={0.3} strokeOpacity={0.5} />
          <line x1={x + 5.5} y1={y + 4.5} x2={x + 10} y2={y + 4.5}
            stroke="#E5E7EB" strokeWidth={0.3} strokeOpacity={0.5} />
          <line x1={x + 5.5} y1={y + 6.5} x2={x + 9} y2={y + 6.5}
            stroke="#E5E7EB" strokeWidth={0.3} strokeOpacity={0.5} />
        </motion.g>
      ))}

      {/* Dust particles */}
      <g clipPath="url(#tempest-floor-clip)">
        {TEMPEST_DUST.map(d => (
          <motion.circle key={`dust-${d.id}`}
            cx={d.startX} cy={d.startY} r={d.size}
            fill="rgba(255,250,230,0.9)"
            animate={{
              x: d.xDrift, y: d.yDrift,
              opacity: [d.baseOpacity * 0.4, d.baseOpacity, d.baseOpacity * 0.5, d.baseOpacity * 0.8, d.baseOpacity * 0.4],
            }}
            transition={{ duration: d.duration, repeat: Infinity, ease: 'easeInOut', delay: d.delay }}
          />
        ))}
      </g>
    </g>
  )
}

// ─────────────────────────────────────────────────────────────
// RED — Security Hub  (floor 35,230 → 185,410)
// ─────────────────────────────────────────────────────────────
function RedFurniture() {
  return (
    <g>
      {/* Hex metal grate floor */}
      <g opacity={0.5}>
        {RED_FLOOR_HEXES.map(h => (
          <polygon key={h.key}
            points={hexPoints(h.cx, h.cy, 3.6)}
            fill="rgba(239,68,68,0.05)"
            stroke="#EF4444" strokeWidth={0.3} strokeOpacity={0.55} />
        ))}
      </g>

      {/* Warning stripes on all 4 floor edges */}
      <rect x={35} y={230} width={150} height={6} fill="url(#warning-stripes)" />
      <rect x={35} y={404} width={150} height={6} fill="url(#warning-stripes)" />
      <rect x={35} y={236} width={6} height={168} fill="url(#warning-stripes)" />
      <rect x={179} y={236} width={6} height={168} fill="url(#warning-stripes)" />

      {/* Armor displays on top wall */}
      <g>
        <rect x={48} y={241} width={124} height={11} rx={1}
          fill="rgba(40,15,20,0.92)" stroke="#EF4444" strokeWidth={0.55} strokeOpacity={0.65} />
        {/* Helmet */}
        <g>
          <circle cx={56} cy={246} r={3.4} fill="rgba(180,180,200,0.5)" stroke="#EF4444" strokeWidth={0.4} strokeOpacity={0.75} />
          <rect x={54.4} y={247.5} width={3.2} height={1.6} fill="rgba(40,15,20,0.7)" />
        </g>
        {/* Chestplate */}
        <path d="M68,243 L78,243 L79,245.5 L78.5,250.5 L77,251.5 L69,251.5 L67.5,250.5 L67,245.5 Z"
          fill="rgba(180,180,200,0.45)" stroke="#EF4444" strokeWidth={0.4} strokeOpacity={0.75} />
        <line x1={73} y1={244} x2={73} y2={251} stroke="rgba(40,15,20,0.6)" strokeWidth={0.45} />
        {/* Gauntlet */}
        <rect x={85} y={244} width={5} height={6.5} rx={0.6}
          fill="rgba(180,180,200,0.45)" stroke="#EF4444" strokeWidth={0.35} strokeOpacity={0.75} />
        <line x1={85} y1={246.5} x2={90} y2={246.5} stroke="rgba(40,15,20,0.55)" strokeWidth={0.3} />
        {/* Sword */}
        <line x1={97} y1={243} x2={97} y2={251} stroke="rgba(200,200,220,0.75)" strokeWidth={0.75} />
        <line x1={95} y1={243.5} x2={99} y2={243.5} stroke="rgba(180,140,80,0.75)" strokeWidth={0.8} />
        <rect x={96.6} y={250.8} width={0.8} height={1.4} fill="rgba(180,140,80,0.75)" />
        {/* Shield */}
        <path d="M105,243 L113,243 L113,247.5 L109,251 L105,247.5 Z"
          fill="rgba(180,180,200,0.45)" stroke="#EF4444" strokeWidth={0.4} strokeOpacity={0.75} />
        <line x1={109} y1={244} x2={109} y2={250.5} stroke="rgba(40,15,20,0.6)" strokeWidth={0.4} />
        {/* Tactical mask */}
        <rect x={119} y={244} width={7} height={5} rx={1.8}
          fill="rgba(180,180,200,0.45)" stroke="#EF4444" strokeWidth={0.35} strokeOpacity={0.75} />
        <circle cx={120.7} cy={246.2} r={0.6} fill="rgba(40,15,20,0.75)" />
        <circle cx={124.3} cy={246.2} r={0.6} fill="rgba(40,15,20,0.75)" />
        {/* Boots */}
        <rect x={132} y={245} width={4} height={5.5} rx={0.5}
          fill="rgba(80,55,30,0.6)" stroke="#EF4444" strokeWidth={0.35} strokeOpacity={0.7} />
        <rect x={138} y={245} width={4} height={5.5} rx={0.5}
          fill="rgba(80,55,30,0.6)" stroke="#EF4444" strokeWidth={0.35} strokeOpacity={0.7} />
        {/* Heavy rifle */}
        <rect x={148} y={246.5} width={9} height={1.6} fill="rgba(50,50,55,0.85)" stroke="#EF4444" strokeWidth={0.3} strokeOpacity={0.65} />
        <rect x={153} y={244.5} width={1.4} height={2.2} fill="rgba(50,50,55,0.85)" />
        <rect x={147.5} y={247.6} width={1.6} height={3.4} fill="rgba(50,50,55,0.85)" />
        {/* Grenade */}
        <circle cx={164} cy={247} r={2.2} fill="rgba(60,80,55,0.85)" stroke="#EF4444" strokeWidth={0.35} strokeOpacity={0.7} />
        <rect x={163.4} y={244.4} width={1.2} height={1} fill="rgba(80,55,30,0.85)" />
        {/* Mount hooks */}
        {[54, 73, 87, 97, 109, 122, 134, 140, 152, 164].map((cx, i) => (
          <rect key={i} x={cx - 0.5} y={241.4} width={1} height={1.2} fill="rgba(239,68,68,0.6)" />
        ))}
      </g>

      {/* Security cameras in 4 corners */}
      {([
        [46, 256, 'br'],
        [174, 256, 'bl'],
        [46, 392, 'tr'],
        [174, 392, 'tl'],
      ] as const).map(([cx, cy, dir], i) => {
        const lx = dir.includes('r') ? cx + 2.5 : cx - 2.5
        const ly = dir.includes('b') ? cy + 1.8 : cy - 1.8
        return (
          <g key={`cam-${i}`}>
            <rect x={cx - 2} y={cy - 2} width={4} height={4}
              fill="rgba(239,68,68,0.4)" stroke="#EF4444" strokeWidth={0.45} strokeOpacity={0.75} />
            <circle cx={cx} cy={cy} r={3.4}
              fill="rgba(40,15,20,0.85)" stroke="#EF4444" strokeWidth={0.55} strokeOpacity={0.75} />
            <circle cx={lx} cy={ly} r={1.4}
              fill="#0a0202" stroke="#EF4444" strokeWidth={0.4} strokeOpacity={0.85} />
            <motion.circle cx={lx} cy={ly} r={0.65} fill="#EF4444"
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.0 + (i % 2) * 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.25 }} />
          </g>
        )
      })}

      {/* Pulsing red alert light — top-right corner of inner floor */}
      <g>
        <motion.circle cx={166} cy={272} r={14}
          fill="none" stroke="#EF4444" strokeWidth={0.9}
          animate={{ opacity: [0, 0.7, 0], r: [5, 16, 5] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }} />
        <motion.circle cx={166} cy={272} r={4.5} fill="#EF4444"
          animate={{ opacity: [0.4, 1, 0.4], r: [3.6, 5.5, 3.6] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }} />
        <line x1={166} y1={264} x2={166} y2={268} stroke="#EF4444" strokeWidth={0.85} strokeOpacity={0.7} />
      </g>

      {/* Central security console */}
      <rect x={82} y={336} width={56} height={26} rx={2.5}
        fill="rgba(60,20,25,0.92)" stroke="#EF4444" strokeWidth={0.75} strokeOpacity={0.7} />
      <rect x={85} y={339} width={50} height={15} rx={1.2} fill="rgba(239,68,68,0.3)" />
      <motion.line x1={87} y1={343} x2={132} y2={343}
        stroke="#EF4444" strokeWidth={0.5}
        animate={{ opacity: [0.3, 0.95, 0.3] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.line x1={87} y1={346.5} x2={125} y2={346.5}
        stroke="#EF4444" strokeWidth={0.5}
        animate={{ opacity: [0.2, 0.75, 0.2] }}
        transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }} />
      <motion.line x1={87} y1={350} x2={128} y2={350}
        stroke="#EF4444" strokeWidth={0.5}
        animate={{ opacity: [0.3, 0.85, 0.3] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut', delay: 1.0 }} />
      {[89, 97, 105, 113, 121, 129].map((cx, i) => (
        <motion.circle key={i} cx={cx} cy={358} r={1.4} fill="#EF4444"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.2 + (i % 3) * 0.2, repeat: Infinity, delay: i * 0.3 }} />
      ))}
    </g>
  )
}

// ─────────────────────────────────────────────────────────────
// Corridor energy flow
// ─────────────────────────────────────────────────────────────
function CorridorEnergy({ c }: { c: CorridorDef }) {
  const from = c.fromAgentSide
  const to = c.toCielSide

  // Compute chevron orientation
  const dirIsDown = c.axis === 'v' && to.y > from.y
  const dirIsUp = c.axis === 'v' && to.y < from.y
  const dirIsRight = c.axis === 'h' && to.x > from.x
  const dirIsLeft = c.axis === 'h' && to.x < from.x

  return (
    <g>
      {/* Floor color tint */}
      <rect x={c.x} y={c.y} width={c.w} height={c.h}
        fill={c.color} opacity={0.08} />

      {/* Direction chevrons in the corridor floor */}
      {[0.28, 0.5, 0.72].map((t, ti) => {
        const px = from.x + (to.x - from.x) * t
        const py = from.y + (to.y - from.y) * t
        if (dirIsDown) {
          return (
            <g key={ti} opacity={0.5}>
              <line x1={px - 4} y1={py - 2} x2={px} y2={py + 2} stroke={c.color} strokeWidth={1} />
              <line x1={px + 4} y1={py - 2} x2={px} y2={py + 2} stroke={c.color} strokeWidth={1} />
            </g>
          )
        }
        if (dirIsUp) {
          return (
            <g key={ti} opacity={0.5}>
              <line x1={px - 4} y1={py + 2} x2={px} y2={py - 2} stroke={c.color} strokeWidth={1} />
              <line x1={px + 4} y1={py + 2} x2={px} y2={py - 2} stroke={c.color} strokeWidth={1} />
            </g>
          )
        }
        if (dirIsRight) {
          return (
            <g key={ti} opacity={0.5}>
              <line x1={px - 2} y1={py - 4} x2={px + 2} y2={py} stroke={c.color} strokeWidth={1} />
              <line x1={px - 2} y1={py + 4} x2={px + 2} y2={py} stroke={c.color} strokeWidth={1} />
            </g>
          )
        }
        if (dirIsLeft) {
          return (
            <g key={ti} opacity={0.5}>
              <line x1={px + 2} y1={py - 4} x2={px - 2} y2={py} stroke={c.color} strokeWidth={1} />
              <line x1={px + 2} y1={py + 4} x2={px - 2} y2={py} stroke={c.color} strokeWidth={1} />
            </g>
          )
        }
        return null
      })}

      {/* Energy particles flowing toward Ciel */}
      {[0, 0.5, 1.0].map((delay) => (
        <motion.circle
          key={`p-${delay}`}
          cx={from.x} cy={from.y}
          r={2}
          fill={c.color}
          animate={{ cx: [from.x, to.x], cy: [from.y, to.y] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'linear', delay }}
          style={{ filter: `drop-shadow(0 0 4px ${c.color})` }}
        />
      ))}

      {/* Trailing echo particles */}
      {[0.25, 0.75].map((delay) => (
        <motion.circle
          key={`pe-${delay}`}
          cx={from.x} cy={from.y}
          r={1.1}
          fill={c.color}
          opacity={0.45}
          animate={{ cx: [from.x, to.x], cy: [from.y, to.y] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'linear', delay }}
        />
      ))}

      {/* Doorway light glow at the agent side */}
      <radialGradient id={`door-glow-${c.fromAgent}`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={c.color} stopOpacity="0.6" />
        <stop offset="100%" stopColor={c.color} stopOpacity="0" />
      </radialGradient>
      <ellipse cx={from.x} cy={from.y}
        rx={c.axis === 'h' ? 14 : 22} ry={c.axis === 'h' ? 22 : 14}
        fill={`url(#door-glow-${c.fromAgent})`} opacity={0.55} />
    </g>
  )
}

// ─────────────────────────────────────────────────────────────
// Main BaseLayout
// ─────────────────────────────────────────────────────────────

function statusToRoomOpacity(status: AgentStatus): number {
  switch (status) {
    case 'sleeping': return 0.4
    case 'idle':     return 0.85
    case 'thinking': return 1
    case 'done':     return 0.95
  }
}

export function BaseLayout({ agentStatus }: BaseLayoutProps) {
  const roomEntries = Object.entries(ROOMS) as [AgentId, RoomDef_Any][]

  return (
    <svg
      width={CANVAS_W}
      height={CANVAS_H}
      viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 1 }}
    >
      <defs>
        {/* ── Pillar gradients for Ciel ── */}
        <linearGradient id="ciel-pillar-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="rgba(255,255,255,0)" />
          <stop offset="15%"  stopColor="rgba(135,206,235,0.65)" />
          <stop offset="50%"  stopColor="rgba(135,206,235,0.85)" />
          <stop offset="85%"  stopColor="rgba(135,206,235,0.65)" />
          <stop offset="100%" stopColor="rgba(135,206,235,0.0)" />
        </linearGradient>
        <linearGradient id="ciel-pillar-wide-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="rgba(135,206,235,0)" />
          <stop offset="50%"  stopColor="rgba(135,206,235,0.25)" />
          <stop offset="100%" stopColor="rgba(135,206,235,0)" />
        </linearGradient>

        {/* ── Floor patterns ── */}
        <pattern id="ciel-tiles" x={250} y={190} width={22} height={22} patternUnits="userSpaceOnUse">
          <rect width="22" height="22" fill="transparent" />
          <rect width="11" height="11" fill="rgba(135,206,235,0.07)" />
          <rect x="11" y="11" width="11" height="11" fill="rgba(135,206,235,0.07)" />
          <rect width="22" height="22" fill="none" stroke="rgba(135,206,235,0.22)" strokeWidth="0.45" />
        </pattern>

        <pattern id="navi-circuit" x={270} y={40} width={18} height={18} patternUnits="userSpaceOnUse">
          <rect width="18" height="18" fill="transparent" />
          <line x1="0" y1="9" x2="18" y2="9" stroke="rgba(167,139,250,0.24)" strokeWidth="0.45" />
          <line x1="9" y1="0" x2="9" y2="18" stroke="rgba(167,139,250,0.24)" strokeWidth="0.45" />
          <line x1="4" y1="4" x2="4" y2="9" stroke="rgba(167,139,250,0.15)" strokeWidth="0.3" />
          <line x1="14" y1="9" x2="14" y2="14" stroke="rgba(167,139,250,0.15)" strokeWidth="0.3" />
          <circle cx="9" cy="9" r="1" fill="rgba(167,139,250,0.55)" />
          <rect x="3.4" y="13" width="1.4" height="1.4" fill="rgba(167,139,250,0.45)" />
          <rect x="13" y="3.4" width="1.4" height="1.4" fill="rgba(167,139,250,0.45)" />
        </pattern>

        <pattern id="skye-wood" x={270} y={480} width={44} height={15} patternUnits="userSpaceOnUse">
          <rect width="44" height="15" fill="rgba(140,90,50,0.13)" />
          <line x1="0" y1="15" x2="44" y2="15" stroke="rgba(70,45,20,0.55)" strokeWidth="0.55" />
          <line x1="15" y1="0" x2="15" y2="15" stroke="rgba(70,45,20,0.45)" strokeWidth="0.4" />
          <line x1="30" y1="0" x2="30" y2="15" stroke="rgba(70,45,20,0.45)" strokeWidth="0.4" />
          <line x1="2" y1="4" x2="11" y2="4" stroke="rgba(70,45,20,0.28)" strokeWidth="0.25" />
          <line x1="3" y1="10" x2="13" y2="10" stroke="rgba(70,45,20,0.22)" strokeWidth="0.25" />
          <line x1="17" y1="3" x2="27" y2="3" stroke="rgba(70,45,20,0.28)" strokeWidth="0.25" />
          <line x1="18" y1="11" x2="28" y2="11" stroke="rgba(70,45,20,0.22)" strokeWidth="0.25" />
          <line x1="32" y1="5" x2="42" y2="5" stroke="rgba(70,45,20,0.28)" strokeWidth="0.25" />
          <line x1="33" y1="11" x2="42" y2="11" stroke="rgba(70,45,20,0.22)" strokeWidth="0.25" />
          <circle cx="6" cy="7" r="0.75" fill="rgba(50,30,15,0.45)" />
          <circle cx="23" cy="6" r="0.65" fill="rgba(50,30,15,0.45)" />
          <circle cx="37" cy="8" r="0.7" fill="rgba(50,30,15,0.45)" />
        </pattern>

        <pattern id="tempest-stones" x={575} y={230} width={15} height={15} patternUnits="userSpaceOnUse">
          <rect width="15" height="15" fill="rgba(229,231,235,0.03)" />
          <rect width="15" height="15" fill="none" stroke="rgba(229,231,235,0.20)" strokeWidth="0.45" />
          <line x1="3" y1="7" x2="6" y2="9" stroke="rgba(229,231,235,0.12)" strokeWidth="0.3" />
          <line x1="9" y1="3" x2="11" y2="5" stroke="rgba(229,231,235,0.12)" strokeWidth="0.3" />
          <line x1="2" y1="11" x2="4" y2="13" stroke="rgba(229,231,235,0.08)" strokeWidth="0.25" />
        </pattern>

        <pattern id="warning-stripes" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="4" height="8" fill="rgba(245,158,11,0.42)" />
          <rect x="4" width="4" height="8" fill="rgba(20,10,10,0.7)" />
        </pattern>

        {/* ── Room aura radial gradients ── */}
        <radialGradient id="aura-ciel" cx="50%" cy="50%" r="50%">
          <stop offset="55%" stopColor="rgba(135,206,235,0)" />
          <stop offset="80%" stopColor="rgba(135,206,235,0.20)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <radialGradient id="aura-navi" cx="50%" cy="50%" r="60%">
          <stop offset="45%" stopColor="rgba(167,139,250,0)" />
          <stop offset="80%" stopColor="rgba(167,139,250,0.22)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <radialGradient id="aura-skye" cx="50%" cy="50%" r="60%">
          <stop offset="45%" stopColor="rgba(245,158,11,0)" />
          <stop offset="80%" stopColor="rgba(245,158,11,0.22)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <radialGradient id="aura-red" cx="50%" cy="50%" r="60%">
          <stop offset="45%" stopColor="rgba(239,68,68,0)" />
          <stop offset="80%" stopColor="rgba(239,68,68,0.22)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <radialGradient id="aura-tempest" cx="50%" cy="50%" r="60%">
          <stop offset="45%" stopColor="rgba(229,231,235,0)" />
          <stop offset="80%" stopColor="rgba(229,231,235,0.15)" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>

        {/* ── Floor clip paths ── */}
        <clipPath id="ciel-circle-clip">
          <circle cx={380} cy={320} r={120} />
        </clipPath>
        <clipPath id="navi-floor-clip">
          <rect x={270} y={40} width={220} height={120} />
        </clipPath>
        <clipPath id="skye-floor-clip">
          <rect x={270} y={480} width={220} height={120} />
        </clipPath>
        <clipPath id="tempest-floor-clip">
          <rect x={575} y={230} width={150} height={180} />
        </clipPath>
      </defs>

      {/* ── Layer 1: Room aura glow (behind everything) ── */}
      {roomEntries.map(([id, r]) => {
        const status = agentStatus[id]
        const op = status === 'sleeping' ? 0.35 : status === 'thinking' ? 1 : 0.7
        if (r.shape === 'circle') {
          const margin = 60
          return (
            <motion.rect key={`aura-${id}`}
              x={r.cx - r.r - margin} y={r.cy - r.r - margin}
              width={(r.r + margin) * 2} height={(r.r + margin) * 2}
              fill={`url(#aura-${id})`}
              animate={{ opacity: op }}
              transition={{ duration: 0.7 }}
            />
          )
        } else {
          const m = 50
          return (
            <motion.rect key={`aura-${id}`}
              x={r.x - m} y={r.y - m}
              width={r.w + m * 2} height={r.h + m * 2}
              fill={`url(#aura-${id})`}
              animate={{ opacity: op }}
              transition={{ duration: 0.7 }}
            />
          )
        }
      })}

      {/* ── Layer 2: Room outer fills (dark wall material) ── */}
      {roomEntries.map(([id, r]) => {
        if (r.shape === 'circle') {
          return <circle key={`outer-${id}`} cx={r.cx} cy={r.cy} r={r.r} fill={r.wallFill} />
        }
        return <rect key={`outer-${id}`} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.wallFill} />
      })}

      {/* ── Layer 3: Room floor base color ── */}
      {roomEntries.map(([id, r]) => {
        const status = agentStatus[id]
        const op = statusToRoomOpacity(status)
        if (r.shape === 'circle') {
          return (
            <motion.circle key={`floor-${id}`}
              cx={r.cx} cy={r.cy} r={r.r - 10}
              fill={r.floorFill}
              animate={{ opacity: op }}
              transition={{ duration: 0.6 }}
            />
          )
        }
        return (
          <motion.rect key={`floor-${id}`}
            x={r.x + 10} y={r.y + 10}
            width={r.w - 20} height={r.h - 20}
            fill={r.floorFill}
            animate={{ opacity: op }}
            transition={{ duration: 0.6 }}
          />
        )
      })}

      {/* ── Layer 4: Room walls — outer thick stroke ── */}
      {roomEntries.map(([id, r]) => {
        const status = agentStatus[id]
        const op = status === 'sleeping' ? 0.35 : status === 'thinking' ? 1 : 0.75
        if (r.shape === 'circle') {
          return (
            <motion.circle key={`wall-${id}`}
              cx={r.cx} cy={r.cy} r={r.r}
              fill="none" stroke={r.wallColor} strokeWidth={WALL_SW}
              animate={{ strokeOpacity: op }}
              transition={{ duration: 0.6 }}
            />
          )
        }
        return (
          <motion.rect key={`wall-${id}`}
            x={r.x} y={r.y} width={r.w} height={r.h}
            fill="none" stroke={r.wallColor} strokeWidth={WALL_SW}
            animate={{ strokeOpacity: op }}
            transition={{ duration: 0.6 }}
          />
        )
      })}

      {/* ── Layer 5: Wall depth — inner highlight stroke ── */}
      {roomEntries.map(([id, r]) => {
        const status = agentStatus[id]
        const op = status === 'sleeping' ? 0.25 : 0.55
        if (r.shape === 'circle') {
          return (
            <motion.circle key={`hl-${id}`}
              cx={r.cx} cy={r.cy} r={r.r - 5}
              fill="none" stroke={r.wallHighlight} strokeWidth={1.5}
              animate={{ strokeOpacity: op }}
              transition={{ duration: 0.6 }}
            />
          )
        }
        return (
          <motion.rect key={`hl-${id}`}
            x={r.x + 5} y={r.y + 5}
            width={r.w - 10} height={r.h - 10}
            fill="none" stroke={r.wallHighlight} strokeWidth={1.5}
            animate={{ strokeOpacity: op }}
            transition={{ duration: 0.6 }}
          />
        )
      })}

      {/* ── Layer 6: Corridor floors (overdraw walls at doorways) ── */}
      {CORRIDORS.map((c, i) => (
        <rect key={`corr-${i}`}
          x={c.x} y={c.y} width={c.w} height={c.h} fill={CORRIDOR_FLOOR} />
      ))}

      {/* ── Layer 7: Corridor edge walls + tile grid ── */}
      {CORRIDORS.map((c, i) => {
        if (c.axis === 'v') {
          const eY1 = c.y + 8
          const eY2 = c.y + c.h - 8
          return (
            <g key={`ce-${i}`}>
              <line x1={c.x} y1={eY1} x2={c.x} y2={eY2} stroke={CORRIDOR_EDGE} strokeWidth={1.4} />
              <line x1={c.x + c.w} y1={eY1} x2={c.x + c.w} y2={eY2} stroke={CORRIDOR_EDGE} strokeWidth={1.4} />
              {[0.25, 0.5, 0.75].map((t, j) => {
                const y = eY1 + (eY2 - eY1) * t
                return <line key={j} x1={c.x + 4} y1={y} x2={c.x + c.w - 4} y2={y}
                  stroke="rgba(160,170,200,0.10)" strokeWidth={0.6} />
              })}
            </g>
          )
        }
        const eX1 = c.x + 8
        const eX2 = c.x + c.w - 8
        return (
          <g key={`ce-${i}`}>
            <line x1={eX1} y1={c.y} x2={eX2} y2={c.y} stroke={CORRIDOR_EDGE} strokeWidth={1.4} />
            <line x1={eX1} y1={c.y + c.h} x2={eX2} y2={c.y + c.h} stroke={CORRIDOR_EDGE} strokeWidth={1.4} />
            {[0.25, 0.5, 0.75].map((t, j) => {
              const x = eX1 + (eX2 - eX1) * t
              return <line key={j} x1={x} y1={c.y + 4} x2={x} y2={c.y + c.h - 4}
                stroke="rgba(160,170,200,0.10)" strokeWidth={0.6} />
            })}
          </g>
        )
      })}

      {/* ── Layer 8: Corridor energy flow ── */}
      {CORRIDORS.map((c, i) => <CorridorEnergy key={`ce-${i}`} c={c} />)}

      {/* ── Layer 9: Furniture per room (fade when sleeping) ── */}
      <motion.g animate={{ opacity: agentStatus.ciel === 'sleeping' ? 0.3 : 1 }} transition={{ duration: 0.6 }}>
        <CielFurniture />
      </motion.g>
      <motion.g animate={{ opacity: agentStatus.navi === 'sleeping' ? 0.3 : 1 }} transition={{ duration: 0.6 }}>
        <NaviFurniture />
      </motion.g>
      <motion.g animate={{ opacity: agentStatus.skye === 'sleeping' ? 0.3 : 1 }} transition={{ duration: 0.6 }}>
        <SkyeFurniture />
      </motion.g>
      <motion.g animate={{ opacity: agentStatus.red === 'sleeping' ? 0.3 : 1 }} transition={{ duration: 0.6 }}>
        <RedFurniture />
      </motion.g>
      <motion.g animate={{ opacity: agentStatus.tempest === 'sleeping' ? 0.3 : 1 }} transition={{ duration: 0.6 }}>
        <TempestFurniture />
      </motion.g>

      {/* ── Layer 10: Room labels ── */}
      {roomEntries.map(([id, r]) => {
        const lab = LABEL_POS[id]
        const status = agentStatus[id]
        const op = status === 'sleeping' ? 0.35 : 0.9
        return (
          <motion.text key={`lab-${id}`}
            x={lab.x} y={lab.y} textAnchor={lab.anchor}
            fill={r.wallColor}
            style={{
              fontSize: '10px',
              fontWeight: 600,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
            }}
            animate={{ opacity: op }}
            transition={{ duration: 0.6 }}
          >
            {r.label}
          </motion.text>
        )
      })}
    </svg>
  )
}

// Type alias for use with roomEntries (TS can't infer Object.entries on Record + discriminated union)
type RoomDef_Any = typeof ROOMS[AgentId]
