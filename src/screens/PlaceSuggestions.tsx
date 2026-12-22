import { ReactElement, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import Button from '../components/UI/Button';
import IconButton from '../components/UI/IconButton';
import PressableScale from '../components/UI/PressableScale';
import AiModelPicker from '../components/UI/AiModelPicker';
import { modelName, useAiModel } from '../hooks/useAiModel';
import {
  ButtonMode,
  ColorScheme,
  Icons,
  PlaceSuggestion,
  StackParamList,
} from '../models';
import { GlobalStyles } from '../constants/styles';
import { CustomCountryContext } from '../store/custom-country-context';
import { PlaceContext } from '../store/place-context';
import { useAppData } from '../hooks/useAppData';
import {
  createPlace,
  fetchPlaceSuggestions,
} from '../utils/http/place_to_visit';
import {
  formatCost,
  MAX_WISHES_LENGTH,
  suggestionKey,
  toMapLocation,
  toPlaceFormValues,
} from '../utils/placeSuggestions';

interface PlaceSuggestionsProps {
  navigation: NativeStackNavigationProp<StackParamList, 'PlaceSuggestions'>;
  route: RouteProp<StackParamList, 'PlaceSuggestions'>;
}

type Phase = 'ask' | 'loading' | 'review';

const OSM_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright';

/**
 * AI suggestions for places in a country: the user may describe what they
 * like, Claude picks places and checks each one in OpenStreetMap, and the
 * user ticks the ones to keep. Only the ticked places are saved, like manually added ones.
 */
const PlaceSuggestions: React.FC<PlaceSuggestionsProps> = ({
  navigation,
  route,
}): ReactElement => {
  const { countryId } = route.params;
  const countryCtx = useContext(CustomCountryContext);
  const placesCtx = useContext(PlaceContext);
  const { fetchStageCountryPlaceAndMediaData } = useAppData();
  const insets = useSafeAreaInsets();
  const modelChoice = useAiModel('place_suggestions');

  const countryName =
    countryCtx.customCountries.find((country) => country.id === countryId)
      ?.name ?? 'this country';

  const [phase, setPhase] = useState<Phase>('ask');
  const [wishes, setWishes] = useState('');
  const [error, setError] = useState<string | undefined>();
  // What the last search cost in US dollars, also when it failed
  const [cost, setCost] = useState<number | undefined>();
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [failed, setFailed] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(0);

  // The research can outlast the screen; its result is then dropped.
  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    navigation.setOptions({ title: `Suggestions for ${countryName}` });
  }, [navigation, countryName]);

  async function handleAsk() {
    setPhase('loading');
    setError(undefined);
    setCost(undefined);
    const response = await fetchPlaceSuggestions(
      countryId,
      wishes,
      modelChoice.model,
    );
    if (!isMounted.current) return;

    setCost(response.costUsd);

    if (response.error || !response.suggestions) {
      setError(response.error ?? 'Could not get suggestions!');
      setPhase('ask');
      return;
    }
    setSuggestions(response.suggestions);
    setSelected(new Set(response.suggestions.map(suggestionKey)));
    setFailed({});
    setPhase('review');
  }

  function toggle(key: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  function handleShowOnMap(suggestion: PlaceSuggestion) {
    navigation.navigate('ShowMap', {
      location: toMapLocation(suggestion),
      customCountryIds: [countryId],
    });
  }

  async function handleSave() {
    const chosen = suggestions.filter((suggestion) =>
      selected.has(suggestionKey(suggestion)),
    );
    if (chosen.length === 0) return;
    setIsSaving(true);

    let saved = savedCount;
    const errors: Record<string, string> = {};
    for (const suggestion of chosen) {
      const key = suggestionKey(suggestion);
      const response = await createPlace(
        toPlaceFormValues(suggestion, countryId),
      );
      if (response.place) {
        placesCtx.addPlace(response.place);
        saved += 1;
        setSavedCount(saved);
        setSuggestions((current) =>
          current.filter((item) => suggestionKey(item) !== key),
        );
      } else {
        errors[key] = response.error ?? 'Could not add place!';
      }
    }

    if (saved > 0) {
      fetchStageCountryPlaceAndMediaData();
    }
    if (!isMounted.current) return;
    setIsSaving(false);
    setFailed(errors);
    if (Object.keys(errors).length === 0) {
      navigation.goBack();
    }
  }

  if (phase === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size='large' color={GlobalStyles.colors.primary} />
        <Text style={styles.loadingTitle}>Finding places…</Text>
        <Text style={styles.hint}>
          {modelName(modelChoice)} is choosing places in {countryName} and
          checking each one in OpenStreetMap. This can take up to a minute.
        </Text>
      </View>
    );
  }

  if (phase === 'ask') {
    return (
      <View style={styles.ask}>
        <Ionicons
          name={Icons.sparkles}
          size={40}
          color={GlobalStyles.colors.primary}
        />
        <Text style={styles.askTitle}>Find places in {countryName}</Text>
        <Text style={styles.hint}>
          Claude suggests places worth a visit and leaves out the ones you
          already have. You choose which to keep.
        </Text>
        <TextInput
          value={wishes}
          onChangeText={setWishes}
          placeholder='What do you like? e.g. hiking, street food, temples'
          placeholderTextColor={GlobalStyles.colors.inkMuted}
          accessibilityLabel='Your wishes'
          maxLength={MAX_WISHES_LENGTH}
          multiline
          style={styles.wishes}
        />
        <AiModelPicker
          feature='place_suggestions'
          choice={modelChoice}
          requestName='search'
        />
        {error && <Text style={styles.error}>{error}</Text>}
        {error && cost !== undefined && (
          <Text style={styles.cost}>This attempt cost {formatCost(cost)}.</Text>
        )}
        <Button
          colorScheme={ColorScheme.primary}
          onPress={handleAsk}
          requiresConnection
        >
          {error ? 'Try again' : 'Suggest places'}
        </Button>
      </View>
    );
  }

  const selectedCount = suggestions.filter((suggestion) =>
    selected.has(suggestionKey(suggestion)),
  ).length;
  const failedCount = Object.keys(failed).length;

  return (
    <View style={styles.root}>
      {cost !== undefined && (
        <Text style={styles.costBanner}>
          This search cost {formatCost(cost)}
        </Text>
      )}
      {failedCount > 0 && !isSaving && (
        <Text style={styles.summary}>
          {savedCount} saved, {failedCount} failed. Try again or untick the
          failed places.
        </Text>
      )}
      <FlatList
        data={suggestions}
        keyExtractor={suggestionKey}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const key = suggestionKey(item);
          const isSelected = selected.has(key);
          return (
            <PressableScale
              onPress={() => toggle(key)}
              disabled={isSaving}
              accessibilityRole='checkbox'
              accessibilityState={{ checked: isSelected }}
              accessibilityLabel={item.name}
              style={[styles.row, !isSelected && styles.rowUnselected]}
            >
              <Ionicons
                name={isSelected ? Icons.checkmarkFilled : Icons.circle}
                size={24}
                color={
                  isSelected
                    ? GlobalStyles.colors.primary
                    : GlobalStyles.colors.inkMuted
                }
              />
              <View style={styles.rowText}>
                <Text style={styles.name}>{item.name}</Text>
                {item.description !== '' && (
                  <Text style={styles.description}>{item.description}</Text>
                )}
                {failed[key] && <Text style={styles.error}>{failed[key]}</Text>}
              </View>
              <IconButton
                icon={Icons.map}
                onPress={() => handleShowOnMap(item)}
                size={22}
                color={GlobalStyles.colors.primary}
                containerStyle={styles.rowButton}
              />
              {item.link !== '' && (
                <IconButton
                  icon={Icons.linkOutline}
                  onPress={() => Linking.openURL(item.link)}
                  size={22}
                  color={GlobalStyles.colors.primary}
                  containerStyle={styles.rowButton}
                />
              )}
            </PressableScale>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.hint}>No suggestions left.</Text>
        }
        ListFooterComponent={
          // Required by OpenStreetMap's license wherever its data is shown
          <Text
            style={styles.attribution}
            onPress={() => Linking.openURL(OSM_COPYRIGHT_URL)}
            accessibilityRole='link'
          >
            Places from © OpenStreetMap contributors
          </Text>
        }
      />
      <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
        {!isSaving && (
          <Button
            colorScheme={ColorScheme.neutral}
            mode={ButtonMode.flat}
            onPress={() => setPhase('ask')}
          >
            New suggestions
          </Button>
        )}
        <Button
          colorScheme={ColorScheme.primary}
          onPress={handleSave}
          disabled={isSaving || selectedCount === 0}
          requiresConnection
        >
          {isSaving
            ? 'Saving…'
            : `Add ${selectedCount} ${selectedCount === 1 ? 'place' : 'places'}`}
        </Button>
      </View>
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
    padding: 24,
  },
  loadingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  ask: {
    flex: 1,
    alignItems: 'center',
    gap: 14,
    padding: 24,
  },
  askTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    color: GlobalStyles.colors.ink,
  },
  hint: {
    textAlign: 'center',
    color: GlobalStyles.colors.inkMuted,
  },
  wishes: {
    alignSelf: 'stretch',
    minHeight: 90,
    padding: 12,
    borderWidth: 1,
    borderColor: GlobalStyles.colors.line,
    borderRadius: GlobalStyles.radius.md,
    backgroundColor: GlobalStyles.colors.surface,
    color: GlobalStyles.colors.ink,
    textAlignVertical: 'top',
  },
  error: {
    color: GlobalStyles.colors.dangerDark,
  },
  cost: {
    fontSize: 13,
    color: GlobalStyles.colors.inkMuted,
  },
  attribution: {
    marginTop: 4,
    fontSize: 12,
    textAlign: 'center',
    textDecorationLine: 'underline',
    color: GlobalStyles.colors.inkMuted,
  },
  costBanner: {
    marginHorizontal: 16,
    marginTop: 12,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    color: GlobalStyles.colors.inkMuted,
  },
  summary: {
    margin: 12,
    padding: 10,
    borderRadius: 12,
    backgroundColor: GlobalStyles.colors.dangerSoft,
    color: GlobalStyles.colors.dangerDark,
  },
  list: {
    gap: 10,
    padding: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  rowUnselected: {
    opacity: 0.6,
  },
  rowText: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: GlobalStyles.colors.ink,
  },
  description: {
    fontSize: 13,
    color: GlobalStyles.colors.inkMuted,
  },
  rowButton: {
    marginHorizontal: 0,
    padding: 6,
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
});

export default PlaceSuggestions;
