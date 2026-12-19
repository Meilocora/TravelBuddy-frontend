import React, { ReactElement, useContext, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import {
  ButtonMode,
  ColorScheme,
  FormLimits,
  MapLocation,
  StackParamList,
} from '../../../models';
import Input from '../../UI/form/Input';
import { GlobalStyles } from '../../../constants/styles';
import Button from '../../UI/Button';
import { formatDateTime, parseDateAndTime } from '../../../utils';
import { Medium, MediumFormValues, MediumValues } from '../../../models/media';
import { addMedium, updateMedium } from '../../../utils/http/media';
import LocationPicker from '../../UI/form/LocationPicker';
import ExpoDateTimePicker from '../../UI/form/ExpoDateTimePicker';
import { UserContext } from '../../../store/user-context';
import StageSelector from './StageSelector';
import PlaceToVisitSelector from './PlaceToVisitSelector';
import { StagesContext } from '../../../store/stages-context';
import { LatLng } from 'react-native-maps';
import CustomMediumPicker from '../../UI/form/MediumPicker';
import { PlaceContext } from '../../../store/place-context';
import { suggestPlaceId } from '../../../utils/galleryImport';

type InputValidationResponse = {
  medium?: Medium;
  error?: string;
  status: number;
};

interface MediumFormProps {
  onCancel: () => void;
  onSubmit: (response: InputValidationResponse) => void;
  submitButtonLabel: string;
  defaultValues?: MediumValues;
  isEditing?: boolean;
  editMediumId?: number;
}

const MediumForm: React.FC<MediumFormProps> = ({
  onCancel,
  onSubmit,
  submitButtonLabel,
  defaultValues,
  isEditing,
  editMediumId,
}): ReactElement => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mediumCoords, setMediumCoords] = useState<LatLng | undefined>(
    defaultValues?.latitude && defaultValues?.longitude
      ? { latitude: defaultValues.latitude, longitude: defaultValues.longitude }
      : undefined,
  );
  const [pickedMedium, setPickedMedium] = useState(false);

  const navigation = useNavigation<NativeStackNavigationProp<StackParamList>>();

  const userCtx = useContext(UserContext);
  const stagesCtx = useContext(StagesContext);
  const placesCtx = useContext(PlaceContext);

  const timestamp = defaultValues?.timestamp
    ? defaultValues.timestamp
    : formatDateTime(new Date());

  const [inputs, setInputs] = useState<MediumFormValues>({
    url: { value: defaultValues?.url || '', isValid: true, errors: [] },
    mediumType: defaultValues?.mediumType || 'image',
    duration: {
      value: defaultValues?.duration || undefined,
      isValid: true,
      errors: [],
    },
    favorite: {
      value: defaultValues?.favorite || false,
      isValid: true,
      errors: [],
    },
    latitude: {
      value: defaultValues?.latitude || undefined,
      isValid: true,
      errors: [],
    },
    longitude: {
      value: defaultValues?.longitude || undefined,
      isValid: true,
      errors: [],
    },
    timestamp: {
      value: timestamp,
      isValid: true,
      errors: [],
    },
    stageId: {
      value: defaultValues?.stageId || undefined,
      isValid: true,
      errors: [],
    },
    placeToVisitId: {
      value: defaultValues?.placeToVisitId || undefined,
      isValid: true,
      errors: [],
    },
    description: {
      value: defaultValues?.description || '',
      isValid: true,
      errors: [],
    },
    storageType: userCtx.storageMode,
    assetId: {
      value: defaultValues?.assetId || '',
      isValid: true,
      errors: [],
    },
  });

  useEffect(() => {
    if (!inputs.timestamp.value) return;
    if (inputs.stageId?.value !== undefined) return;
    const currentStage = stagesCtx.findStageByDate(
      parseDateAndTime(inputs.timestamp.value),
    );
    setInputs((prevValues) => ({
      ...prevValues,
      stageId: {
        value: currentStage?.id || undefined,
        isValid: true,
        errors: [],
      },
    }));
  }, [inputs.timestamp.value]);

  function inputChangedHandler(
    inputIdentifier: string,
    enteredValue: string | boolean | number | undefined,
  ): void {
    setInputs((currInputs) => {
      return {
        ...currInputs,
        [inputIdentifier]: { value: enteredValue, isValid: true, errors: [] }, // dynamically use propertynames for objects
      };
    });
  }

  async function validateInputs(): Promise<void> {
    setIsSubmitting(true);
    let response: InputValidationResponse;
    if (isEditing) {
      response = await updateMedium(inputs, editMediumId!);
    } else if (!isEditing && inputs.url.value) {
      response = await addMedium(userCtx.userId!, inputs, pickedMedium);
    }

    const { error, status } = response!;

    if (status.toString()[0] === '2') {
      onSubmit({ status });
    } else if (error) {
      onSubmit({ error, status });
    }
    setIsSubmitting(false);
    return;
  }

  function handleChangeDate(inputIdentifier: string, selectedDate: string) {
    setInputs((prevValues) => ({
      ...prevValues,
      [inputIdentifier]: {
        value: selectedDate,
        isValid: true,
        errors: [],
      },
    }));
  }

  function handlePickLocation(location: MapLocation) {
    setInputs((currInputs) => {
      return {
        ...currInputs,
        latitude: {
          value: location.lat,
          isValid: true,
          errors: [],
        },
        longitude: {
          value: location.lng,
          isValid: true,
          errors: [],
        },
      };
    });
  }

  function handlePickMedium(
    url: string,
    mediumType: 'image' | 'video',
    duration?: number,
    lat?: number,
    lng?: number,
    timestamp?: Date,
    assetId?: string,
  ) {
    // A gallery pick replaces what the form guessed on opening (stage of
    // today, place near the device) with what belongs to the medium, the
    // same way the import review list does. Camera shots keep the old way.
    const fromGallery = assetId !== undefined;
    if (fromGallery) {
      const takenAt = timestamp ?? new Date();
      const valid = <T,>(value: T) => ({ value, isValid: true, errors: [] });
      setInputs((currInputs) => ({
        ...currInputs,
        latitude: valid(lat),
        longitude: valid(lng),
        stageId: valid(stagesCtx.findStageByDate(takenAt)?.id),
        placeToVisitId: valid(
          suggestPlaceId(lat, lng, placesCtx.findNearestPlace),
        ),
      }));
      setMediumCoords(
        lat !== undefined && lng !== undefined
          ? { latitude: lat, longitude: lng }
          : undefined,
      );
    }

    setInputs((currInputs) => {
      return {
        ...currInputs,
        mediumType: mediumType,
        // A gallery pick keeps its asset, so local media point at the
        // original file instead of a copy in the cache.
        assetId: { value: assetId ?? '', isValid: true, errors: [] },
        url: {
          value: url,
          isValid: true,
          errors: [],
        },
        ...(lat !== undefined &&
          lng !== undefined && {
            latitude: {
              value: lat,
              isValid: true,
              errors: [],
            },
            longitude: {
              value: lng,
              isValid: true,
              errors: [],
            },
          }),
        ...(timestamp && {
          timestamp: {
            value: formatDateTime(timestamp),
            isValid: true,
            errors: [],
          },
        }),
        ...(duration && {
          duration: {
            value: duration,
            isValid: true,
            errors: [],
          },
        }),
      };
    });

    if (lat !== undefined && lng !== undefined) {
      setMediumCoords({ latitude: lat, longitude: lng });
    }
  }

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps='handled'
      >
        <CustomMediumPicker
          defaultValue={inputs.url.value}
          defaultMediumType={inputs.mediumType}
          addMedium={handlePickMedium}
          favorite={inputs.favorite.value}
          setFavorite={() =>
            inputChangedHandler('favorite', !inputs.favorite.value)
          }
          editing={!!editMediumId}
          setPickedMedium={setPickedMedium}
          disabled={isSubmitting}
        />
        <View style={styles.formContainer}>
          <View>
            <View style={styles.formRow}>
              <StageSelector
                defaultValue={inputs.stageId?.value}
                errors={[]}
                invalid={true}
                onChangeStage={(stageId) =>
                  inputChangedHandler('stageId', stageId)
                }
                disabled={isSubmitting}
              />
              <PlaceToVisitSelector
                defaultValue={inputs.placeToVisitId?.value}
                errors={[]}
                invalid={true}
                onChangePlace={(placeId) =>
                  inputChangedHandler('placeToVisitId', placeId)
                }
                mediumCoords={mediumCoords}
                useCurrentLocation={!pickedMedium}
                disabled={isSubmitting}
              />
            </View>
            <View style={styles.formRow}>
              <ExpoDateTimePicker
                handleChange={handleChangeDate}
                inputIdentifier='timestamp'
                invalid={!inputs.timestamp.isValid}
                errors={inputs.timestamp.errors}
                value={inputs.timestamp.value?.toString()}
                label='Timestamp'
                disabled={isSubmitting}
              />
              <LocationPicker
                onPickLocation={handlePickLocation}
                isMediumLocation={true}
                onPressMarker={handlePickLocation}
                pickedLocation={
                  inputs.latitude.value && inputs.longitude.value
                    ? {
                        lat: inputs.latitude.value,
                        lng: inputs.longitude.value,
                        title: 'Photo Location',
                      }
                    : undefined
                }
                disabled={isSubmitting}
              />
            </View>
            <View style={styles.formRow}>
              <Input
                label='Description'
                maxLength={FormLimits.mediumDescription}
                invalid={!inputs.description.isValid}
                errors={inputs.description.errors}
                textInputConfig={{
                  multiline: true,
                  value: inputs.description.value,
                  onChangeText: inputChangedHandler.bind(this, 'description'),
                }}
              />
            </View>
          </View>
          <View style={styles.buttonsContainer}>
            {!isSubmitting && (
              <Button
                onPress={onCancel}
                colorScheme={ColorScheme.neutral}
                mode={ButtonMode.flat}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
            )}
            <Button
              onPress={validateInputs}
              colorScheme={ColorScheme.neutral}
              disabled={isSubmitting}
              requiresConnection
            >
              {isSubmitting ? 'Submitting...' : submitButtonLabel}
            </Button>
          </View>
        </View>
        <View style={styles.noteContainer}>
          <Text style={styles.note}>
            Note: Medium will be saved{' '}
            {userCtx.storageMode == 'local' ? 'locally' : 'on cloud'}
          </Text>
          <View style={styles.noteRow}>
            <Text style={styles.note}>Change in</Text>
            <Button
              colorScheme={ColorScheme.neutral}
              onPress={() => navigation.navigate('UserProfile')}
              mode={ButtonMode.flat}
              textStyle={{
                fontSize: 12,
                fontWeight: 'bold',
                textDecorationLine: 'underline',
              }}
              style={{ marginVertical: 0 }}
              disabled={isSubmitting}
            >
              Userprofile
            </Button>
          </View>
        </View>
      </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    paddingBlock: 20,
  },
  formContainer: {
    marginHorizontal: 16,
    paddingHorizontal: 12,
    borderRadius: 24,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'stretch',
  },
  buttonsContainer: {
    flexDirection: 'row',
    width: '50%',
    marginVertical: 8,
    marginHorizontal: 'auto',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  noteContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  noteRow: {
    flexDirection: 'row',
  },
  note: {
    color: GlobalStyles.colors.inkMuted,
    fontStyle: 'italic',
    marginTop: 2,
  },
});

export default MediumForm;
