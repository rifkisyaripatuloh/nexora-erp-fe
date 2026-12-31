import { cn } from '@/lib/utils';

// Unique stylized editorial SVG portraits with emotion-driven expressions and animated talking mouths.
export function CharacterPortrait({
  characterId = 'budi',
  emotion = 'confident',
  speaking = false,
  active = false,
  className,
}) {
  const palettes = {
    budi: { bg: '#13203A', ring: '#3B82F6', jacket: '#1D4ED8', accent: '#93C5FD', skin: '#F2C6A0', hair: '#1E2430' },
    rina: { bg: '#0E2433', ring: '#0EA5E9', jacket: '#0284C7', accent: '#7DD3FC', skin: '#F5CCA8', hair: '#2B1F2E' },
    siti: { bg: '#0D2922', ring: '#10B981', jacket: '#059669', accent: '#6EE7B7', skin: '#EFC097', hair: '#1B191E' },
    dimas: { bg: '#2A1E0E', ring: '#F59E0B', jacket: '#1F2937', accent: '#FBBF24', skin: '#E8B890', hair: '#181A20' },
  };
  const p = palettes[characterId] || palettes.budi;

  // Eyebrow tilt per emotion
  const renderBrows = () => {
    if (emotion === 'urgent') {
      return (
        <g stroke={p.hair} strokeWidth="1.9" strokeLinecap="round">
          <line x1="21" y1="24" x2="27" y2="26.2" />
          <line x1="43" y1="24" x2="37" y2="26.2" />
        </g>
      );
    }
    if (emotion === 'excited' || emotion === 'proud') {
      return (
        <g stroke={p.hair} strokeWidth="1.8" strokeLinecap="round">
          <path d="M21 24.5 Q24 22.2 27.5 24" fill="none" />
          <path d="M36.5 24 Q40 22.2 43 24.5" fill="none" />
        </g>
      );
    }
    if (emotion === 'clever') {
      return (
        <g stroke={p.hair} strokeWidth="1.8" strokeLinecap="round">
          <line x1="21" y1="25.2" x2="27.5" y2="24.5" />
          <path d="M36.5 24.2 Q40 21.8 43 24" fill="none" />
        </g>
      );
    }
    return (
      <g stroke={p.hair} strokeWidth="1.8" strokeLinecap="round">
        <line x1="21.5" y1="25" x2="27.5" y2="25" />
        <line x1="36.5" y1="25" x2="42.5" y2="25" />
      </g>
    );
  };

  // Mouth per emotion + speaking animation
  const renderMouth = () => {
    if (speaking) {
      if (emotion === 'urgent') {
        return (
          <ellipse
            cx="32"
            cy="39.5"
            rx="4.2"
            ry="3.2"
            fill="#4C1D24"
            className="animate-mouth-talk"
          />
        );
      }
      return (
        <path
          d="M27.5 38.2 Q32 43.2 36.5 38.2 Z"
          fill="#5B232B"
          stroke="#5B232B"
          strokeWidth="0.8"
          strokeLinejoin="round"
          className="animate-mouth-talk"
        />
      );
    }
    if (emotion === 'urgent') {
      return <path d="M28 40.5 Q32 37.8 36 40.5" fill="none" stroke="#6B342E" strokeWidth="1.8" strokeLinecap="round" />;
    }
    if (emotion === 'clever') {
      return <path d="M28 39 Q33 41 37 37.8" fill="none" stroke="#6B342E" strokeWidth="1.8" strokeLinecap="round" />;
    }
    if (emotion === 'excited' || emotion === 'proud') {
      return <path d="M27 38 Q32 43.5 37 38" fill="#FFFFFF" stroke="#6B342E" strokeWidth="1.6" strokeLinecap="round" />;
    }
    return <path d="M27.5 38.5 Q32 42 36.5 38.5" fill="none" stroke="#6B342E" strokeWidth="1.8" strokeLinecap="round" />;
  };

  return (
    <div
      className={cn(
        'relative rounded-xl overflow-hidden border transition-all duration-300 shrink-0',
        active ? 'shadow-lg' : 'opacity-65 saturate-50',
        className
      )}
      style={{
        backgroundColor: p.bg,
        borderColor: active ? p.ring : 'rgba(255,255,255,0.12)',
        boxShadow: active ? `0 0 0 2px ${p.ring}33, 0 8px 20px rgba(0,0,0,0.28)` : 'none',
      }}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full block" aria-hidden="true">
        {/* Subtle radial highlight */}
        <circle cx="32" cy="24" r="24" fill={p.ring} fillOpacity="0.14" />

        {/* Back hair for female characters */}
        {characterId === 'rina' && (
          <path d="M16 28 Q16 14 32 13 Q48 14 48 28 L49 44 Q32 47 15 44 Z" fill={p.hair} />
        )}
        {characterId === 'siti' && (
          <circle cx="32" cy="11" r="7.5" fill={p.hair} />
        )}

        {/* Shoulders / outfit */}
        <path
          d="M10 64 C11 50, 21 47, 32 47 C43 47, 53 50, 54 64 Z"
          fill={p.jacket}
        />
        {/* Inner shirt / collar detail */}
        {characterId === 'budi' && (
          <path d="M26 47 L32 58 L38 47 Z" fill="#E2E8F0" />
        )}
        {characterId === 'rina' && (
          <g>
            <path d="M27 47 L32 56 L37 47 Z" fill="#F8FAFC" />
            <rect x="38" y="53" width="8" height="4" rx="1" fill={p.accent} fillOpacity="0.85" />
          </g>
        )}
        {characterId === 'siti' && (
          <path d="M24 47 Q32 55 40 47" fill="none" stroke="#F8FAFC" strokeWidth="3" />
        )}
        {characterId === 'dimas' && (
          <g>
            <path d="M26 47 L32 60 L38 47 Z" fill="#FFFFFF" />
            <path d="M30.5 48 L32 60 L33.5 48 Z" fill={p.accent} />
            <rect x="41" y="54" width="6" height="3" rx="0.6" fill={p.accent} />
          </g>
        )}

        {/* Neck */}
        <rect x="27.5" y="42" width="9" height="8" rx="3" fill={p.skin} />
        <path d="M27.5 44 Q32 47 36.5 44" fill="#000" fillOpacity="0.1" />

        {/* Ears */}
        <circle cx="17.5" cy="31" r="3" fill={p.skin} />
        <circle cx="46.5" cy="31" r="3" fill={p.skin} />

        {/* Head */}
        <rect x="18" y="16" width="28" height="29" rx="13" fill={p.skin} />

        {/* Subtle cheek blush */}
        <ellipse cx="22.5" cy="35" rx="2.6" ry="1.4" fill="#E17055" fillOpacity="0.22" />
        <ellipse cx="41.5" cy="35" rx="2.6" ry="1.4" fill="#E17055" fillOpacity="0.22" />

        {/* Front Hair / Signature Headgear */}
        {characterId === 'budi' && (
          <path
            d="M17.5 25 C17 13, 27 10, 38 12 C44 13, 47 18, 46.5 25 C43 19, 34 17, 22 21 Z"
            fill={p.hair}
          />
        )}
        {characterId === 'rina' && (
          <g>
            {/* Sleek logistics cap */}
            <path d="M16.5 22 C17 12, 47 12, 47.5 22 Z" fill={p.ring} />
            <path d="M18 21 L49 20.5 C49 22.8, 44 23.8, 18 23.2 Z" fill="#0369A1" />
            <rect x="29" y="15" width="6" height="3" rx="0.8" fill="#E0F2FE" />
          </g>
        )}
        {characterId === 'siti' && (
          <path
            d="M17.5 27 C17.5 15, 25 13, 32 13 C39 13, 46.5 15, 46.5 27 C42 20, 22 20, 17.5 27 Z"
            fill={p.hair}
          />
        )}
        {characterId === 'dimas' && (
          <path
            d="M17.5 25 C17 13.5, 28 11, 41 13.5 C45.5 14.5, 47 19, 46.5 25 C41 18, 25 18, 17.5 25 Z"
            fill={p.hair}
          />
        )}

        {/* Eyes */}
        <g fill="#111827">
          <circle cx="24.8" cy="30.5" r={emotion === 'urgent' ? 2.5 : 2.1} />
          <circle cx="39.2" cy="30.5" r={emotion === 'urgent' ? 2.5 : 2.1} />
          <circle cx="25.5" cy="29.7" r="0.7" fill="#FFFFFF" />
          <circle cx="39.9" cy="29.7" r="0.7" fill="#FFFFFF" />
        </g>

        {/* Siti's signature round glasses */}
        {characterId === 'siti' && (
          <g fill="none" stroke="#1E293B" strokeWidth="1.5">
            <circle cx="24.8" cy="30.5" r="5.1" />
            <circle cx="39.2" cy="30.5" r="5.1" />
            <line x1="29.9" y1="30.5" x2="34.1" y2="30.5" />
          </g>
        )}

        {/* Budi's wireless sales headset */}
        {characterId === 'budi' && (
          <g>
            <path d="M16.5 31 Q14 39 25 40.2" fill="none" stroke="#93C5FD" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="14.5" y="28" width="3.5" height="6.5" rx="1.5" fill="#1E293B" stroke="#60A5FA" strokeWidth="1" />
            <circle cx="25.5" cy="40.2" r="1.4" fill="#60A5FA" />
          </g>
        )}

        {/* Nose */}
        <path d="M32 31.8 L31.2 35 L32.8 35" fill="none" stroke="#D19973" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />

        {renderBrows()}
        {renderMouth()}
      </svg>
    </div>
  );
}
