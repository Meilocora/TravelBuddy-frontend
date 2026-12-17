import React, { ReactElement, useContext, useEffect, useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import {
  ColorScheme,
  Icons,
  JourneyBottomTabsParamsList,
  Stage,
} from '../../models';
import ElementTitle from '../UI/list/ElementTitle';
import ElementComment from '../UI/list/ElementComment';
import {
  formatAmount,
  formatDateString,
  formatDuration,
  formatDurationToDays,
  validateIsOver,
} from '../../utils';
import { GlobalStyles } from '../../constants/styles';
import IconButton from '../UI/IconButton';
import CustomProgressBar from '../UI/CustomProgressBar';
import { MediumContext } from '../../store/medium-context';
import LocalMediaList from '../Images/LocalMediaList';
import PressableScale from '../UI/PressableScale';
import { layoutTransition, Motion } from '../../constants/motion';
import { stageStackParams } from '../../utils/stageNavigation';
import { getTransportIcon } from './transportIcons';

interface StageListElementProps {
  journeyId: number;
  stage: Stage;
  onLongPress: () => void;
  isActive: boolean;
  /** Last stage of the list: the timeline line ends at its dot. */
  isLast?: boolean;
}

const StageListElement: React.FC<StageListElementProps> = ({
  journeyId,
  stage,
  onLongPress,
  isActive,
  isLast = false,
}): ReactElement => {
  const navigation =
    useNavigation<NativeStackNavigationProp<JourneyBottomTabsParamsList>>();
  const mapNavigation =
    useNavigation<BottomTabNavigationProp<JourneyBottomTabsParamsList>>();

  const mediumCtx = useContext(MediumContext);

  const [showMedia, setShowMedia] = useState(false);

  // The dragged card lifts
  const lift = useSharedValue(0);

  useEffect(() => {
    lift.value = withSpring(isActive ? 1 : 0, Motion.spring);
  }, [isActive]);

  const liftStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + lift.value * 0.03 }],
    shadowOpacity: 0.08 + lift.value * 0.12,
    elevation: 3 + lift.value * 9,
  }));

  const transportations = stage.transportations ?? [];

  const startDate = formatDateString(stage.scheduled_start_time);
  const endDate = formatDateString(stage.scheduled_end_time);
  const durationInDays = formatDurationToDays(
    stage.scheduled_start_time,
    stage.scheduled_end_time,
  );
  const moneyAvailable = formatAmount(stage.costs.budget);
  const moneyPlanned = formatAmount(stage.costs.spent_money);
  const isOver = validateIsOver(stage.scheduled_end_time);
  const hasMedia = mediumCtx.hasMedia('Stage', stage.id);

  function handleOpen() {
    navigation.navigate(
      'StageStackNavigator',
      stageStackParams('StageDetail', { stageId: stage.id }),
    );
  }

  function handleEdit() {
    navigation.navigate(
      'StageStackNavigator',
      stageStackParams('ManageStage', { journeyId: journeyId, stageId: stage.id }),
    );
  }

  function handleTapMap() {
    mapNavigation.navigate('Map', { stage: stage });
  }

  return (
    <>
      <LocalMediaList
        visible={showMedia}
        handleClose={() => setShowMedia(false)}
        stageId={stage.id}
      />
      <View style={styles.row}>
        <View style={styles.rail}>
          <View
            style={[
              styles.dot,
              stage.currentStage && styles.dotCurrent,
              isOver && styles.dotOver,
            ]}
          >
            <Text
              style={[
                styles.dotText,
                stage.currentStage && styles.dotTextCurrent,
              ]}
            >
              {stage.position}
            </Text>
          </View>
          {!isLast && <View style={styles.line} />}
        </View>
        <Animated.View
          layout={layoutTransition}
          style={[styles.card, isOver && styles.cardOver, liftStyle]}
        >
          <PressableScale
            onPress={handleOpen}
            onLongPress={onLongPress}
            delayLongPress={250}
            scaleTo={0.98}
            accessibilityRole='button'
            accessibilityHint='Opens the stage. Long press to reorder'
            style={styles.header}
          >
            <View style={styles.headerText}>
              <ElementTitle>{stage.title}</ElementTitle>
              <ElementComment
                content={`${startDate} – ${endDate} · ${durationInDays} ${
                  durationInDays === 1 ? 'day' : 'days'
                }`}
              />
            </View>
            <View style={styles.actions}>
              {stage.currentStage && (
                <Text style={styles.badge}>Now</Text>
              )}
              <Ionicons
                name='chevron-forward'
                size={22}
                color={GlobalStyles.colors.inkMuted}
              />
            </View>
          </PressableScale>
          <View style={styles.toolbar}>
            <IconButton
              icon={Icons.mapFilled}
              color={GlobalStyles.colors.inkMuted}
              onPress={handleTapMap}
              size={20}
              containerStyle={styles.icon}
            />
            {hasMedia && (
              <IconButton
                icon={Icons.images}
                color={GlobalStyles.colors.inkMuted}
                onPress={() => setShowMedia(true)}
                size={20}
                containerStyle={styles.icon}
              />
            )}
            <IconButton
              icon={Icons.edit}
              color={GlobalStyles.colors.inkMuted}
              onPress={handleEdit}
              requiresConnection
              size={20}
              containerStyle={styles.icon}
            />
          </View>
          <View style={styles.summary}>
            <View style={styles.summaryChip}>
              <Ionicons
                name={Icons.currency}
                size={14}
                color={
                  stage.costs.money_exceeded
                    ? GlobalStyles.colors.danger
                    : GlobalStyles.colors.inkMuted
                }
              />
              <Text
                style={[
                  styles.summaryText,
                  stage.costs.money_exceeded && styles.summaryDanger,
                ]}
              >
                {moneyPlanned} / {moneyAvailable}
              </Text>
            </View>
            {stage.accommodation?.place && (
              <View style={styles.summaryChip}>
                <Ionicons
                  name={Icons.place}
                  size={14}
                  color={GlobalStyles.colors.inkMuted}
                />
                <Text style={styles.summaryText} numberOfLines={1}>
                  {stage.accommodation.place}
                </Text>
              </View>
            )}
            {transportations.map((transportation) => {
              const IconComponent = getTransportIcon(transportation.type);
              const transportDuration = formatDuration(
                transportation.start_time,
                transportation.start_time_offset,
                transportation.arrival_time,
                transportation.arrival_time_offset,
              );
              return (
                <View style={styles.summaryChip} key={transportation.id}>
                  <IconComponent
                    width={14}
                    height={14}
                    fill={GlobalStyles.colors.inkMuted}
                  />
                  <Text style={styles.summaryText}>{transportDuration}</Text>
                </View>
              );
            })}
          </View>
          <CustomProgressBar
            startDate={stage.scheduled_start_time}
            endDate={stage.scheduled_end_time}
            colorScheme={ColorScheme.primary}
            style={styles.progress}
          />
        </Animated.View>
      </View>
    </>
  );
};

const DOT_SIZE = 28;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingHorizontal: 16,
  },
  rail: {
    width: DOT_SIZE,
    alignItems: 'center',
    marginRight: 12,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    marginTop: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: GlobalStyles.colors.line,
    backgroundColor: GlobalStyles.colors.surface,
  },
  dotCurrent: {
    borderColor: GlobalStyles.colors.primary,
    backgroundColor: GlobalStyles.colors.primary,
  },
  dotOver: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  dotText: {
    fontSize: 13,
    fontWeight: '800',
    color: GlobalStyles.colors.ink,
  },
  dotTextCurrent: {
    color: GlobalStyles.colors.onPrimary,
  },
  line: {
    flex: 1,
    width: 2,
    marginTop: 4,
    marginBottom: -16,
    backgroundColor: GlobalStyles.colors.line,
  },
  card: {
    flex: 1,
    marginBottom: 12,
    padding: 16,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  cardOver: {
    opacity: 0.65,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  headerText: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: GlobalStyles.radius.pill,
    overflow: 'hidden',
    color: GlobalStyles.colors.accentText,
    backgroundColor: GlobalStyles.colors.accentSoft,
  },
  toolbar: {
    flexDirection: 'row',
    marginTop: 8,
    marginLeft: -6,
  },
  icon: {
    padding: 6,
    marginHorizontal: 0,
    marginVertical: 0,
  },
  summary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  summaryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: GlobalStyles.radius.pill,
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  summaryDanger: {
    color: GlobalStyles.colors.danger,
    fontWeight: '700',
  },
  summaryText: {
    fontSize: 12,
    fontWeight: '500',
    color: GlobalStyles.colors.ink,
    flexShrink: 1,
  },
  progress: {
    width: '100%',
    marginTop: 14,
    marginBottom: 0,
  },
});

export default StageListElement;
