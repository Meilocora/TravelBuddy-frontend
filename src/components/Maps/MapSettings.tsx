import { ReactElement } from 'react';
import { Dimensions, Pressable, StyleSheet, View, Text } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  SlideInUp,
  SlideOutUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { GlobalStyles } from '../../constants/styles';
import { Ionicons } from '@expo/vector-icons';
import { Icons, MapType } from '../../models';
import SettingItem from './SettingItem';
import { MapViewDirectionsMode } from 'react-native-maps-directions';

interface MapSettingsProps {
  onClose: () => void;
  setMode: (mode: MapViewDirectionsMode) => void;
  mode: MapViewDirectionsMode;
  setMapType: (newType: MapType) => void;
  mapType: MapType;
  toggleShowPastLocations?: () => void;
  showPastLocations?: boolean;
  toggleShowAllPlaces?: () => void;
  showAllPlaces?: boolean;
  toggleShowMedia?: () => void;
  showMedia?: boolean;
}

interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: Icons;
}

const DIRECTION_OPTIONS: SegmentOption<MapViewDirectionsMode>[] = [
  { value: 'WALKING', label: 'Walk', icon: Icons.walk },
  { value: 'BICYCLING', label: 'Bike', icon: Icons.bicycle },
  { value: 'DRIVING', label: 'Car', icon: Icons.car },
];

const MAP_TYPE_OPTIONS: SegmentOption<MapType>[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'satellite', label: 'Satellite' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'terrain', label: 'Terrain' },
];

/** Equal-width options in one row; the selected one is raised. */
function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
}): ReactElement {
  return (
    <View style={styles.segmented}>
      {options.map((option) => {
        const isActive = option.value === value;
        const color = isActive
          ? GlobalStyles.colors.primaryText
          : GlobalStyles.colors.inkMuted;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole='button'
            accessibilityState={{ selected: isActive }}
            style={[styles.segment, isActive && styles.segmentActive]}
          >
            {option.icon && (
              <Ionicons name={option.icon} size={18} color={color} />
            )}
            <Text
              style={[styles.segmentText, { color }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const MapSettings: React.FC<MapSettingsProps> = ({
  onClose,
  setMode,
  mode,
  setMapType,
  mapType,
  toggleShowPastLocations,
  showPastLocations,
  toggleShowAllPlaces,
  showAllPlaces,
  toggleShowMedia,
  showMedia,
}): ReactElement => {
  // Drag-to-dismiss logic
  const translateY = useSharedValue(0);
  const isDismissing = useSharedValue(false); // Guard: verhindert mehrfaches Dismiss

  const windowHeight = Dimensions.get('window').height;

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      // nur wenn noch nicht im Dismiss- Ablauf
      if (!isDismissing.value && event.translationY < 0) {
        translateY.value = event.translationY;
      }
    })
    .onEnd((event) => {
      if (isDismissing.value) return; // bereits unterwegs -> nichts tun

      if (event.translationY < 50) {
        // Starte das Slide-Down bis außerhalb des Screens, dann runOnJS(onCancel)
        isDismissing.value = true;
        translateY.value = withSpring(
          -windowHeight / 2,
          {
            mass: 2,
            damping: 25,
            stiffness: 100,
          },
          (isFinished) => {
            if (isFinished) {
              runOnJS(onClose)(); // Aufruf im JS-Thread nachdem Animation fertig ist
            }
          }
        );
      } else {
        // Zurückfederung nach oben
        translateY.value = withSpring(0, {
          mass: 2,
          damping: 25,
          stiffness: 100,
        });
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View
        entering={SlideInUp}
        exiting={SlideOutUp}
        style={[styles.container, animatedStyle]}
      >
        <Text style={styles.label}>Directions</Text>
        <Segmented
          options={DIRECTION_OPTIONS}
          value={mode}
          onChange={setMode}
        />
        {(typeof showPastLocations === 'boolean' ||
          typeof showAllPlaces === 'boolean' ||
          typeof showMedia === 'boolean') && (
          <View style={styles.toggles}>
            {typeof showPastLocations === 'boolean' && (
              <SettingItem
                onPress={toggleShowPastLocations!}
                state={showPastLocations}
              >
                Show past locations
              </SettingItem>
            )}
            {typeof showAllPlaces === 'boolean' && (
              <SettingItem onPress={toggleShowAllPlaces!} state={showAllPlaces}>
                Show all places of country
              </SettingItem>
            )}
            {typeof showMedia === 'boolean' && (
              <SettingItem onPress={toggleShowMedia!} state={showMedia}>
                Show media
              </SettingItem>
            )}
          </View>
        )}
        <Text style={styles.label}>Map type</Text>
        <Segmented
          options={MAP_TYPE_OPTIONS}
          value={mapType}
          onChange={setMapType}
        />
        {/* Grip: swipe the panel up to close it */}
        <View style={styles.handle} />
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 3,
    width: '100%',
    backgroundColor: GlobalStyles.colors.surface,
    paddingTop: 8,
    paddingBottom: 12,
    paddingHorizontal: 20,
    borderBottomLeftRadius: GlobalStyles.radius.lg,
    borderBottomRightRadius: GlobalStyles.radius.lg,
    ...GlobalStyles.shadow.raised,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    marginTop: 12,
    backgroundColor: GlobalStyles.colors.line,
  },
  label: {
    marginTop: 8,
    marginBottom: 6,
    color: GlobalStyles.colors.inkMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: GlobalStyles.colors.surfaceMuted,
    borderRadius: GlobalStyles.radius.md,
    padding: 3,
    gap: 3,
  },
  segment: {
    flex: 1,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 4,
    borderRadius: GlobalStyles.radius.sm + 1,
  },
  segmentActive: {
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
  },
  toggles: {
    marginTop: 6,
  },
});

export default MapSettings;
