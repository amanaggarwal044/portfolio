// The circuit board drawing: each chip is one stop in the career, joined by copper traces.

const GOLD = '#f2c14e'
const SHADOW = '#5e0a14'

const range = (count: number) => Array.from({ length: count }, (_, i) => i)

interface ChipProps {
  x: number
  y: number
  width: number
  height: number
  legsAllRound?: boolean
}

function Chip({ x, y, width, height, legsAllRound }: ChipProps) {
  const sideLegs = Math.floor((height - 12) / 15)
  const topLegs = legsAllRound ? Math.floor((width - 16) / 15) : 0
  return (
    <g>
      <rect x={x + 9} y={y + 12} width={width} height={height} rx={5} fill={SHADOW} />
      {/* One long gold bar per pair of legs; the chip body covers its middle. */}
      {range(sideLegs).map((i) => (
        <rect key={`side-${i}`} x={x - 11} y={y + 10 + i * 15} width={width + 22} height={7} rx={1} fill={GOLD} />
      ))}
      {range(topLegs).map((i) => (
        <rect key={`top-${i}`} x={x + 12 + i * 15} y={y - 11} width={7} height={height + 22} rx={1} fill={GOLD} />
      ))}
      <rect x={x} y={y} width={width} height={height} rx={5} fill="url(#chip)" />
      <rect x={x + 3} y={y + 3} width={width - 6} height={2} fill="#77696d" />
      <circle cx={x + 15} cy={y + 17} r={5} fill="#120c0e" />
    </g>
  )
}

function Label({ x, y, name, detail }: { x: number; y: number; name: string; detail: string }) {
  return (
    <text x={x} y={y} fill="#fff" fontSize={24} fontWeight={600}>
      {name}
      <tspan x={x} dy={27} fontWeight={400}>{detail}</tspan>
    </text>
  )
}

function Hole({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={15} fill={GOLD} />
      <circle cx={x} cy={y} r={9} fill="var(--bg)" />
    </g>
  )
}

function Capacitor({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x + 3} y={y + 4} width={40} height={18} rx={2} fill={SHADOW} />
      <rect x={x} y={y} width={40} height={18} rx={2} fill="#e9dfd8" />
      <rect x={x + 9} y={y} width={22} height={18} fill="#b98a5c" />
    </g>
  )
}

function Traces() {
  return (
    <g fill="none" stroke="#f08a78" strokeWidth={3.5} strokeLinejoin="round">
      {range(3).map((i) => (
        <g key={i}>
          <path d={`M190 ${78 + i * 9}H380`} />
          <path d={`M380 ${107 + i * 8}H326L206 ${227 + i * 8}H170`} />
          <path
            d={`M490 ${244 - i * 8}H${524 + i * 4}L${542 + i * 8} ${262 - i * 4}V${426 + i * 4}L${524 + i * 4} ${444 + i * 8}H410`}
          />
        </g>
      ))}
      <path d="M170 260H380M170 268H380" />
      {range(8).map((i) => (
        <path key={i} d={`M${232 + i * 19.5} 550V640`} />
      ))}
      <path d="M190 420H96L70 446V520M190 440H110L96 454V490" />
    </g>
  )
}

export function CareerBoard() {
  return (
    <svg
      viewBox="0 0 600 670"
      role="img"
      aria-label="A circuit board tracing my career: NCCE BTech 2012 to 2016, Innovar Digital 2016 to 2017, OKAYA INFOCOM 2018, C-DAC ACTS 2020 to 2021, and Cybage Software since July 2021."
    >
      <defs>
        <linearGradient id="board" x2="1" y2="1">
          <stop stopColor="#cf2a38" />
          <stop offset="1" stopColor="#9a1524" />
        </linearGradient>
        <linearGradient id="chip" x2="1" y2="1">
          <stop stopColor="#463b3e" />
          <stop offset="1" stopColor="#231b1d" />
        </linearGradient>
      </defs>
      <rect x={12} y={16} width={582} height={636} rx={18} fill={SHADOW} />
      <rect x={6} y={6} width={582} height={636} rx={18} fill="url(#board)" />
      <Traces />
      {[[70, 520], [96, 490]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={7} fill={GOLD} />
          <circle cx={x} cy={y} r={3} fill="#4a0810" />
        </g>
      ))}

      {/* Degree: a pin header, where the signal enters the board */}
      <rect x={49} y={72} width={150} height={56} rx={4} fill={SHADOW} />
      <rect x={40} y={60} width={150} height={56} rx={4} fill="#231b1d" />
      {range(12).map((i) => (
        <rect key={i} x={50 + (i % 6) * 23} y={i < 6 ? 68 : 94} width={14} height={14} rx={2} fill={GOLD} />
      ))}
      <Label x={40} y={148} name="NCCE, BTech" detail="2012 to 2016" />

      <Chip x={380} y={60} width={110} height={70} />
      <Label x={372} y={166} name="Innovar Digital" detail="2016 to 2017" />
      <Chip x={60} y={214} width={110} height={70} />
      <Label x={50} y={318} name="OKAYA INFOCOM" detail="2018" />
      <Chip x={380} y={214} width={110} height={70} />
      <Label x={372} y={318} name="C-DAC ACTS" detail="2020 to 2021" />

      <Chip x={190} y={382} width={220} height={168} legsAllRound />
      <g fill="#fff" textAnchor="middle">
        <text x={300} y={458} fontSize={23} fontWeight={700}>Cybage Software</text>
        <text x={300} y={488} fontSize={21}>Since July 2021</text>
      </g>

      <Capacitor x={50} y={560} />
      <Capacitor x={110} y={560} />
      <Capacitor x={462} y={486} />

      {/* Edge connector */}
      <rect x={214} y={604} width={172} height={38} fill="#7d101c" />
      {range(8).map((i) => (
        <rect key={i} x={225 + i * 19.5} y={608} width={14} height={34} rx={1} fill={GOLD} />
      ))}

      <Hole x={34} y={34} />
      <Hole x={560} y={34} />
      <Hole x={34} y={614} />
    </svg>
  )
}
