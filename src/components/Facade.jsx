import { PRESETS, DEFAULT_PRESET, inkOn } from '../lib'

const COLUMN_X = [200, 350, 500, 650, 800, 950]

/**
 * The museum building, flat vector style. Every part takes its color from `colors`.
 * `highlight` fades every part except that one (used by the color editor).
 * `door={false}` leaves an empty doorway so the entrance can animate real doors over it.
 */
export default function Facade({ name = '', colors, door = true, highlight = null }) {
  const c = colors || PRESETS[DEFAULT_PRESET].colors
  const part = (key) => ({
    'data-part': key,
    opacity: highlight && highlight !== key ? 0.22 : 1,
    style: { transition: 'opacity .2s' },
  })
  const fs = Math.min(52, 1350 / Math.max(name.length, 6))

  return (
    <svg viewBox="60 150 1080 890" role="img" aria-label={name ? `${name} building` : 'Museum building'}>
      <g {...part('sky')}><rect x="60" y="150" width="1080" height="890" fill={c.sky} /></g>

      <g {...part('interior')}><rect x="250" y="550" width="700" height="325" fill={c.interior} /></g>

      <g {...part('door')}>
        {door ? (
          <>
            <rect x="560" y="720" width="80" height="155" fill={c.door} />
            <rect x="598" y="720" width="4" height="155" fill="#000" opacity=".18" />
            <rect x="585" y="795" width="8" height="8" fill="#000" opacity=".25" />
            <rect x="607" y="795" width="8" height="8" fill="#000" opacity=".25" />
          </>
        ) : (
          <rect x="560" y="720" width="80" height="155" fill="#000" opacity=".3" />
        )}
      </g>

      <g {...part('columns')}>
        {COLUMN_X.map((x) => (
          <g key={x}>
            <rect x={x} y="575" width="50" height="300" fill={c.columns} />
            <rect x={x - 25} y="550" width="100" height="50" rx="25" fill={c.columns} />
          </g>
        ))}
      </g>

      <g {...part('frieze')}>
        <rect x="200" y="475" width="800" height="75" fill={c.frieze} />
        {name && (
          <text
            x="600" y={512 + fs * 0.36} textAnchor="middle"
            fontFamily="Nunito, system-ui, sans-serif" fontWeight="800" fontSize={fs} fill={inkOn(c.frieze)}
          >
            {name}
          </text>
        )}
      </g>

      <g {...part('roof')}>
        <polygon points="150,425 600,225 1050,425" fill={c.roof} />
        <rect x="150" y="425" width="900" height="50" fill={c.roof} />
      </g>
      <g {...part('pediment')}><polygon points="250,425 600,280 950,425" fill={c.pediment} /></g>
      <g {...part('ornament')}><circle cx="600" cy="200" r="25" fill={c.ornament} /></g>

      <g {...part('steps')}>
        <rect x="275" y="875" width="650" height="50" fill={c.steps} />
        <rect x="250" y="925" width="700" height="50" fill={c.steps} />
        <rect x="250" y="925" width="700" height="50" fill="#fff" opacity=".22" />
        <rect x="225" y="975" width="750" height="50" fill={c.steps} />
      </g>
      <g {...part('stepsShade')}>
        <rect x="175" y="875" width="100" height="50" fill={c.stepsShade} />
        <rect x="125" y="925" width="125" height="50" fill={c.stepsShade} />
        <rect x="75" y="975" width="150" height="50" fill={c.stepsShade} />
        <rect x="925" y="875" width="100" height="50" fill={c.stepsShade} />
        <rect x="950" y="925" width="125" height="50" fill={c.stepsShade} />
        <rect x="975" y="975" width="150" height="50" fill={c.stepsShade} />
      </g>
    </svg>
  )
}

export function Logo({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="4.5" r="2" fill="#2f5d3a" />
      <path d="M16 6.5 3 12.5h26z" fill="#7a4a2a" />
      <rect x="3" y="12.5" width="26" height="2.5" fill="#7a4a2a" />
      <rect x="6" y="16" width="3.5" height="9" fill="#2f5d3a" />
      <rect x="14.25" y="16" width="3.5" height="9" fill="#2f5d3a" />
      <rect x="22.5" y="16" width="3.5" height="9" fill="#2f5d3a" />
      <rect x="3" y="26" width="26" height="3" fill="#7a4a2a" />
    </svg>
  )
}
