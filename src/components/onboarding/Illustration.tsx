import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors, palette } from '@/constants/theme';

interface Props {
  variant: 'book' | 'track' | 'secure';
  width?: number;
  height?: number;
}

/**
 * Original flat illustrations for the onboarding carousel.
 * Kept as vectors so they stay crisp on every screen density.
 */
export function OnboardingIllustration({ variant, width = 280, height = 210 }: Props) {
  return (
    <Svg width={width} height={height} viewBox="0 0 280 210">
      <Rect x={4} y={14} width={272} height={182} rx={26} fill={palette.emerald50} />

      {variant === 'book' ? (
        <>
          <Rect x={26} y={34} width={228} height={142} rx={20} fill={colors.surface} />
          {/* streets */}
          <Path d="M48 60H232M48 96H232M48 132H232M48 160H232" stroke={palette.mapBlock} strokeWidth={7} strokeLinecap="round" />
          <Path d="M80 46V172M126 46V172M178 46V172M214 46V172" stroke={palette.mapBlock} strokeWidth={7} strokeLinecap="round" />
          {/* route */}
          <Path
            d="M72 156C92 148 86 118 110 108C134 98 146 76 178 70"
            stroke={colors.primary}
            strokeWidth={6}
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx={72} cy={156} r={9} fill={colors.surface} stroke={colors.primary} strokeWidth={4} />
          <Circle cx={178} cy={70} r={10} fill={colors.primaryDeep} stroke={colors.surface} strokeWidth={4} />
          {/* car chip */}
          <Rect x={104} y={128} width={62} height={30} rx={15} fill={colors.primary} />
          <Rect x={113} y={140} width={44} height={7} rx={3.5} fill={palette.emerald200} />
          {/* pickup label */}
          <Rect x={38} y={40} width={72} height={16} rx={8} fill={palette.emerald100} />
        </>
      ) : null}

      {variant === 'track' ? (
        <>
          <Rect x={26} y={34} width={228} height={142} rx={20} fill={colors.surface} />
          <Path d="M48 66H232M48 104H232M48 142H232" stroke={palette.mapBlock} strokeWidth={7} strokeLinecap="round" />
          <Path d="M74 50V170M128 50V170M186 50V170" stroke={palette.mapBlock} strokeWidth={7} strokeLinecap="round" />
          <Path
            d="M62 150C86 150 84 112 112 112C140 112 140 84 170 80C196 76 202 68 214 64"
            stroke={palette.emerald300}
            strokeWidth={7}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M62 150C86 150 84 112 112 112"
            stroke={colors.primary}
            strokeWidth={7}
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx={112} cy={112} r={5} fill={colors.surface} stroke={colors.primary} strokeWidth={3} />
          {/* car marker */}
          <Circle cx={112} cy={112} r={16} fill={colors.primary} />
          <Rect x={104} y={108} width={16} height={9} rx={3} fill={colors.surface} />
          <Circle cx={107} cy={118} r={2.2} fill={palette.emerald900} />
          <Circle cx={117} cy={118} r={2.2} fill={palette.emerald900} />
          {/* eta pill */}
          <Rect x={160} y={122} width={70} height={26} rx={13} fill={colors.primaryDeep} />
          <Rect x={170} y={133} width={50} height={4} rx={2} fill={palette.emerald300} />
        </>
      ) : null}

      {variant === 'secure' ? (
        <>
          <Circle cx={140} cy={112} r={64} fill={palette.emerald100} />
          <Path
            d="M140 54L180 70V104C180 132 162 154 140 166C118 154 100 132 100 104V70L140 54Z"
            fill={colors.primary}
          />
          <Path
            d="M124 110L136 122L158 96"
            stroke={colors.surface}
            strokeWidth={8}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {/* small badges */}
          <Circle cx={62} cy={72} r={15} fill={colors.surface} />
          <Rect x={56} y={68} width={12} height={8} rx={3} fill={colors.accent} />
          <Circle cx={218} cy={150} r={13} fill={colors.surface} />
          <Rect x={212} y={146} width={12} height={8} rx={3} fill={colors.info} />
          <Circle cx={210} cy={64} r={8} fill={colors.accent} />
        </>
      ) : null}
    </Svg>
  );
}
