import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export interface SvgIconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export type CustomCategoryIconName =
  | 'delivery-box'
  | 'toll-gate'
  | 'lab-flask'
  | 'hanger-iron'
  | 'tax-doc'
  | 'upi-bolt'
  | 'gold-pledge'
  | 'candlestick'
  | 'gold-bar'
  | 'silver-coin'
  | 'ppf-shield'
  | 'sukanya-sprout'
  | 'mutual-funds';

/** Food delivery cloche with motion dashes. */
function DeliveryBoxIcon({ size = 20, color = '#FFFFFF', strokeWidth = 1.75 }: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7 17h14M8.5 17a5.5 5.5 0 0 1 11 0M14 11.5V9.5M12.2 9.5h3.6M3 11.5h3.5M4 14.5h2.5"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Road toll booth pillar and raised barrier arm. */
function TollGateIcon({ size = 20, color = '#FFFFFF', strokeWidth = 1.75 }: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 20h18M4.5 20V8a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 9.5 8v12M9.5 11.5l11-5M13.5 9.7v2.4M17.2 8v2.4"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={7} cy={11.5} r={0.9} fill={color} />
    </Svg>
  );
}

/** Erlenmeyer lab flask with meniscus line. */
function LabFlaskIcon({ size = 20, color = '#FFFFFF', strokeWidth = 1.75 }: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 3h6M10.2 3v5.4L5.2 18a2 2 0 0 0 1.8 2.9h10a2 2 0 0 0 1.8-2.9l-5-9.6V3M7.2 15.5c1.6-.9 3.2.9 4.8 0s3.2.9 4.8 0"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={13} cy={18} r={0.85} fill={color} />
    </Svg>
  );
}

/** Garment hanger for laundry and tailoring. */
function HangerIronIcon({ size = 20, color = '#FFFFFF', strokeWidth = 1.75 }: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M10.2 6.2a2 2 0 1 1 3.6 1c-.4.9-1.8 1.3-1.8 2.6v.4M12 10.2l-8.2 5.4A1.4 1.4 0 0 0 4.6 18h14.8a1.4 1.4 0 0 0 .8-2.4L12 10.2zM8.5 15h7"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Folded tax document with percentage symbol. */
function TaxDocIcon({ size = 20, color = '#FFFFFF', strokeWidth = 1.75 }: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8L14 2.5zM14 2.5V8h5.5M9.3 17.2l5.4-5.4"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={9.5} cy={12} r={0.95} stroke={color} strokeWidth={strokeWidth * 0.85} />
      <Circle cx={14.5} cy={17} r={0.95} stroke={color} strokeWidth={strokeWidth * 0.85} />
    </Svg>
  );
}

/** Dual fast-transfer UPI chevrons with settlement bar. */
function UpiBoltIcon({ size = 20, color = '#FFFFFF', strokeWidth = 1.75 }: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4.5 6.5L10 12l-5.5 5.5M10.5 6.5L16 12l-5.5 5.5M19.5 6.5v11"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Gold bullion bar secured under a padlock shackle. */
function GoldPledgeIcon({ size = 20, color = '#FFFFFF', strokeWidth = 1.75 }: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 11V8a3 3 0 0 1 6 0v3M4 17l2.2-6h11.6L20 17v2.5H4V17zM4 17h16"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={14} r={0.9} fill={color} />
    </Svg>
  );
}

/** Three OHLC stock market candlesticks. */
export function CandlestickIcon({ size = 20, color = '#FFFFFF', strokeWidth = 1.75 }: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 4.5v3.5M6 14.5v4.5M12 8v3M12 16.5v4M18 3v3M18 13v4"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <Rect x={4.3} y={8} width={3.4} height={6.5} rx={0.7} stroke={color} strokeWidth={strokeWidth} />
      <Rect x={10.3} y={11} width={3.4} height={5.5} rx={0.7} stroke={color} strokeWidth={strokeWidth} />
      <Rect x={16.3} y={6} width={3.4} height={7} rx={0.7} stroke={color} strokeWidth={strokeWidth} />
    </Svg>
  );
}

/** Beveled 3D gold ingot with top gleam. */
export function GoldBarIcon({ size = 20, color = '#FFFFFF', strokeWidth = 1.75 }: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3.5 18.5L6.8 9.5h10.4l3.3 9H3.5zM6.8 9.5l1.7 4h7l1.7-4M3.5 18.5l5-5M20.5 18.5l-5-5M18.5 3.5v3M17 5h3"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Double-rimmed silver bullion coin with luster reflection. */
export function SilverCoinIcon({ size = 20, color = '#FFFFFF', strokeWidth = 1.75 }: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={8.75} stroke={color} strokeWidth={strokeWidth} />
      <Circle cx={12} cy={12} r={5.5} stroke={color} strokeWidth={strokeWidth * 0.85} />
      <Path
        d="M9.8 14.2l4.4-4.4M9.5 10.6l1.1-1.1"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Sovereign shield with verification tick for PPF. */
function PpfShieldIcon({ size = 20, color = '#FFFFFF', strokeWidth = 1.75 }: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2.8L4.5 6v5.5c0 4.8 3.2 8.7 7.5 9.7 4.3-1 7.5-4.9 7.5-9.7V6L12 2.8zM9 12.2l2.1 2.1 4.2-4.5"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Protective arc and growing sprout for Sukanya Samriddhi. */
function SukanyaSproutIcon({ size = 20, color = '#FFFFFF', strokeWidth = 1.75 }: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 17.5c1.9 2 4.3 3 7 3s5.1-1 7-3M12 17.5V8.5M12 13.2c-2.8 0-4.8-1.7-4.8-4.2 2.6 0 4.8 1.5 4.8 4.2zM12 10.8c2.8 0 4.8-1.7 4.8-4.2-2.6 0-4.8 1.5-4.8 4.2z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Stacked asset-basket layers for diversified Mutual Funds. */
export function MutualFundsIcon({
  size = 20,
  color = '#FFFFFF',
  strokeWidth = 1.75,
}: SvgIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.5L20 8l-8 4.5L4 8l8-4.5zM4 12.2l8 4.5 8-4.5M4 16.4l8 4.5 8-4.5"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export const CUSTOM_CATEGORY_ICONS: Record<
  CustomCategoryIconName,
  React.ComponentType<SvgIconProps>
> = {
  'delivery-box': DeliveryBoxIcon,
  'toll-gate': TollGateIcon,
  'lab-flask': LabFlaskIcon,
  'hanger-iron': HangerIronIcon,
  'tax-doc': TaxDocIcon,
  'upi-bolt': UpiBoltIcon,
  'gold-pledge': GoldPledgeIcon,
  candlestick: CandlestickIcon,
  'gold-bar': GoldBarIcon,
  'silver-coin': SilverCoinIcon,
  'ppf-shield': PpfShieldIcon,
  'sukanya-sprout': SukanyaSproutIcon,
  'mutual-funds': MutualFundsIcon,
};
