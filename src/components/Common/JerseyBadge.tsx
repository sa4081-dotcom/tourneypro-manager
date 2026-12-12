/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface JerseyBadgeProps {
  color: string;
  secondaryColor?: string;
  size?: 'sm' | 'md' | 'lg';
  number?: number | string;
  className?: string;
}

export const JerseyBadge: React.FC<JerseyBadgeProps> = ({
  color = '#10b981',
  secondaryColor = '#ffffff',
  size = 'md',
  number,
  className = '',
}) => {
  const sizeMap = {
    sm: { width: 24, height: 24, text: 'text-[9px]' },
    md: { width: 34, height: 34, text: 'text-xs' },
    lg: { width: 46, height: 46, text: 'text-sm' },
  };

  const { width, height, text } = sizeMap[size];

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 drop-shadow-md transition-transform hover:scale-110 ${className}`}
      style={{ width: `${width}px`, height: `${height}px` }}
      title={`قميص الفريق: ${color}`}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full filter drop-shadow"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`jersey-grad-${color.replace('#', '')}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={color} stopOpacity="0.85" />
          </linearGradient>
        </defs>

        {/* Sleeves */}
        <path
          d="M 22 25 L 2 45 L 18 55 L 28 40 Z"
          fill={secondaryColor || color}
          stroke="#000000"
          strokeOpacity="0.2"
          strokeWidth="2"
        />
        <path
          d="M 78 25 L 98 45 L 82 55 L 72 40 Z"
          fill={secondaryColor || color}
          stroke="#000000"
          strokeOpacity="0.2"
          strokeWidth="2"
        />

        {/* Main Jersey Body */}
        <path
          d="M 26 25 Q 50 36 74 25 L 74 88 Q 50 90 26 88 Z"
          fill={`url(#jersey-grad-${color.replace('#', '')})`}
          stroke="#000000"
          strokeOpacity="0.3"
          strokeWidth="2.5"
        />

        {/* Collar */}
        <path
          d="M 38 25 Q 50 38 62 25 Q 50 20 38 25"
          fill={secondaryColor || '#ffffff'}
          stroke="#000000"
          strokeOpacity="0.2"
          strokeWidth="1.5"
        />

        {/* Subtle Stripes or accent */}
        <rect
          x="47"
          y="35"
          width="6"
          height="50"
          fill={secondaryColor || '#ffffff'}
          opacity="0.3"
          rx="2"
        />
      </svg>

      {number !== undefined && (
        <span
          className={`absolute font-black tracking-tighter ${text}`}
          style={{
            color: getContrastColor(color),
            textShadow: '0 1px 2px rgba(0,0,0,0.7)',
          }}
        >
          {number}
        </span>
      )}
    </div>
  );
};

function getContrastColor(hexColor: string): string {
  if (!hexColor || hexColor.length < 6) return '#ffffff';
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) || 0;
  const g = parseInt(hex.substring(2, 4), 16) || 0;
  const b = parseInt(hex.substring(4, 6), 16) || 0;
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 140 ? '#0f172a' : '#ffffff';
}
