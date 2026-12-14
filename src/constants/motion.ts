import {
  FadeInDown,
  FadeOut,
  LinearTransition,
} from 'react-native-reanimated';

/**
 * Shared motion values, so that every animation in the app moves alike.
 */
export const Motion = {
  duration: {
    fast: 150,
    base: 250,
    slow: 400,
  },
  /** Snappy spring without visible overshoot. */
  spring: {
    damping: 18,
    stiffness: 220,
    mass: 0.9,
  },
  /** Scale a pressed card or button springs to. */
  pressScale: 0.97,
  /** Delay between list items sliding in one after another. */
  stagger: 40,
  /** Items after this index enter without extra delay. */
  maxStaggeredItems: 8,
};

/** Entering animation for the item at `index` of a list. */
export function listItemEntering(index: number) {
  return FadeInDown.delay(
    Math.min(index, Motion.maxStaggeredItems) * Motion.stagger,
  )
    .duration(Motion.duration.base)
    .springify()
    .damping(Motion.spring.damping)
    .stiffness(Motion.spring.stiffness);
}

export const listItemExiting = FadeOut.duration(Motion.duration.fast);

/** Neighbours glide to their new place when an item grows or shrinks. */
export const layoutTransition = LinearTransition.springify()
  .damping(Motion.spring.damping)
  .stiffness(Motion.spring.stiffness);
