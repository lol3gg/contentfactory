import type { AgentId, AgentRuntimeStatus } from '../../types'

interface Props {
  agentId: AgentId
  accent: string
  status: AgentRuntimeStatus
}

export function AgentAvatar({ agentId, accent, status }: Props) {
  if (agentId === 'grok-master') {
    return (
      <svg className="avatar-svg" viewBox="0 0 120 120" aria-hidden>
        <defs>
          <linearGradient id="gm-body" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2b6fff" />
            <stop offset="100%" stopColor="#1749b8" />
          </linearGradient>
          <linearGradient id="gm-shine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="108" rx="28" ry="6" fill="rgb(18 20 26 / 0.18)" />
        <rect x="28" y="42" width="64" height="52" rx="18" fill="url(#gm-body)" />
        <rect x="28" y="42" width="64" height="52" rx="18" fill="url(#gm-shine)" />
        <circle cx="60" cy="36" r="24" fill="#1a2540" />
        <circle cx="60" cy="36" r="20" fill="#243356" />
        <rect x="42" y="30" width="36" height="14" rx="7" fill="#0d1528" />
        <circle cx="50" cy="37" r="3.2" fill={status === 'idle' ? '#7dd3a7' : accent}>
          {status !== 'idle' && (
            <animate attributeName="opacity" values="1;0.35;1" dur="1s" repeatCount="indefinite" />
          )}
        </circle>
        <circle cx="70" cy="37" r="3.2" fill={status === 'idle' ? '#7dd3a7' : accent}>
          {status !== 'idle' && (
            <animate attributeName="opacity" values="1;0.35;1" dur="1s" begin="0.2s" repeatCount="indefinite" />
          )}
        </circle>
        <path d="M46 72h28" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
        <rect x="48" y="82" width="24" height="6" rx="3" fill="#0d1528" opacity="0.35" />
        <circle cx="60" cy="18" r="4" fill="#8ec5ff">
          {status === 'thinking' && (
            <animate attributeName="cy" values="18;12;18" dur="1.2s" repeatCount="indefinite" />
          )}
        </circle>
      </svg>
    )
  }

  if (agentId === 'beauty-agent') {
    return (
      <svg className="avatar-svg" viewBox="0 0 120 120" aria-hidden>
        <defs>
          <linearGradient id="bs-body" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff4f9a" />
            <stop offset="100%" stopColor="#c41864" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="108" rx="28" ry="6" fill="rgb(18 20 26 / 0.18)" />
        <path
          d="M34 54c0-16 12-28 26-28s26 12 26 28v28c0 10-8 18-18 18H52c-10 0-18-8-18-18V54z"
          fill="url(#bs-body)"
        />
        <circle cx="60" cy="38" r="22" fill="#ffe4f0" />
        <path d="M40 34c4-14 36-14 40 0" fill="#2a1220" />
        <circle cx="52" cy="40" r="3" fill="#1a0b12" />
        <circle cx="68" cy="40" r="3" fill="#1a0b12" />
        <path d="M54 48c3 3 9 3 12 0" stroke="#c41864" strokeWidth="2" fill="none" strokeLinecap="round" />
        <rect x="46" y="70" width="28" height="10" rx="5" fill="#fff" opacity="0.9" />
        <text x="60" y="78" textAnchor="middle" fontSize="7" fontWeight="700" fill="#c41864">
          BS
        </text>
        {status !== 'idle' && (
          <g>
            <circle cx="88" cy="28" r="4" fill="#fff" opacity="0.9">
              <animate attributeName="cy" values="28;18;28" dur="1.4s" repeatCount="indefinite" />
            </circle>
            <circle cx="96" cy="36" r="3" fill="#ffd0e6">
              <animate attributeName="cy" values="36;24;36" dur="1.1s" repeatCount="indefinite" />
            </circle>
          </g>
        )}
      </svg>
    )
  }

  if (agentId === 'devology-agent') {
    return (
      <svg className="avatar-svg" viewBox="0 0 120 120" aria-hidden>
        <defs>
          <linearGradient id="dv-body" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e3342a" />
            <stop offset="100%" stopColor="#050505" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="108" rx="28" ry="6" fill="rgb(5 5 5 / 0.22)" />
        <rect x="30" y="50" width="60" height="44" rx="16" fill="url(#dv-body)" />
        <rect x="30" y="50" width="60" height="18" rx="16" fill="#121212" opacity="0.45" />
        <circle cx="60" cy="38" r="23" fill="#050505" />
        <circle cx="60" cy="38" r="19" fill="#f2f0ed" />
        <rect x="44" y="30" width="32" height="10" rx="3" fill="#050505" />
        <circle cx="52" cy="40" r="2.8" fill="#050505" />
        <circle cx="68" cy="40" r="2.8" fill="#050505" />
        <path d="M54 48c2.5 2.4 9 2.4 12 0" stroke="#e3342a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <rect x="44" y="68" width="32" height="10" rx="3" fill="#f2f0ed" />
        <text x="60" y="75.5" textAnchor="middle" fontSize="6.2" fontWeight="700" fill="#e3342a">
          DEV
        </text>
        <circle cx="88" cy="24" r="5" fill="#ff5a4e">
          {status !== 'idle' && (
            <animate attributeName="r" values="4;6;4" dur="1.2s" repeatCount="indefinite" />
          )}
        </circle>
      </svg>
    )
  }

  return (
    <svg className="avatar-svg" viewBox="0 0 120 120" aria-hidden>
      <defs>
        <linearGradient id="mf-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff8a3d" />
          <stop offset="100%" stopColor="#d85d12" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="108" rx="28" ry="6" fill="rgb(18 20 26 / 0.18)" />
      <rect x="32" y="52" width="56" height="42" rx="14" fill="url(#mf-body)" />
      <circle cx="60" cy="40" r="22" fill="#ffd7b8" />
      <path d="M42 34h36v8c0 4-4 8-10 8H52c-6 0-10-4-10-8v-8z" fill="#1a1f22" />
      <rect x="44" y="30" width="32" height="8" rx="2" fill="#2c3438" />
      <circle cx="52" cy="42" r="2.8" fill="#1a1f22" />
      <circle cx="68" cy="42" r="2.8" fill="#1a1f22" />
      <path d="M54 50c2.5 2.5 9 2.5 12 0" stroke="#d85d12" strokeWidth="2" fill="none" strokeLinecap="round" />
      <rect x="48" y="68" width="24" height="8" rx="2" fill="#1a1f22" opacity="0.85" />
      <text x="60" y="74.5" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#fff">
        MF
      </text>
      {status !== 'idle' && (
        <g stroke="#fff" strokeWidth="2" opacity="0.85">
          <path d="M86 24l6 6-6 6">
            <animate attributeName="opacity" values="0.3;1;0.3" dur="1s" repeatCount="indefinite" />
          </path>
          <path d="M96 24l6 6-6 6">
            <animate attributeName="opacity" values="0.3;1;0.3" dur="1s" begin="0.25s" repeatCount="indefinite" />
          </path>
        </g>
      )}
    </svg>
  )
}
