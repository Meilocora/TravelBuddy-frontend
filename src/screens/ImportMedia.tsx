import { ReactElement, useContext, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import Button from '../components/UI/Button';
import ImportMediaItem, {
  ImportItemStatus,
} from '../components/Images/GalleryPicker/ImportMediaItem';
import { ButtonMode, ColorScheme, StackParamList } from '../models';
import { GlobalStyles } from '../constants/styles';
import { StagesContext } from '../store/stages-context';
import { PlaceContext } from '../store/place-context';
import { UserContext } from '../store/user-context';
import { loadImportItems } from '../utils/gallery';
import {
  ImportItem,
  suggestStageAndPlace,
  toMediumFormValues,
} from '../utils/galleryImport';
import { addMedium } from '../utils/http/media';

interface ImportMediaProps {
  navigation: NativeStackNavigationProp<StackParamList, 'ImportMedia'>;
  route: RouteProp<StackParamList, 'ImportMedia'>;
}

const PENDING: ImportItemStatus = { state: 'pending' };

/**
 * Review list for several media picked from the gallery: date, position,
 * stage and place are filled in automatically and can be changed per
 * medium before all of them are saved.
 */
const ImportMedia: React.FC<ImportMediaProps> = ({
  navigation,
  route,
}): ReactElement => {
  const stagesCtx = useContext(StagesContext);
  const placesCtx = useContext(PlaceContext);
  const userCtx = useContext(UserContext);
  const insets = useSafeAreaInsets();

  const [items, setItems] = useState<ImportItem[] | undefined>();
  const [statuses, setStatuses] = useState<Record<string, ImportItemStatus>>(
    {},
  );
  const [expandedId, setExpandedId] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const loaded = await loadImportItems(route.params.assets);
      if (cancelled) return;
      setItems(
        loaded.map((item) =>
          suggestStageAndPlace(
            item,
            stagesCtx.findStageByDate,
            placesCtx.findNearestPlace,
          ),
        ),
      );
    })();
    return () => {
      cancelled = true;
    };
    // Runs once: the picked assets do not change while this screen is open.
  }, []);

  useEffect(() => {
    navigation.setOptions({
      title: items ? `Import ${items.length} media` : 'Import media',
    });
  }, [navigation, items?.length]);

  function updateItem(updated: ImportItem) {
    setItems((current) =>
      current?.map((item) =>
        item.assetId === updated.assetId ? updated : item,
      ),
    );
  }

  function removeItem(assetId: string) {
    setItems((current) => current?.filter((item) => item.assetId !== assetId));
  }

  function setStatus(assetId: string, status: ImportItemStatus) {
    setStatuses((current) => ({ ...current, [assetId]: status }));
  }

  async function handleSaveAll() {
    if (!items || items.length === 0) return;
    setIsSaving(true);
    setExpandedId(undefined);

    let saved = savedCount;
    const failed: ImportItem[] = [];
    // One after another: uploads of several videos at once would compete
    // for the connection and make a failure harder to attribute.
    for (const item of items) {
      setStatus(item.assetId, { state: 'saving' });
      let error: string | undefined;
      try {
        const response = await addMedium(
          userCtx.userId!,
          toMediumFormValues(item, userCtx.storageMode),
          true,
        );
        if (response.status.toString()[0] !== '2') {
          error = response.error ?? 'Could not add medium!';
        }
      } catch {
        error = 'Could not add medium!';
      }

      if (error) {
        failed.push(item);
        setStatus(item.assetId, { state: 'failed', error });
      } else {
        saved += 1;
        setSavedCount(saved);
        removeItem(item.assetId);
      }
    }

    setIsSaving(false);
    if (failed.length === 0) {
      navigation.popTo('BottomTabsNavigator', {
        screen: 'Gallery',
        params: {
          popupText: `${saved} ${saved === 1 ? 'medium' : 'media'} added!`,
          refresh: true,
        },
      });
    }
  }

  function handleCancel() {
    navigation.popTo('BottomTabsNavigator', {
      screen: 'Gallery',
      params: savedCount > 0 ? { refresh: true } : undefined,
    });
  }

  if (!items) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size='large' color={GlobalStyles.colors.primary} />
        <Text style={styles.hint}>Reading date and location…</Text>
      </View>
    );
  }

  const failedCount = items.filter(
    (item) => statuses[item.assetId]?.state === 'failed',
  ).length;

  return (
    <View style={styles.root}>
      {(savedCount > 0 || failedCount > 0) && !isSaving && (
        <Text style={styles.summary}>
          {savedCount} saved, {failedCount} failed. Try again or remove the
          failed media.
        </Text>
      )}
      <FlatList
        data={items}
        keyExtractor={(item) => item.assetId}
        renderItem={({ item }) => (
          <ImportMediaItem
            item={item}
            status={statuses[item.assetId] ?? PENDING}
            expanded={expandedId === item.assetId}
            disabled={isSaving}
            onToggleExpanded={() =>
              setExpandedId((current) =>
                current === item.assetId ? undefined : item.assetId,
              )
            }
            onChange={updateItem}
            onRemove={() => removeItem(item.assetId)}
          />
        )}
        keyboardShouldPersistTaps='handled'
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.hint}>No media left to import.</Text>
        }
      />
      <View style={styles.footer}>
        {!isSaving && (
          <Button
            colorScheme={ColorScheme.neutral}
            mode={ButtonMode.flat}
            onPress={handleCancel}
          >
            Cancel
          </Button>
        )}
        <Button
          colorScheme={ColorScheme.primary}
          onPress={handleSaveAll}
          disabled={isSaving || items.length === 0}
          requiresConnection
        >
          {isSaving
            ? `Saving ${savedCount + 1}…`
            : failedCount > 0
              ? `Retry ${items.length}`
              : `Save all (${items.length})`}
        </Button>
      </View>
      <Text style={[styles.note, { paddingBottom: 12 + insets.bottom }]}>
        Media will be saved{' '}
        {userCtx.storageMode === 'local' ? 'locally' : 'on cloud'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  list: {
    paddingVertical: 8,
  },
  hint: {
    textAlign: 'center',
    color: GlobalStyles.colors.inkMuted,
    padding: 16,
  },
  summary: {
    margin: 12,
    padding: 10,
    borderRadius: 12,
    backgroundColor: GlobalStyles.colors.dangerSoft,
    color: GlobalStyles.colors.dangerDark,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: GlobalStyles.colors.line,
  },
  note: {
    textAlign: 'center',
    fontStyle: 'italic',
    color: GlobalStyles.colors.inkMuted,
  },
});

export default ImportMedia;
