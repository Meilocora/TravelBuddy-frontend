import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ReactElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { RouteProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import Animated, { FadeInDown } from 'react-native-reanimated';

import {
  FormLimits,
  Icons,
  JourneyBottomTabsParamsList,
  StageStackParamList,
  Transportation,
} from '../../../models';
import IconButton from '../../../components/UI/IconButton';
import TransportationForm from '../../../components/Transportation/TransportationForm';
import { deleteTransportation } from '../../../utils/http';
import { GlobalStyles } from '../../../constants/styles';
import ComplementaryGradient from '../../../components/UI/LinearGradients/ComplementaryGradient';
import ErrorOverlay from '../../../components/UI/ErrorOverlay';
import { StagesContext } from '../../../store/stages-context';
import HeaderTitle from '../../../components/UI/HeaderTitle';

interface ManageTransportationProps {
  navigation: NativeStackNavigationProp<
    StageStackParamList,
    'ManageTransportation'
  >;
  route: RouteProp<StageStackParamList, 'ManageTransportation'>;
}

interface ConfirmHandlerProps {
  error?: string;
  status: number;
  transportation?: Transportation;
  backendJourneyId?: number;
}

const ManageTransportation: React.FC<ManageTransportationProps> = ({
  route,
  navigation,
}): ReactElement => {
  const [error, setError] = useState<string | null>(null);

  const planningNavigation =
    useNavigation<BottomTabNavigationProp<JourneyBottomTabsParamsList>>();

  const stagesCtx = useContext(StagesContext);

  const { journeyId, stageId, transportationId } = route.params;
  const isEditing = !!transportationId;

  const stage = stagesCtx.findStage(stageId);
  // A stage can have several transportations: the edited one is picked by its id
  const selectedTransportation: Transportation | undefined = transportationId
    ? stagesCtx.findTransportation(transportationId)?.transportation
    : undefined;

  // Hide tab bar when navigating to this screen
  useEffect(() => {
    navigation.getParent()?.setOptions({
      tabBarStyle: {
        display: 'none',
      },
    });
  }, [navigation]);

  useLayoutEffect(() => {
    planningNavigation.setOptions({
      headerStyle: { backgroundColor: GlobalStyles.colors.bg },
      headerTitle: () => (
        <HeaderTitle
          title={isEditing ? `Manage Transportation` : 'Add Transportation'}
        />
      ),
    });
  }, [planningNavigation, stageId, transportationId]);

  // Opened from the stage view, which then lies below in the stage stack
  const openedFromStageView = navigation.getState().index > 0;

  function navigateToPlanning(popupText?: string) {
    if (openedFromStageView) {
      navigation.goBack();
      return;
    }
    planningNavigation.navigate('Planning', {
      journeyId: journeyId,
      popupText: popupText,
    });
  }

  async function deleteHandler() {
    try {
      const { error, status } = await deleteTransportation(transportationId!);
      if (status.toString()[0] === '2') {
        await stagesCtx.fetchStagesData();
        navigateToPlanning('Transportation successfully deleted!');
      } else {
        setError(error!);
        return;
      }
    } catch (error) {
      setError('Could not delete transportation!');
    }
    return;
  }

  function cancelHandler() {
    navigateToPlanning();
  }

  async function confirmHandler({ status, error }: ConfirmHandlerProps) {
    if (error) {
      setError(error);
      return;
    } else if (status.toString()[0] === '2') {
      // spent_money of the stage and the journey changes with the transportation
      await stagesCtx.fetchStagesData();
      const stageTitle = stage?.title ?? 'Stage';
      const popupText = isEditing
        ? `Transportation of "${stageTitle}" successfully updated!`
        : `Transportation of "${stageTitle}" successfully added!`;
      navigateToPlanning(popupText);
    }
  }

  return (
    <>
      {error && <ErrorOverlay message={error} onPress={() => setError(null)} />}
      <ComplementaryGradient />
      <View style={styles.root}>
        <Animated.ScrollView entering={FadeInDown}>
          <TransportationForm
            key={isEditing ? String(transportationId) : 'New'}
            onCancel={cancelHandler}
            onSubmit={confirmHandler}
            submitButtonLabel={isEditing ? 'Update' : 'Add'}
            defaultValues={isEditing ? selectedTransportation : undefined}
            isEditing={isEditing}
            stageId={stageId}
            transportationId={transportationId}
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
    </>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  btnContainer: {
    alignItems: 'center',
    marginTop: 18,
  },
});

export default ManageTransportation;
