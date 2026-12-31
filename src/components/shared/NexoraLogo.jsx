import { cn } from '@/lib/utils';

export function NexoraLogo({ className = 'h-8 w-8', animated = false, monochrome = false }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      {/* Outer architectural prism frame */}
      <path
        d="M20 3L35 11.6V28.4L20 37L5 28.4V11.6L20 3Z"
        stroke={monochrome ? 'currentColor' : '#3B82F6'}
        strokeWidth="2.2"
        strokeLinejoin="miter"
        strokeDasharray={animated ? '140' : undefined}
        strokeDashoffset={animated ? '140' : undefined}
        className={animated ? 'animate-draw-path' : undefined}
      />
      {/* Inner interlocking N / ledger beam */}
      <path
        d="M13 27V13L27 27V13"
        stroke={monochrome ? 'currentColor' : '#FFFFFF'}
        strokeWidth="2.6"
        strokeLinecap="square"
        strokeLinejoin="miter"
        strokeDasharray={animated ? '80' : undefined}
        strokeDashoffset={animated ? '80' : undefined}
        style={animated ? { animationDelay: '0.18s' } : undefined}
        className={animated ? 'animate-draw-path' : undefined}
      />
      {/* Precision corner anchor dot */}
      <rect
        x="18.2"
        y="18.2"
        width="3.6"
        height="3.6"
        fill={monochrome ? 'currentColor' : '#3B82F6'}
      />
    </svg>
  );
}
