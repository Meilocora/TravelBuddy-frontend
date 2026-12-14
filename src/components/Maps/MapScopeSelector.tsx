import React, { ReactElement, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import OutsidePressHandler from 'react-native-outside-press';

import { Journey, MapType } from '../../models';
import { GlobalStyles } from '../../constants/styles';
import { Motion } from '../../constants/motion';

export interface StageData {
  stageType: 'Journey' | 'Stage';
  id: number;
  name: string;
}

interface MapScopeSelectorProps {
  onChangeMapScope: (mapScope: StageData) => void;
  journey: Journey;
  value: StageData;
  mapType: MapType;
}

const MapScopeSelector: React.FC<MapScopeSelectorProps> = ({
  onChangeMapScope,
  journey,
  value,
  mapType,
}): ReactElement => {
  const [openSelection, setOpenSelection] = useState(false);

  const selectedStageName =
    value.stageType === 'Stage' ? value.name : 'All stages';

  // Stages of the journey in their order, without the shown one
  const selectableStages: StageData[] = (journey?.stages ?? [])
    .filter((stage) => !(value.stageType === 'Stage' && stage.id === value.id))
    .map((stage) => ({
      stageType: 'Stage',
      id: stage.id,
      name: `${stage.position}. ${stage.title}`,
    }));

  function handleOpenModal() {
    setOpenSelection(selectableStages.length > 0);
  }

  function handlePressListElement(item: StageData) {
    setOpenSelection(false);
    const stage = journey.stages?.find((stage) => stage.id === item.id);
    onChangeMapScope({
      stageType: 'Stage',
      id: item.id,
      name: stage?.title ?? item.name,
    });
  }

  function handlePressClear() {
    onChangeMapScope({
      id: journey.id,
      name: journey.name,
      stageType: 'Journey',
    });
    setOpenSelection(false);
  }

  function handlePressOutside() {
    setOpenSelection(false);
  }

  const canSelect = selectableStages.length > 0;

  return (
    <View style={styles.root} pointerEvents='box-none'>
      <View style={styles.row}>
        <View style={styles.element}>
          <Text style={styles.label}>Journey</Text>
          <Text style={styles.value} numberOfLines={1}>
            {journey.name}
          </Text>
        </View>
        <Pressable
          onPress={handleOpenModal}
          disabled={!canSelect}
          accessibilityRole='button'
          accessibilityState={{ expanded: openSelection }}
          style={[styles.element, openSelection && styles.elementActive]}
        >
          <Text style={styles.label}>Stage</Text>
          <View style={styles.valueRow}>
            <Text style={[styles.value, styles.valueFlexible]} numberOfLines={1}>
              {selectedStageName}
            </Text>
            {canSelect && (
              <Ionicons
                name={openSelection ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={GlobalStyles.colors.inkMuted}
              />
            )}
          </View>
        </Pressable>
      </View>
      {openSelection && (
        <OutsidePressHandler onOutsidePress={handlePressOutside}>
          <Animated.View
            entering={FadeInDown.duration(Motion.duration.fast)}
            style={styles.listContainer}
          >
            <ScrollView style={styles.list}>
              {selectableStages.map((item: StageData) => (
                <Pressable
                  key={item.id}
                  onPress={() => handlePressListElement(item)}
                  style={({ pressed }) => [
                    styles.listItem,
                    pressed && styles.listItemPressed,
                  ]}
                >
                  <Text style={styles.listItemText} numberOfLines={1}>
                    {item.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            {value.stageType === 'Stage' && (
              <Pressable onPress={handlePressClear} style={styles.clear}>
                <Text style={styles.clearText}>Show all stages</Text>
              </Pressable>
            )}
          </Animated.View>
        </OutsidePressHandler>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 10,
    left: 12,
    right: 12,
    zIndex: 2,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  element: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    ...GlobalStyles.shadow.card,
  },
  elementActive: {
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: GlobalStyles.colors.inkMuted,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    maxWidth: '100%',
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    color: GlobalStyles.colors.ink,
  },
  valueFlexible: {
    flexShrink: 1,
  },
  listContainer: {
    alignSelf: 'flex-end',
    width: '50%',
    marginTop: 6,
    maxHeight: 260,
    overflow: 'hidden',
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.raised,
  },
  list: {
    flexGrow: 0,
  },
  listItem: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  listItemPressed: {
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  listItemText: {
    fontSize: 14,
    color: GlobalStyles.colors.ink,
  },
  clear: {
    paddingVertical: 10,
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: GlobalStyles.colors.line,
  },
  clearText: {
    fontSize: 14,
    fontWeight: '600',
    color: GlobalStyles.colors.primary,
  },
});

export default MapScopeSelector;
