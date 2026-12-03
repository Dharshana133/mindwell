import React from 'react';
import { motion } from 'framer-motion';

interface MagicalJarIllustrationProps {
  memoryCount: number;
  onClick?: () => void;
}

const STAR_POSITIONS = [
  { x: 148, y: 175, size: 12, color: '#F0CD83', delay: 0 },
  { x: 185, y: 198, size: 10, color: '#E4A6C8', delay: 0.4 },
  { x: 132, y: 215, size: 11, color: '#F0CD83', delay: 0.8 },
  { x: 170, y: 235, size: 13, color: '#F0CD83', delay: 0.2 },
  { x: 144, y: 248, size: 9, color: '#8BCFC1', delay: 1.0 },
  { x: 194, y: 226, size: 10, color: '#F0CD83', delay: 0.6 },
  { x: 162, y: 158, size: 9, color: '#B8A0F5', delay: 1.2 },
  { x: 128, y: 188, size: 8, color: '#E4A6C8', delay: 0.9 },
  { x: 190, y: 168, size: 11, color: '#F0CD83', delay: 0.3 },
  { x: 156, y: 210, size: 12, color: '#F0CD83', delay: 0.7 },
];

const FIREFLIES = [
  { cx: 74, cy: 130, r: 2.3, color: '#F0CD83', duration: 4.5 },
  { cx: 248, cy: 116, r: 2.1, color: '#E4A6C8', duration: 5.2 },
  { cx: 88, cy: 205, r: 1.8, color: '#B8A0F5', duration: 3.8 },
  { cx: 236, cy: 190, r: 2.2, color: '#F0CD83', duration: 4.9 },
  { cx: 115, cy: 86, r: 1.9, color: '#8BCFC1', duration: 5.5 },
  { cx: 212, cy: 76, r: 2.0, color: '#F0CD83', duration: 4.2 },
];

export const MagicalJarIllustration: React.FC<MagicalJarIllustrationProps> = ({
  memoryCount,
  onClick,
}) => {
  const visibleStars = memoryCount === 0 ? 1 : Math.min(STAR_POSITIONS.length, Math.max(2, memoryCount));

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Subtle Night-Sky Ambient Glow */}
      <div
        className="absolute inset-0 mx-auto my-auto w-64 h-64 rounded-full pointer-events-none blur-3xl opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(240,205,131,0.28) 0%, rgba(184,160,245,0.22) 48%, rgba(16,17,31,0) 75%)',
        }}
      />

      <motion.button
        type="button"
        onClick={onClick}
        whileHover={{ scale: 1.018 }}
        whileTap={{ scale: 0.99 }}
        aria-label={
          memoryCount > 0
            ? 'Click the jar to revisit a random little memory'
            : 'Your Little Things Jar'
        }
        className="relative cursor-pointer focus:outline-none rounded-3xl p-1"
      >
        <svg
          viewBox="0 0 320 320"
          className="w-60 h-60 sm:w-72 sm:h-72 drop-shadow-[0_16px_30px_rgba(0,0,0,0.45)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="jarBodyGrad" x1="95" y1="95" x2="225" y2="275" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#282B4B" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#1B1D35" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#222440" stopOpacity="0.72" />
            </linearGradient>
            <linearGradient id="jarInnerAura" x1="160" y1="130" x2="160" y2="270" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B8A0F5" stopOpacity="0.1" />
              <stop offset="65%" stopColor="#F0CD83" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#E4A6C8" stopOpacity="0.14" />
            </linearGradient>
            <linearGradient id="corkGrad" x1="128" y1="54" x2="192" y2="86" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#D7B27C" />
              <stop offset="100%" stopColor="#9C7A52" />
            </linearGradient>
            <linearGradient id="ribbonGrad" x1="115" y1="92" x2="205" y2="108" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#B8A0F5" />
              <stop offset="100%" stopColor="#E4A6C8" />
            </linearGradient>
            <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F0CD83" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#F0CD83" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Distant Night Sky Stars */}
          <circle cx="52" cy="70" r="1.2" fill="#B5B2C5" opacity="0.55" />
          <circle cx="272" cy="88" r="1.4" fill="#F0CD83" opacity="0.6" />
          <circle cx="264" cy="242" r="1.2" fill="#B8A0F5" opacity="0.5" />
          <circle cx="56" cy="238" r="1.3" fill="#E4A6C8" opacity="0.5" />

          {/* Animated Fireflies */}
          {FIREFLIES.map((fly, i) => (
            <motion.circle
              key={i}
              cx={fly.cx}
              cy={fly.cy}
              r={fly.r}
              fill={fly.color}
              animate={{
                y: [0, -7, 2, 0],
                opacity: [0.35, 0.95, 0.45, 0.35],
              }}
              transition={{
                duration: fly.duration,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          ))}

          {/* Cork Stopper */}
          <path
            d="M132 58C132 53.6 135.6 50 140 50H180C184.4 50 188 53.6 188 58L184 82H136L132 58Z"
            fill="url(#corkGrad)"
          />
          <ellipse cx="160" cy="54" rx="26" ry="4" fill="#E3C391" opacity="0.55" />

          {/* Glass Jar Rim */}
          <rect
            x="114"
            y="80"
            width="92"
            height="14"
            rx="7"
            fill="#282B4B"
            fillOpacity="0.85"
            stroke="rgba(245, 242, 250, 0.35)"
            strokeWidth="1.5"
          />

          {/* Glass Jar Body */}
          <path
            d="M122 94H198L216 122C223 132 226 144 226 156V248C226 266 212 278 194 278H126C108 278 94 266 94 248V156C94 144 97 132 104 122L122 94Z"
            fill="url(#jarBodyGrad)"
            stroke="rgba(210, 200, 248, 0.42)"
            strokeWidth="2"
          />

          {/* Soft Magical Inner Aura */}
          <path
            d="M124 114H196L212 136C217 144 218 152 218 160V246C218 260 207 270 192 270H128C113 270 102 260 102 246V160C102 152 103 144 108 136L124 114Z"
            fill="url(#jarInnerAura)"
          />

          {/* Glowing Stars Inside the Jar */}
          {STAR_POSITIONS.slice(0, visibleStars).map((star, idx) => (
            <motion.g
              key={idx}
              animate={{
                opacity: [0.75, 1, 0.75],
                scale: [0.96, 1.06, 0.96],
              }}
              transition={{
                duration: 3 + (idx % 3),
                delay: star.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{ transformOrigin: `${star.x}px ${star.y}px` }}
            >
              <circle cx={star.x} cy={star.y} r={star.size * 1.45} fill="url(#starGlow)" />
              <path
                d={`M${star.x} ${star.y - star.size} L${star.x + star.size * 0.28} ${star.y - star.size * 0.28} L${star.x + star.size} ${star.y} L${star.x + star.size * 0.28} ${star.y + star.size * 0.28} L${star.x} ${star.y + star.size} L${star.x - star.size * 0.28} ${star.y + star.size * 0.28} L${star.x - star.size} ${star.y} L${star.x - star.size * 0.28} ${star.y - star.size * 0.28} Z`}
                fill={star.color}
              />
            </motion.g>
          ))}

          {/* Glass Specular Highlights */}
          <path
            d="M110 144C107 154 106 168 106 184V238"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M110 248V254"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M210 148C213 158 214 170 214 184V220"
            stroke="rgba(184,160,245,0.22)"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Ribbon & Bow Around Neck */}
          <rect x="116" y="96" width="88" height="9" rx="4.5" fill="url(#ribbonGrad)" />
          <path
            d="M196 100C205 93 213 96 209 103C205 107 199 104 196 100Z"
            fill="#E4A6C8"
          />
          <path
            d="M196 100C188 92 181 97 185 103C189 107 194 104 196 100Z"
            fill="#B8A0F5"
          />
          {/* Small Gold Tag */}
          <line x1="196" y1="103" x2="205" y2="120" stroke="#F0CD83" strokeWidth="1.2" />
          <rect
            x="198"
            y="119"
            width="16"
            height="20"
            rx="4"
            transform="rotate(8 198 119)"
            fill="#F0CD83"
            fillOpacity="0.9"
          />
          <circle cx="205" cy="129" r="2.2" fill="#1B1D35" />

          {/* Botanical Leaves & Soft Flowers Around Jar Base */}
          {/* Left botanical sprig */}
          <path
            d="M95 276C80 264 72 246 76 226"
            stroke="#8BCFC1"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <ellipse cx="75" cy="248" rx="9" ry="4.5" transform="rotate(-35 75 248)" fill="#8BCFC1" fillOpacity="0.7" />
          <ellipse cx="87" cy="262" rx="10" ry="4.5" transform="rotate(-15 87 262)" fill="#8BCFC1" fillOpacity="0.55" />
          {/* Left flower */}
          <circle cx="76" cy="224" r="7" fill="#E4A6C8" fillOpacity="0.88" />
          <circle cx="76" cy="224" r="2.6" fill="#F0CD83" />

          {/* Right botanical sprig */}
          <path
            d="M225 276C240 262 248 244 244 224"
            stroke="#8BCFC1"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <ellipse cx="243" cy="248" rx="9" ry="4.5" transform="rotate(35 243 248)" fill="#8BCFC1" fillOpacity="0.7" />
          <ellipse cx="232" cy="264" rx="10" ry="4.5" transform="rotate(18 232 264)" fill="#8BCFC1" fillOpacity="0.55" />
          {/* Right flower */}
          <circle cx="244" cy="222" r="6.5" fill="#B8A0F5" fillOpacity="0.9" />
          <circle cx="244" cy="222" r="2.4" fill="#F0CD83" />

          {/* Ground reflection */}
          <ellipse cx="160" cy="285" rx="74" ry="8" fill="#0B0C17" fillOpacity="0.55" />
        </svg>
      </motion.button>
    </div>
  );
};
