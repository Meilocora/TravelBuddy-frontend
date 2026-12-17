import { NavigatorScreenParams } from '@react-navigation/native';

import { JourneyBottomTabsParamsList, StageStackParamList } from '../models';

/**
 * Params that open one screen of the stage stack on a fresh stack.
 *
 * The stage stack is a tab of the journey and keeps its screens while it is
 * hidden. Handing over a whole state resets it, so the opened screen is the
 * only one: back leaves the stack, and a form knows it was opened from the
 * stage view exactly when that view lies below it.
 */
export function stageStackParams<K extends keyof StageStackParamList>(
  screen: K,
  params: StageStackParamList[K],
): NavigatorScreenParams<StageStackParamList> {
  return {
    state: { routes: [{ name: screen, params }] },
  } as unknown as NavigatorScreenParams<StageStackParamList>;
}

/** The same, from outside the journey's tabs (root stack screens). */
export function journeyStageParams<K extends keyof StageStackParamList>(
  screen: K,
  params: StageStackParamList[K],
): NavigatorScreenParams<JourneyBottomTabsParamsList> {
  return {
    screen: 'StageStackNavigator',
    params: stageStackParams(screen, params),
  };
}
