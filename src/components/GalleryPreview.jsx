import { inkOn } from '../lib'

/* How thick each frame style is in the small drawing, and its corner rounding. */
const FRAME_SHAPE = {
  classic: { b: 10, r: 0 },
  thin: { b: 4, r: 0 },
  thick: { b: 17, r: 0 },
  double: { b: 12, r: 0 },
  bamboo: { b: 10, r: 4 },
  round: { b: 10, r: 12 },
  none: { b: 0, r: 0 },
}

/** Wall pattern, drawn over the wall color. Same looks as the .wall-* styles in styles.css. */
function WallPattern({ style }) {
  if (style === 'panels') {
    return Array.from({ length: 6 }, (_, i) => <rect key={i} x={i * 72 + 34} y="0" width="3" height="230" fill="#000" opacity=".09" />)
  }
  if (style === 'stripes') {
    return Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 44} y="0" width="22" height="230" fill="#000" opacity=".05" />)
  }
  if (style === 'kapis') {
    return (
      <>
        {Array.from({ length: 10 }, (_, i) => <rect key={`v${i}`} x={i * 28 + 26} y="0" width="2" height="230" fill="#fff" opacity=".35" />)}
        {Array.from({ length: 9 }, (_, i) => <rect key={`h${i}`} x="0" y={i * 28 + 26} width="400" height="2" fill="#fff" opacity=".35" />)}
      </>
    )
  }
  if (style === 'sawali') {
    return (
      <>
        <defs>
          <pattern id="sawali" width="16" height="16" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#000" opacity=".07" />
            <rect x="8" y="8" width="8" height="8" fill="#000" opacity=".07" />
            <rect x="8" width="8" height="8" fill="#fff" opacity=".08" />
            <rect y="8" width="8" height="8" fill="#fff" opacity=".08" />
          </pattern>
        </defs>
        <rect width="400" height="230" fill="url(#sawali)" />
      </>
    )
  }
  if (style === 'halfwall') {
    return (
      <>
        <rect x="0" y="178" width="400" height="52" fill="#000" opacity=".11" />
        <rect x="0" y="174" width="400" height="5" fill="#000" opacity=".2" />
      </>
    )
  }
  return null
}

/** A small flat drawing of the hall, used in the color editor. */
export default function GalleryPreview({ colors: c, highlight = null }) {
  const part = (key) => ({ 'data-part': key, className: highlight === key ? 'hl' : undefined })
  const ink = inkOn(c.plaque)
  const shape = FRAME_SHAPE[c.frameStyle] || FRAME_SHAPE.classic

  const Frame = ({ x, w, h, y }) => {
    const { b, r } = shape
    const m = 9 // mat width
    return (
      <>
        <g {...part('frame')}>
          {b > 0 ? (
            <rect x={x} y={y} width={w} height={h} rx={r} fill={c.frame} />
          ) : (
            <rect x={x + 2} y={y + 5} width={w} height={h} fill="#000" opacity=".15" />
          )}
          {c.frameStyle === 'double' && (
            <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="2" />
          )}
          {c.frameStyle === 'bamboo' && [0.25, 0.5, 0.75].map((t) => (
            <g key={t} fill="#000" opacity=".25">
              <rect x={x + w * t} y={y} width="3" height={b} />
              <rect x={x + w * t} y={y + h - b} width="3" height={b} />
              <rect x={x} y={y + h * t} width={b} height="3" />
              <rect x={x + w - b} y={y + h * t} width={b} height="3" />
            </g>
          ))}
        </g>
        <g {...part('mat')}><rect x={x + b} y={y + b} width={w - 2 * b} height={h - 2 * b} rx={r ? r / 2 : 0} fill={c.mat} /></g>
        <rect x={x + b + m} y={y + b + m} width={w - 2 * (b + m)} height={h - 2 * (b + m)} fill="#cfdcc0" />
        <circle cx={x + w - b - m - 14} cy={y + b + m + 14} r="8" fill="#e0a93b" />
        <polygon points={`${x + b + m},${y + h - b - m} ${x + w * 0.45},${y + h * 0.52} ${x + w - b - m},${y + h - b - m}`} fill="#4f7a3a" />
      </>
    )
  }

  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Gallery preview">
      <g {...part('wall')}>
        <rect x="0" y="0" width="400" height="230" fill={c.wall} />
        <WallPattern style={c.wallStyle} />
      </g>
      <g {...part('floor')}>
        <rect x="0" y="230" width="400" height="70" fill={c.floor} />
        <rect x="0" y="230" width="400" height="6" fill="#000" opacity=".18" />
      </g>
      <Frame x={-70} y={60} w={110} h={90} />
      <Frame x={130} y={34} w={140} h={120} />
      <Frame x={360} y={55} w={100} h={120} />
      <g {...part('plaque')}>
        <rect x="160" y="168" width="80" height="28" rx="4" fill={c.plaque} />
        <rect x="172" y="176" width="56" height="5" rx="2" fill={ink} />
        <rect x="183" y="186" width="34" height="4" rx="2" fill={ink} opacity=".7" />
      </g>
    </svg>
  )
}
