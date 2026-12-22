import React, { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { ScenicPreset } from '../types/pinora';

interface VisualTileProps {
  imageUrl?: string;
  scenicPreset?: ScenicPreset;
  alt: string;
  className?: string;
  imgClassName?: string;
}

const ScenicArtwork: React.FC<{ preset: ScenicPreset }> = ({ preset }) => {
  switch (preset) {
    case 'torii-twilight':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="toriiSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="52%" stopColor="#BFDBFE" />
              <stop offset="70%" stopColor="#FBCFE8" />
              <stop offset="100%" stopColor="#4F46E5" />
            </linearGradient>
            <linearGradient id="toriiWater" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="100%" stopColor="#312E81" />
            </linearGradient>
          </defs>
          <rect width="320" height="156" fill="url(#toriiSky)" />
          <path d="M0 156 Q80 124 165 144 T320 132 L320 156 Z" fill="#4338CA" opacity="0.32" />
          <rect y="156" width="320" height="84" fill="url(#toriiWater)" />
          {/* Vermilion Torii Gate */}
          <path d="M74 96 Q160 86 246 96 L242 106 Q160 98 78 106 Z" fill="#DC2626" />
          <rect x="94" y="114" width="132" height="9" rx="2" fill="#EF4444" />
          <rect x="112" y="102" width="13" height="86" fill="#B91C1C" />
          <rect x="195" y="102" width="13" height="86" fill="#B91C1C" />
          <rect x="155" y="102" width="10" height="16" fill="#7F1D1D" />
          {/* Water reflection */}
          <rect x="113" y="188" width="11" height="36" fill="#EF4444" opacity="0.35" />
          <rect x="196" y="188" width="11" height="36" fill="#EF4444" opacity="0.35" />
          <line x1="88" y1="198" x2="232" y2="198" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2" />
          <line x1="104" y1="212" x2="216" y2="212" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1.5" />
        </svg>
      );

    case 'alpine-lake':
      return (
        <svg viewBox="0 0 320 220" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="alpSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#BAE6FD" />
              <stop offset="100%" stopColor="#E0F2FE" />
            </linearGradient>
            <linearGradient id="alpWater" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="55%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <rect width="320" height="128" fill="url(#alpSky)" />
          <ellipse cx="92" cy="40" rx="48" ry="14" fill="#FFFFFF" opacity="0.65" />
          <ellipse cx="236" cy="52" rx="54" ry="16" fill="#FFFFFF" opacity="0.55" />
          {/* Snow peaks */}
          <polygon points="0,128 74,58 148,128" fill="#475569" />
          <polygon points="56,75 74,58 94,77 82,81 74,73 65,80" fill="#F8FAFC" />
          <polygon points="108,128 202,42 296,128" fill="#334155" />
          <polygon points="178,64 202,42 228,66 213,70 202,60 190,69" fill="#FFFFFF" />
          <polygon points="222,128 286,74 320,104 320,128" fill="#475569" />
          <rect y="128" width="320" height="92" fill="url(#alpWater)" />
          <polygon points="118,128 202,196 286,128" fill="#E0F2FE" opacity="0.22" />
          <path d="M0 140 Q95 134 175 144 T320 138" stroke="#FFFFFF" strokeOpacity="0.35" fill="none" strokeWidth="1.8" />
        </svg>
      );

    case 'fuji-spring':
      return (
        <svg viewBox="0 0 320 220" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="fujiSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="65%" stopColor="#DBEAFE" />
              <stop offset="100%" stopColor="#FCE7F3" />
            </linearGradient>
          </defs>
          <rect width="320" height="220" fill="url(#fujiSky)" />
          <path d="M24 195 Q116 146 142 94 L178 94 Q204 146 296 195 Z" fill="#4F46E5" opacity="0.82" />
          <path d="M126 122 L142 94 L178 94 L194 122 Q180 116 169 124 Q160 114 150 124 Q138 116 126 122 Z" fill="#FFFFFF" />
          <path d="M0 184 Q88 168 170 186 T320 176 L320 220 L0 220 Z" fill="#1E293B" opacity="0.72" />
          <ellipse cx="160" cy="186" rx="115" ry="12" fill="#FFFFFF" opacity="0.45" />
        </svg>
      );

    case 'pink-peonies':
      return (
        <svg viewBox="0 0 240 240" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="peonyBg" cx="35%" cy="30%" r="80%">
              <stop offset="0%" stopColor="#FFF1F2" />
              <stop offset="55%" stopColor="#FBCFE8" />
              <stop offset="100%" stopColor="#DDD6FE" />
            </radialGradient>
          </defs>
          <rect width="240" height="240" fill="url(#peonyBg)" />
          <circle cx="96" cy="98" r="56" fill="#F472B6" opacity="0.5" />
          <circle cx="152" cy="128" r="50" fill="#FB7185" opacity="0.45" />
          <circle cx="96" cy="98" r="34" fill="#FDA4AF" opacity="0.85" />
          <circle cx="152" cy="128" r="30" fill="#F9A8D4" opacity="0.9" />
          <circle cx="96" cy="98" r="15" fill="#FFF1F2" />
          <circle cx="152" cy="128" r="12" fill="#FFF1F2" />
          <path d="M56 178 Q120 144 190 194" stroke="#86EFAC" strokeWidth="14" strokeLinecap="round" opacity="0.55" fill="none" />
        </svg>
      );

    case 'tokyo-neon-rain':
      return (
        <svg viewBox="0 0 240 240" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="nightCity" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="55%" stopColor="#312E81" />
              <stop offset="100%" stopColor="#4C1D95" />
            </linearGradient>
          </defs>
          <rect width="240" height="240" fill="url(#nightCity)" />
          <rect x="20" y="52" width="44" height="188" fill="#0F172A" opacity="0.85" />
          <rect x="74" y="28" width="54" height="212" fill="#1E1B4B" opacity="0.9" />
          <rect x="142" y="64" width="76" height="176" fill="#0F172A" opacity="0.85" />
          <rect x="30" y="74" width="22" height="8" rx="2" fill="#C084FC" opacity="0.8" />
          <rect x="86" y="54" width="28" height="10" rx="2" fill="#F472B6" opacity="0.85" />
          <rect x="156" y="88" width="38" height="9" rx="2" fill="#67E8F9" opacity="0.75" />
          <rect x="86" y="86" width="18" height="44" rx="2" fill="#A78BFA" opacity="0.45" />
          <ellipse cx="120" cy="218" rx="90" ry="18" fill="#F472B6" opacity="0.28" />
        </svg>
      );

    case 'sunset-clouds':
      return (
        <svg viewBox="0 0 320 220" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <linearGradient id="sunSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="45%" stopColor="#C084FC" />
              <stop offset="78%" stopColor="#FDBA74" />
              <stop offset="100%" stopColor="#F472B6" />
            </linearGradient>
          </defs>
          <rect width="320" height="220" fill="url(#sunSky)" />
          <circle cx="160" cy="142" r="34" fill="#FEF3C7" opacity="0.88" />
          <ellipse cx="80" cy="96" rx="68" ry="18" fill="#FDE68A" opacity="0.38" />
          <ellipse cx="236" cy="108" rx="76" ry="20" fill="#FBCFE8" opacity="0.44" />
          <path d="M0 166 Q90 144 176 164 T320 156 L320 220 L0 220 Z" fill="#312E81" opacity="0.78" />
        </svg>
      );

    case 'cosmic-orb':
    default:
      return (
        <svg viewBox="0 0 320 220" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="cosBg" cx="55%" cy="45%" r="75%">
              <stop offset="0%" stopColor="#4338CA" />
              <stop offset="50%" stopColor="#1E1B4B" />
              <stop offset="100%" stopColor="#090D1F" />
            </radialGradient>
            <radialGradient id="orbGlow" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#F0ABFC" />
              <stop offset="45%" stopColor="#818CF8" />
              <stop offset="100%" stopColor="#312E81" />
            </radialGradient>
          </defs>
          <rect width="320" height="220" fill="url(#cosBg)" />
          <circle cx="52" cy="48" r="1.8" fill="#FFFFFF" opacity="0.85" />
          <circle cx="268" cy="36" r="2" fill="#E9D5FF" opacity="0.9" />
          <circle cx="242" cy="176" r="1.6" fill="#FFFFFF" opacity="0.75" />
          <circle cx="96" cy="166" r="1.4" fill="#93C5FD" opacity="0.8" />
          <ellipse cx="164" cy="112" rx="108" ry="28" fill="none" stroke="#C4B5FD" strokeOpacity="0.48" strokeWidth="2.5" transform="rotate(-16 164 112)" />
          <circle cx="164" cy="112" r="40" fill="url(#orbGlow)" />
          <circle cx="152" cy="98" r="12" fill="#FFFFFF" opacity="0.35" />
        </svg>
      );
  }
};

export const VisualTile: React.FC<VisualTileProps> = ({
  imageUrl,
  scenicPreset,
  alt,
  className = '',
  imgClassName = 'w-full h-full object-cover',
}) => {
  const [failed, setFailed] = useState(false);

  if (imageUrl && !failed) {
    return (
      <div className={`relative overflow-hidden bg-violet-100/70 ${className}`}>
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className={imgClassName}
        />
      </div>
    );
  }

  if (scenicPreset) {
    return (
      <div className={`relative overflow-hidden bg-violet-100/70 ${className}`}>
        <ScenicArtwork preset={scenicPreset} />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-violet-100 via-purple-50 to-indigo-100 flex flex-col items-center justify-center p-3 text-center ${className}`}
    >
      <ImageIcon className="w-6 h-6 text-violet-400 mb-1" />
      <span className="text-xs font-medium text-violet-700/80 line-clamp-2">{alt}</span>
    </div>
  );
};
