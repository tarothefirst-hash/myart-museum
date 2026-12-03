import { inkOn } from '../lib'

/** A small flat drawing of the hall, used in the color editor. */
export default function GalleryPreview({ colors: c, highlight = null }) {
  const part = (key) => ({
    'data-part': key,
    opacity: highlight && highlight !== key ? 0.22 : 1,
    style: { transition: 'opacity .2s' },
  })
  const dimArt = highlight && highlight !== 'mat' && highlight !== 'frame' ? 0.22 : 1
  const ink = inkOn(c.plaque)

  const Frame = ({ x, w, h, y }) => (
    <>
      <g {...part('frame')}><rect x={x} y={y} width={w} height={h} fill={c.frame} /></g>
      <g {...part('mat')}><rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} fill={c.mat} /></g>
      <g opacity={dimArt} style={{ transition: 'opacity .2s' }}>
        <rect x={x + 20} y={y + 20} width={w - 40} height={h - 40} fill="#cfdcc0" />
        <circle cx={x + w - 38} cy={y + 40} r="9" fill="#e0a93b" />
        <polygon points={`${x + 20},${y + h - 20} ${x + w * 0.45},${y + h * 0.5} ${x + w - 20},${y + h - 20}`} fill="#4f7a3a" />
      </g>
    </>
  )

  return (
    <svg viewBox="0 0 400 300" role="img" aria-label="Gallery preview">
      <g {...part('wall')}><rect x="0" y="0" width="400" height="230" fill={c.wall} /></g>
      <g {...part('floor')}>
        <rect x="0" y="230" width="400" height="70" fill={c.floor} />
        <rect x="0" y="230" width="400" height="6" fill="#000" opacity=".18" />
      </g>
      <Frame x={-70} y={60} w={110} h={90} />
      <Frame x={135} y={40} w={130} h={110} />
      <Frame x={360} y={55} w={100} h={120} />
      <g {...part('plaque')}>
        <rect x="160" y="168" width="80" height="28" rx="4" fill={c.plaque} />
        <rect x="172" y="176" width="56" height="5" rx="2" fill={ink} />
        <rect x="183" y="186" width="34" height="4" rx="2" fill={ink} opacity=".7" />
      </g>
    </svg>
  )
}
