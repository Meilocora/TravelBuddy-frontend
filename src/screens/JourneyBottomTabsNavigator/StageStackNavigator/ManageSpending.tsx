import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ReactElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
  useState,
} from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import {
  FormLimits,
  Icons,
  StackParamList,
  StageStackParamList,
  Spending,
} from '../../../models';
import {
  RouteProp,
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import ComplementaryGradient from '../../../components/UI/LinearGradients/ComplementaryGradient';
import { GlobalStyles } from '../../../constants/styles';
import ErrorOverlay from '../../../components/UI/ErrorOverlay';
import Animated, { FadeInDown } from 'react-native-reanimated';
import IconButton from '../../../components/UI/IconButton';
import { deleteSpending } from '../../../utils/http/spending';
import SpendingForm from '../../../components/Stage/ManageSpending/SpendingForm';
import { StagesContext } from '../../../store/stages-context';
import HeaderTitle from '../../../components/UI/HeaderTitle';

interface ManageSpendingProps {
  navigation: NativeStackNavigationProp<
    StageStackParamList,
    'ManageSpending'
  >;
  route: RouteProp<StageStackParamList, 'ManageSpending'>;
}

interface ConfirmHandlerProps {
  error?: string;
  status: number;
  spending?: Spending;
  backendJourneyId?: number;
}

const ManageSpending: React.FC<ManageSpendingProps> = ({
  route,
  navigation,
}): ReactElement => {
  const [error, setError] = useState<string | null>(null);
  const stagesCtx = useContext(StagesContext);

  const { stageId, spendingId, returnTo } = route.params;
  // The stage stack hands actions it cannot handle up to the root stack
  const rootNavigation =
    useNavigation<NativeStackNavigationProp<StackParamList>>();

  /** Back to where the form was opened: Planning, or All Journeys. */
  function leave(popupText?: string) {
    if (returnTo === 'AllJourneys') {
      rootNavigation.popTo('BottomTabsNavigator', {
        screen: 'AllJourneys',
        params: popupText ? { popupText } : undefined,
      });
    } else {
      navigation.goBack();
    }
  }

  // Android back button: same way out as the header arrow
  useFocusEffect(
    useCallback(() => {
      if (returnTo !== 'AllJourneys') {
        return;
      }
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          leave();
          return true;
        },
      );
      return () => subscription.remove();
    }, [returnTo]),
  );
  const stage = stagesCtx.findStage(stageId);
  const isEditing = !!spendingId;

  let selectedSpending: Spending | undefined;

  if (spendingId) {
    selectedSpending = stage?.costs.spendings?.find(
      (spending) => spending.id === spendingId,
    );
  }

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
      headerTitle: () => (
        <HeaderTitle title={isEditing ? 'Edit Spending' : 'Add Spending'} />
      ),
      headerStyle: { backgroundColor: GlobalStyles.colors.bg },
      headerLeft:
        returnTo === 'AllJourneys'
          ? ({ tintColor }) => (
              <IconButton
                color={tintColor}
                size={24}
                icon={Icons.arrowBack}
                onPress={() => leave()}
              />
            )
          : undefined,
    });
  }, [navigation, returnTo]);

  // Empty, when no default values provided
  const defaultValues = useMemo<Spending | undefined>(() => {
    if (!selectedSpending) return undefined;
    return {
      name: selectedSpending?.name || '',
      amount: selectedSpending?.amount || 0,
      date: selectedSpending?.date || '',
      category: selectedSpending?.category || 'Other',
    };
  }, [selectedSpending]);

  async function deleteHandler() {
    try {
      const { error, status, backendJourneyId } = await deleteSpending(
        spendingId!,
      );
      if (status.toString()[0] === '2') {
        stagesCtx.fetchStagesData();
        navigation.goBack();
      } else {
        setError(error!);
        return;
      }
    } catch (error) {
      setError('Could not delete spending!');
    }
  }

  async function confirmHandler({
    status,
    error,
    spending,
    backendJourneyId,
  }: ConfirmHandlerProps) {
    if (isEditing) {
      if (error) {
        setError(error);
        return;
      } else if (spending && status === 200) {
        stagesCtx.fetchStagesData();
        leave();
      }
    } else {
      if (error) {
        setError(error);
        return;
      } else if (spending && status === 201) {
        stagesCtx.fetchStagesData();
        leave(`Spending "${spending.name}" added!`);
      }
    }
  }

  function cancelHandler() {
    leave();
  }

  return (
    <View style={styles.root}>
      <ComplementaryGradient />
      {error && <ErrorOverlay message={error} onPress={() => setError(null)} />}
      <Animated.ScrollView entering={FadeInDown} nestedScrollEnabled={true}>
        <SpendingForm
          key={isEditing ? String(spendingId) : 'New'}
          stageId={stageId}
          onCancel={cancelHandler}
          onSubmit={confirmHandler}
          submitButtonLabel={isEditing ? 'Update' : 'Add'}
          defaultValues={isEditing ? defaultValues : undefined}
          editSpendingId={spendingId}
          isEditing={isEditing}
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
    marginTop: 18,
  },
});

export default ManageSpending;
