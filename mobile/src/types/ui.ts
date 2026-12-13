import type React from 'react';
import type { ImageSource } from 'expo-image';

import type { CategoryIconName } from '@/types/transactions';

export interface RadialOption {
  id: string;
  label: string;
  color: string;
  emoji?: string;
  image?: ImageSource;
  iconName?: CategoryIconName;
  Icon?: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
}
