import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ReactElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  RouteProp,
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import {
  FormLimits,
  Icons,
  JourneyBottomTabsParamsList,
  StageStackParamList,
  Stage,
  StageValues,
} from '../../../models';
import ComplementaryGradient from '../../../components/UI/LinearGradients/ComplementaryGradient';
import { GlobalStyles } from '../../../constants/styles';
import { deleteStage, formatDateString } from '../../../utils';
import Modal from '../../../components/UI/Modal';
import ErrorOverlay from '../../../components/UI/ErrorOverlay';
import IconButton from '../../../components/UI/IconButton';
import StageForm from '../../../components/Stage/ManageStage/StageForm';
import { StagesContext } from '../../../store/stages-context';
import HeaderTitle from '../../../components/UI/HeaderTitle';

interface ManageStageProps {
  navigation: NativeStackNavigationProp<
    StageStackParamList,
    'ManageStage'
  >;
  route: RouteProp<StageStackParamList, 'ManageStage'>;
}

function getStageValues(stage: Stage | undefined): StageValues {
  return {
    title: stage?.title || '',
    country: stage?.country?.name || '',
    scheduled_start_time: stage?.scheduled_start_time
      ? formatDateString(stage.scheduled_start_time)!
      : null,
    scheduled_end_time: stage?.scheduled_end_time
      ? formatDateString(stage.scheduled_end_time)!
      : null,
    duration_days: stage?.duration_days ?? 0,
    budget: stage?.costs.budget || 0,
    spent_money: stage?.costs.spent_money || 0,
    accommodation_place: stage?.accommodation?.place || '',
    accommodation_costs: stage?.accommodation?.costs || 0,
    accommodation_booked: stage?.accommodation?.booked || false,
    accommodation_latitude: stage?.accommodation?.latitude || undefined,
    accommodation_longitude: stage?.accommodation?.longitude || undefined,
    accommodation_link: stage?.accommodation?.link || '',
    position: stage ? stage.position : null,
  };
}

interface ConfirmHandlerProps {
  error?: string;
  status: number;
  stage?: Stage;
}

const ManageStage: React.FC<ManageStageProps> = ({
  route,
  navigation,
}): ReactElement => {
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const stagesCtx = useContext(StagesContext);

  const planningNavigation =
    useNavigation<BottomTabNavigationProp<JourneyBottomTabsParamsList>>();

  const { journeyId, stageId: editedStageId } = route.params;
  let isEditing = !!editedStageId;

  const selectedStage = stagesCtx.findStage(editedStageId || 0);

  // Empty, when no default values provided
  const [defaultValues, setDefaultValues] = useState<StageValues | undefined>(
    () => getStageValues(selectedStage),
  );

  useFocusEffect(
    useCallback(() => {
      // StageValues set, when screen is focused
      setDefaultValues(getStageValues(selectedStage));

      return () => {
        // Clean up function, when screen is unfocused
        setDefaultValues(getStageValues(undefined));
      };
    }, [editedStageId]),
  );

  // Hide tab bar when navigating to this screen
  useEffect(() => {
    navigation.getParent()?.setOptions({
      tabBarStyle: {
        display: 'none',
      },
    });
  }, [navigation]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerStyle: { backgroundColor: GlobalStyles.colors.bg },
      headerTitle: () => (
        <HeaderTitle
          title={
            isEditing
              ? `Manage "${selectedStage?.title}"`
              : 'Add Stage'
          }
        />
      ),
      headerTintColor: GlobalStyles.colors.ink,
      headerLeft: ({ tintColor }) => (
        <IconButton
          color={tintColor}
          size={24}
          icon={Icons.arrowBack}
          onPress={() => {
            navigation.goBack();
          }}
        />
      ),
    });
  }, [navigation, isEditing, selectedStage]);

  async function deleteStageHandler() {
    try {
      const { error, status } = await deleteStage(editedStageId!);
      if (status.toString()[0] === '2') {
        stagesCtx.fetchStagesData();
        const popupText = `Stage successfully deleted!`;
        planningNavigation.navigate('Planning', {
          journeyId: journeyId,
          popupText: popupText,
        });
      } else {
        setError(error!);
        return;
      }
    } catch (error) {
      setError('Could not delete stage!');
    }
    setIsDeleting(false);
    return;
  }

  function deleteHandler() {
    setIsDeleting(true);
  }

  function closeModalHandler() {
    setIsDeleting(false);
  }

  function cancelHandler() {
    navigation.goBack();
  }

  async function confirmHandler({
    status,
    error,
    stage,
  }: ConfirmHandlerProps) {
    if (isEditing) {
      if (error) {
        setError(error);
        return;
      } else if (stage && status === 200) {
        stagesCtx.fetchStagesData();
        // Opened from the stage view, which then lies below in the stage stack
        if (navigation.getState().index > 0) {
          navigation.goBack();
          return;
        }
        const popupText = `"${stage.title}" successfully updated!`;
        planningNavigation.navigate('Planning', {
          journeyId: journeyId,
          popupText: popupText,
        });
      }
    } else {
      if (error) {
        setError(error);
        return;
      } else if (stage && status === 201) {
        stagesCtx.fetchStagesData();
        const popupText = `"${stage.title}" successfully created!`;
        planningNavigation.navigate('Planning', {
          journeyId: journeyId,
          popupText: popupText,
        });
      }
    }
  }

  return (
    <View style={styles.root}>
      <ComplementaryGradient />
      {isDeleting && (
        <Modal
          title='Are you sure?'
          content={`If you delete ${
            defaultValues!.title
          }, all related Transportations, Activities and Spendings will also be deleted permanently`}
          onConfirm={deleteStageHandler}
          onCancel={closeModalHandler}
        />
      )}
      {error && <ErrorOverlay message={error} onPress={() => setError(null)} />}
      <Animated.ScrollView entering={FadeInDown} nestedScrollEnabled={true}>
        <StageForm
          key={isEditing ? String(editedStageId) : 'new'}
          onCancel={cancelHandler}
          onSubmit={confirmHandler}
          submitButtonLabel={isEditing ? 'Update' : 'Create'}
          defaultValues={isEditing ? defaultValues : undefined}
          isEditing={isEditing}
          journeyId={journeyId}
          editStageId={editedStageId}
        />
        {isEditing && (
          <View style={styles.btnContainer}>
            <IconButton
              icon={Icons.delete}
              color={GlobalStyles.colors.danger}
              onPress={deleteHandler}
              requiresConnection
              size={FormLimits.deleteSize}
            />
          </View>
        )}
      </Animated.ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  btnContainer: {
    alignItems: 'center',
  },
});

export default ManageStage;
