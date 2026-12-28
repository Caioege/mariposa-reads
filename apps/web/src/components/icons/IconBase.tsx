import React from 'react';

export interface MariposaIconProps extends Omit<React.SVGProps<SVGSVGElement>, 'color'> {
  size?: number;
  color?: string;
  strokeWidth?: number;
  fill?: string;
  opacity?: number;
  active?: boolean;
  duotone?: boolean;
}

export function toneOpacity(active?: boolean, duotone = true): number {
  if (!duotone) return 0;
  return active ? 0.28 : 0.15;
}

export function hasSolidFill(fill?: string): fill is string {
  return Boolean(fill && fill !== 'none' && fill !== 'transparent');
}

interface IconSvgProps extends MariposaIconProps {
  children: React.ReactNode;
}

export const IconSvg: React.FC<IconSvgProps> = ({
  size = 20,
  color = 'currentColor',
  strokeWidth = 1.65,
  opacity,
  className,
  style,
  children,
  // Removidos do DOM para não vazar atributos desconhecidos em <svg>
  active: _active,
  duotone: _duotone,
  fill: _fill,
  ...rest
}) => {
  const mergedClass = className ? `mp-icon ${className}` : 'mp-icon';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={mergedClass}
      style={{
        ...(opacity !== undefined ? { opacity } : {}),
        ...style,
      }}
      {...rest}
    >
      {children}
    </svg>
  );
};
