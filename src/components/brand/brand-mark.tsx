import { View } from 'react-native';

import { Palette } from '@/constants/theme';

import { BrandTree } from './brand-tree';

type BrandMarkProps = {
  size?: number;
  /** Draws the mark on a rounded mint tile. Turn off to place it on any surface. */
  tile?: boolean;
  accessibilityLabel?: string;
};

/**
 * The static Little Deen logo: the finished brand tree. Sunlight and sparkles are only
 * drawn from 64px up, where they stay readable.
 */
export function BrandMark({ size = 40, tile = true, accessibilityLabel }: BrandMarkProps) {
  const treeSize = tile ? Math.round(size * 0.88) : size;
  const tree = (
    <BrandTree
      size={treeSize}
      detailed={size >= 64}
      {...(accessibilityLabel ? { accessibilityLabel } : {})}
    />
  );

  if (!tile) return tree;

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        backgroundColor: Palette.surfaceMint,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}>
      {tree}
    </View>
  );
}
