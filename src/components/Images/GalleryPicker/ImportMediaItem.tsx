import { ReactElement, useContext } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import IconButton from '../../UI/IconButton';
import Input from '../../UI/form/Input';
import LocationPicker from '../../UI/form/LocationPicker';
import ExpoDateTimePicker from '../../UI/form/ExpoDateTimePicker';
import StageSelector from '../ManageMedia/StageSelector';
import PlaceToVisitSelector from '../ManageMedia/PlaceToVisitSelector';
import { FormLimits, Icons, MapLocation } from '../../../models';
import { GlobalStyles } from '../../../constants/styles';
import { StagesContext } from '../../../store/stages-context';
import { PlaceContext } from '../../../store/place-context';
import { formatDateTime, parseDateAndTime } from '../../../utils/formatting';
import {
  ImportItem,
  isUsableLocation,
  LocationSource,
  MissingLocationReason,
} from '../../../utils/galleryImport';

export type ImportItemStatus =
  | { state: 'pending' }
  | { state: 'saving' }
  | { state: 'failed'; error: string };

const LOCATION_LABELS: Record<LocationSource, string> = {
  gps: 'Location from the photo',
  estimated: 'Location estimated from a photo taken nearby',
  manual: 'Location set on the map',
  none: 'No location',
};

const MISSING_LOCATION_LABELS: Record<MissingLocationReason, string> = {
  'no-gps': 'No location: the photo has no GPS data',
  'no-permission': 'No location: access to photo locations is not allowed',
  unreadable: 'No location: the photo could not be read',
  video: 'No location: Android has none for videos',
};

interface ImportMediaItemProps {
  item: ImportItem;
  status: ImportItemStatus;
  expanded: boolean;
  disabled: boolean;
  onToggleExpanded: () => void;
  onChange: (item: ImportItem) => void;
  onRemove: () => void;
}

const ImportMediaItem: React.FC<ImportMediaItemProps> = ({
  item,
  status,
  expanded,
  disabled,
  onToggleExpanded,
  onChange,
  onRemove,
}): ReactElement => {
  const stagesCtx = useContext(StagesContext);
  const placesCtx = useContext(PlaceContext);

  const stage =
    item.stageId !== undefined ? stagesCtx.findStage(item.stageId) : undefined;
  const place = placesCtx.placesToVisit.find(
    (p) => p.id === item.placeToVisitId,
  );
  const hasLocation = isUsableLocation(item.latitude, item.longitude);

  function handleChangeDate(_identifier: string, value: string) {
    const timestamp = parseDateAndTime(value);
    onChange({
      ...item,
      timestamp,
      stageId: stagesCtx.findStageByDate(timestamp)?.id ?? item.stageId,
    });
  }

  function handlePickLocation(location: MapLocation) {
    if (location.lat === undefined || location.lng === undefined) {
      onChange({
        ...item,
        latitude: undefined,
        longitude: undefined,
        locationSource: 'none',
      });
      return;
    }
    onChange({
      ...item,
      latitude: location.lat,
      longitude: location.lng,
      locationSource: 'manual',
      placeToVisitId:
        item.placeToVisitId ??
        placesCtx.findNearestPlace({
          latitude: location.lat,
          longitude: location.lng,
        })?.id,
    });
  }

  return (
    <View style={styles.card}>
      <Pressable
        style={styles.row}
        onPress={onToggleExpanded}
        accessibilityRole='button'
        accessibilityState={{ expanded }}
      >
        <View>
          <Image source={{ uri: item.uri }} style={styles.thumbnail} />
          {item.mediumType === 'video' && (
            <View style={styles.videoBadge}>
              <Ionicons name={Icons.videocam} size={12} color='white' />
            </View>
          )}
        </View>
        <View style={styles.details}>
          <Text style={styles.date}>{formatDateTime(item.timestamp)}</Text>
          <View style={styles.locationRow}>
            <Ionicons
              name={hasLocation ? Icons.location : Icons.placesToVisit}
              size={14}
              color={
                item.locationSource === 'estimated'
                  ? GlobalStyles.colors.accent
                  : hasLocation
                    ? GlobalStyles.colors.primary
                    : GlobalStyles.colors.inkMuted
              }
            />
            <Text style={styles.meta} numberOfLines={1}>
              {item.locationSource === 'none' && item.missingLocationReason
                ? MISSING_LOCATION_LABELS[item.missingLocationReason]
                : LOCATION_LABELS[item.locationSource]}
            </Text>
          </View>
          <Text style={styles.meta} numberOfLines={1}>
            {stage ? stage.title : 'No stage'}
            {place ? ` · ${place.name}` : ''}
          </Text>
          {status.state === 'failed' && (
            <Text style={styles.error}>{status.error}</Text>
          )}
        </View>
        {status.state === 'saving' ? (
          <ActivityIndicator color={GlobalStyles.colors.primary} />
        ) : (
          <View style={styles.actions}>
            <IconButton
              icon={item.favorite ? Icons.heartFilled : Icons.heartOutline}
              color={GlobalStyles.colors.favorite}
              onPress={() => onChange({ ...item, favorite: !item.favorite })}
              disabled={disabled}
            />
            <IconButton
              icon={Icons.close}
              color={GlobalStyles.colors.inkMuted}
              onPress={onRemove}
              disabled={disabled}
            />
          </View>
        )}
      </Pressable>
      {expanded && (
        <View style={styles.editor}>
          <View style={styles.formRow}>
            <StageSelector
              defaultValue={item.stageId}
              errors={[]}
              invalid={false}
              onChangeStage={(stageId) => onChange({ ...item, stageId })}
              disabled={disabled}
            />
            <PlaceToVisitSelector
              defaultValue={item.placeToVisitId}
              errors={[]}
              invalid={false}
              onChangePlace={(placeToVisitId) =>
                onChange({ ...item, placeToVisitId })
              }
              autoSuggestion={false}
              disabled={disabled}
            />
          </View>
          <View style={styles.formRow}>
            <ExpoDateTimePicker
              handleChange={handleChangeDate}
              inputIdentifier='timestamp'
              invalid={false}
              errors={[]}
              value={formatDateTime(item.timestamp)}
              label='Timestamp'
              disabled={disabled}
            />
            <LocationPicker
              onPickLocation={handlePickLocation}
              onPressMarker={handlePickLocation}
              isMediumLocation
              pickedLocation={
                hasLocation
                  ? {
                      lat: item.latitude!,
                      lng: item.longitude!,
                      title: 'Medium Location',
                    }
                  : undefined
              }
              disabled={disabled}
            />
          </View>
          <Input
            label='Description'
            maxLength={FormLimits.mediumDescription}
            invalid={false}
            errors={[]}
            textInputConfig={{
              multiline: true,
              value: item.description,
              onChangeText: (description: string) =>
                onChange({ ...item, description }),
              editable: !disabled,
            }}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 12,
    marginVertical: 5,
    borderRadius: 16,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    gap: 10,
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: 10,
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  videoBadge: {
    position: 'absolute',
    left: 4,
    bottom: 4,
    padding: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  details: {
    flex: 1,
    gap: 2,
  },
  date: {
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  meta: {
    flexShrink: 1,
    fontSize: 12,
    color: GlobalStyles.colors.inkMuted,
  },
  error: {
    fontSize: 12,
    color: GlobalStyles.colors.danger,
  },
  actions: {
    flexDirection: 'row',
  },
  editor: {
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'stretch',
  },
});

export default ImportMediaItem;
