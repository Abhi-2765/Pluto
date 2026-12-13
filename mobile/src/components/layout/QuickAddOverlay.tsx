import React from 'react';

import { RadialActionMenu } from '@/components/layout/RadialActionMenu';
import { useQuickAdd } from '@/hooks/ui/useQuickAdd';

export function QuickAddOverlay() {
  const {
    isRadialOpen,
    radialOptions,
    originX,
    originY,
    openProgress,
    isOpenSv,
    activeIndexSv,
    fingerX,
    fingerY,
    hasPointer,
    selectRadialOption,
    closeRadial,
  } = useQuickAdd();

  return (
    <RadialActionMenu
      visible={isRadialOpen}
      options={radialOptions}
      originX={originX}
      originY={originY}
      openProgress={openProgress}
      isOpenSv={isOpenSv}
      activeIndexSv={activeIndexSv}
      fingerX={fingerX}
      fingerY={fingerY}
      hasPointer={hasPointer}
      onSelect={selectRadialOption}
      onClose={closeRadial}
    />
  );
}
