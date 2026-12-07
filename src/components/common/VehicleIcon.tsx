import React from 'react';
import { Car, CarFront, CarTaxiFront, Motorbike } from 'lucide-react-native';
import type { VehicleCategoryId } from '@/types';
import type { IconComponent } from '@/components/ui/Button';

const ICONS: Record<VehicleCategoryId, IconComponent> = {
  moto: Motorbike,
  economy: Car,
  comfort: CarFront,
  premium: CarTaxiFront,
};

export function categoryIcon(categoryId: VehicleCategoryId): IconComponent {
  return ICONS[categoryId] ?? Car;
}

interface Props {
  categoryId: VehicleCategoryId;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/** Dedicated component so screens never import the icon map directly. */
export function VehicleGlyph({ categoryId, size = 24, color, strokeWidth = 1.9 }: Props) {
  const Icon = categoryIcon(categoryId);
  return <Icon size={size} color={color} strokeWidth={strokeWidth} />;
}
