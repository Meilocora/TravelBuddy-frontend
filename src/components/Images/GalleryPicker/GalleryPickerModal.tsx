import { ReactElement, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import Button from '../../UI/Button';
import IconButton from '../../UI/IconButton';
import { ColorScheme, Icons } from '../../../models';
import { GlobalStyles } from '../../../constants/styles';
import {
  changeLimitedSelection,
  ensureMediaLocationAccess,
  GalleryAccess,
  GalleryAsset,
  loadGalleryPage,
  openAppSettings,
  requestGalleryAccess,
} from '../../../utils/gallery';
import { MAX_IMPORT_SELECTION } from '../../../utils/galleryImport';

const COLUMNS = 4;

interface GalleryPickerModalProps {
  visible: boolean;
  onClose: () => void;
  /** Called with the picked assets in the order they were tapped. */
  onConfirm: (assets: GalleryAsset[]) => void;
  maxSelection?: number;
}

function formatVideoLength(seconds: number) {
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  return `${minutes}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * The device gallery as a grid with multiple selection. Unlike the system
 * photo picker it reads assets through the media library, which keeps the
 * photos' GPS data (the Android photo picker always removes it).
 */
const GalleryPickerModal: React.FC<GalleryPickerModalProps> = ({
  visible,
  onClose,
  onConfirm,
  maxSelection = MAX_IMPORT_SELECTION,
}): ReactElement => {
  const { width } = useWindowDimensions();
  const tileSize = width / COLUMNS;

  const [access, setAccess] = useState<GalleryAccess | undefined>();
  const [locationAllowed, setLocationAllowed] = useState(true);
  const [assets, setAssets] = useState<GalleryAsset[]>([]);
  const [endCursor, setEndCursor] = useState<string | undefined>();
  const [hasNextPage, setHasNextPage] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [selected, setSelected] = useState<GalleryAsset[]>([]);

  const loadFirstPage = useCallback(async () => {
    setIsLoading(true);
    const page = await loadGalleryPage();
    setAssets(page.assets);
    setEndCursor(page.endCursor);
    setHasNextPage(page.hasNextPage);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!visible) return;
    setSelected([]);
    (async () => {
      const result = await requestGalleryAccess();
      setAccess(result);
      if (result === 'denied') return;
      setLocationAllowed(await ensureMediaLocationAccess());
      await loadFirstPage();
    })();
  }, [visible, loadFirstPage]);

  async function loadNextPage() {
    if (isLoading || !hasNextPage) return;
    setIsLoading(true);
    const page = await loadGalleryPage(endCursor);
    setAssets((current) => [...current, ...page.assets]);
    setEndCursor(page.endCursor);
    setHasNextPage(page.hasNextPage);
    setIsLoading(false);
  }

  async function handleChangeSelection() {
    await changeLimitedSelection();
    await loadFirstPage();
  }

  function toggle(asset: GalleryAsset) {
    setSelected((current) => {
      if (current.some((a) => a.id === asset.id)) {
        return current.filter((a) => a.id !== asset.id);
      }
      if (current.length >= maxSelection) return current;
      return [...current, asset];
    });
  }

  function renderTile({ item }: { item: GalleryAsset }) {
    const position = selected.findIndex((a) => a.id === item.id);
    const isSelected = position >= 0;
    const isFull = !isSelected && selected.length >= maxSelection;
    return (
      <Pressable
        onPress={() => toggle(item)}
        disabled={isFull}
        accessibilityRole='checkbox'
        accessibilityState={{ checked: isSelected, disabled: isFull }}
        accessibilityLabel={item.mediaType === 'video' ? 'Video' : 'Photo'}
        style={{ width: tileSize, height: tileSize, padding: 1 }}
      >
        {/* Android renders a frame for local video files as well. */}
        <Image
          source={{ uri: item.uri }}
          style={[styles.image, isFull && styles.dimmed]}
        />
        {item.mediaType === 'video' && (
          <View style={styles.videoBadge}>
            <Ionicons name={Icons.play} size={10} color='white' />
            <Text style={styles.videoText}>
              {formatVideoLength(item.duration)}
            </Text>
          </View>
        )}
        <View style={[styles.marker, isSelected && styles.markerSelected]}>
          {isSelected && <Text style={styles.markerText}>{position + 1}</Text>}
        </View>
      </Pressable>
    );
  }

  let content: ReactElement;
  if (access === 'denied') {
    content = (
      <View style={styles.centered}>
        <Text style={styles.info}>
          TravelBuddy needs access to your photos and videos to import them. You
          can allow it in the system settings.
        </Text>
      </View>
    );
  } else if (!access || (isLoading && assets.length === 0)) {
    content = (
      <View style={styles.centered}>
        <ActivityIndicator size='large' color={GlobalStyles.colors.primary} />
      </View>
    );
  } else {
    content = (
      <FlatList
        data={assets}
        keyExtractor={(item) => item.id}
        numColumns={COLUMNS}
        renderItem={renderTile}
        extraData={selected}
        onEndReached={loadNextPage}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          <Text style={styles.info}>No photos or videos found.</Text>
        }
        ListFooterComponent={
          isLoading ? (
            <ActivityIndicator color={GlobalStyles.colors.primary} />
          ) : undefined
        }
      />
    );
  }

  return (
    <Modal visible={visible} animationType='slide' onRequestClose={onClose}>
      <SafeAreaView style={styles.root}>
        <View style={styles.header}>
          <IconButton
            icon={Icons.close}
            onPress={onClose}
            color={GlobalStyles.colors.ink}
          />
          <Text style={styles.title}>Select media</Text>
          <Text style={styles.count}>
            {selected.length}/{maxSelection}
          </Text>
        </View>
        {access !== 'denied' && !locationAllowed && (
          <View style={styles.limited}>
            <Text style={styles.limitedText}>
              Photo locations are blocked, so media are imported without them.
              Allow access to media locations in the app settings.
            </Text>
            <Button
              colorScheme={ColorScheme.neutral}
              onPress={openAppSettings}
              textStyle={styles.limitedButton}
            >
              Settings
            </Button>
          </View>
        )}
        {access === 'limited' && (
          <View style={styles.limited}>
            <Text style={styles.limitedText}>
              Only the photos you allowed are shown.
            </Text>
            <Button
              colorScheme={ColorScheme.neutral}
              onPress={handleChangeSelection}
              textStyle={styles.limitedButton}
            >
              Change
            </Button>
          </View>
        )}
        {content}
        <View style={styles.footer}>
          <Button
            colorScheme={ColorScheme.primary}
            onPress={() => onConfirm(selected)}
            disabled={selected.length === 0}
          >
            {selected.length > 1 ? `Add ${selected.length} media` : 'Add'}
          </Button>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: GlobalStyles.colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  count: {
    minWidth: 48,
    textAlign: 'right',
    marginRight: 8,
    color: GlobalStyles.colors.inkMuted,
  },
  limited: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: GlobalStyles.colors.accentSoft,
  },
  limitedText: {
    flex: 1,
    color: GlobalStyles.colors.accentText,
  },
  limitedButton: {
    fontSize: 13,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  info: {
    textAlign: 'center',
    color: GlobalStyles.colors.inkMuted,
    padding: 24,
  },
  image: {
    flex: 1,
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  dimmed: {
    opacity: 0.4,
  },
  videoBadge: {
    position: 'absolute',
    left: 4,
    bottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  videoText: {
    color: 'white',
    fontSize: 11,
  },
  marker: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'white',
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerSelected: {
    backgroundColor: GlobalStyles.colors.primary,
  },
  markerText: {
    color: GlobalStyles.colors.onPrimary,
    fontWeight: '700',
    fontSize: 12,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: GlobalStyles.colors.line,
  },
});

export default GalleryPickerModal;
