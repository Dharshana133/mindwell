import React, { useId } from 'react';

interface MindwellLogoProps {
  compact?: boolean;
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const MindwellLogo: React.FC<MindwellLogoProps> = ({
  compact = false,
  showTagline = false,
  size = 'md',
}) => {
  const uid = useId().replace(/:/g, '');
  const moonGradId = `mwMoon-${uid}`;
  const bookGradId = `mwBook-${uid}`;

  const iconDimensions =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const wordmarkClass =
    size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-2xl';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDimensions} shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={moonGradId} x1="16" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B8A0F5" />
            <stop offset="100%" stopColor="#E4A6C8" />
          </linearGradient>
          <linearGradient id={bookGradId} x1="25" y1="34" x2="47" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5F2FA" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#B8A0F5" stopOpacity="0.7" />
          </linearGradient>
        </defs>

        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="18"
          fill="#1B1D35"
          stroke="rgba(184, 160, 245, 0.25)"
          strokeWidth="1.5"
        />

        {/* Crescent Moon */}
        <path
          d="M34.8 14.2C25.9 15.5 19.2 23.2 19.2 32.5C19.2 42.7 27.5 51 37.7 51C42.8 51 47.4 48.9 50.7 45.5C43.6 46.7 36.4 41.9 34.5 34.6C32.6 27.3 35.8 19.6 42.1 16.2C39.9 14.8 37.4 13.8 34.8 14.2Z"
          fill={`url(#${moonGradId})`}
        />

        {/* Soft Star */}
        <path
          d="M46.5 14.5L48.1 18.9L52.5 20.5L48.1 22.1L46.5 26.5L44.9 22.1L40.5 20.5L44.9 18.9L46.5 14.5Z"
          fill="#F0CD83"
        />

        {/* Subtle Heart & Open Book Pages */}
        <path
          d="M31.8 29.8C31.8 28.2 33.1 27 34.6 27C35.5 27 36.4 27.5 36.9 28.2C37.4 27.5 38.3 27 39.2 27C40.7 27 42 28.2 42 29.8C42 32.8 36.9 36 36.9 36C36.9 36 31.8 32.8 31.8 29.8Z"
          fill="#E4A6C8"
        />
        <path
          d="M27.5 40.5C30.8 39 34 39.4 36.8 41.2C39.6 39.4 42.8 39 46.1 40.5"
          stroke={`url(#${bookGradId})`}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      {!compact && (
        <div className="flex flex-col leading-tight">
          <span
            className={`font-serif font-semibold tracking-tight text-[var(--mw-text-primary)] ${wordmarkClass}`}
          >
            Mindwell
          </span>
          {showTagline && (
            <span className="text-[11px] text-[var(--mw-text-secondary)] tracking-wide">
              A little space for everything you feel.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
