import * as Font from 'expo-font';
import React, { useState } from 'react';
import {
  BottomTabNavigationProp,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import {
  createNativeStackNavigator,
  NativeStackNavigationProp,
} from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { EventProvider } from 'react-native-outside-press';
import * as NavigationBar from 'expo-navigation-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useContext, useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import MainGradient from './src/components/UI/LinearGradients/MainGradient';
import AllJourneys from './src/screens/BottomTabsNavigator/AllJourneys';
import UserProfile from './src/screens/UserProfile';
import { GlobalStyles } from './src/constants/styles';
import IconButton from './src/components/UI/IconButton';
import {
  BottomTabsParamList,
  Icons,
  JourneyBottomTabsParamsList,
  StackParamList,
  AuthStackParamList,
  StageStackParamList,
} from './src/models';
import ManageJourney from './src/screens/ManageJourney';
import Locations from './src/screens/BottomTabsNavigator/Locations';
import Planning from './src/screens/JourneyBottomTabsNavigator/Planning';
import Overview from './src/screens/JourneyBottomTabsNavigator/Overview';
import Map from './src/screens/JourneyBottomTabsNavigator/Map';
import AuthContextProvider, { AuthContext } from './src/store/auth-context';
import AuthScreen from './src/screens/Auth/AuthScreen';
import CustomCountryContextProvider from './src/store/custom-country-context';
import ManageCustomCountry from './src/screens/ManageCustomCountry';
import ManagePlaceToVisit from './src/screens/ManagePlaceToVisit';
import PlaceContextProvider from './src/store/place-context';
import SecondaryGradient from './src/components/UI/LinearGradients/SecondaryGradient';
import ManageTransportation from './src/screens/JourneyBottomTabsNavigator/StageStackNavigator/ManageTransportation';
import ManageStage from './src/screens/JourneyBottomTabsNavigator/StageStackNavigator/ManageStage';
import StageDetail from './src/screens/JourneyBottomTabsNavigator/StageStackNavigator/StageDetail';
import ManageActivity from './src/screens/JourneyBottomTabsNavigator/StageStackNavigator/ManageActivity';
import ManageSpending from './src/screens/JourneyBottomTabsNavigator/StageStackNavigator/ManageSpending';
import LocationPickMap from './src/screens/LocationPickMap';
import ShowMap from './src/screens/ShowMap';
import StagesContextProvider from './src/store/stages-context';
import UserContextProvider from './src/store/user-context';
import AuthGradient from './src/components/UI/LinearGradients/AuthGradient';
import Gallery from './src/screens/BottomTabsNavigator/Gallery';
import MediumContextProvider from './src/store/medium-context';
import ManageMedium from './src/screens/ManageMedium';
import ImportMedia from './src/screens/ImportMedia';
import PlaceSuggestions from './src/screens/PlaceSuggestions';
import JourneyAnalysis from './src/screens/JourneyAnalysis';
import TripPlans from './src/screens/TripPlans';
import TripPlanChat from './src/screens/TripPlanChat';
import DailyBriefing from './src/screens/DailyBriefing';
import MediaShowMap from './src/screens/MediaShowMap';
import ManageCustomCurrency from './src/screens/ManageCustomCurrency';
import OfflineBanner from './src/components/UI/OfflineBanner';
import AnimatedTabBar from './src/components/UI/AnimatedTabBar';

// PRIO 1 \\
// TODO: Add push notifications
// TODO: Chatbot, that interacts with the app?! => that can make journeys
// TODO: Umrechner App beim Userprofil => Modal, wo man Beträge schnell umrechnen kann oder neue Currencies einführen kann bzw. bearbeiten kann
// Vllt. doch besser als Screen und dann hier den + Profile einbinden?

// PRIO 2 \\
// TODO: PlaceToVisit mit weiterem Attribut "type" --> Dining, Bar, Activity, Viewpoint, City (hier sollen auch andere Orte zugeordnet werden können), Hotel,
// TODO: Map --> Mehrere Orte mit langem Tap markieren und gleichzeitig löschen... (rot oder so  markieren)
// TODO: Videos + durations zu Statistiken hinzufügen
// TODO: Checks für ValidationLog erweitern

const Stack = createNativeStackNavigator<StackParamList>();
const Auth = createNativeStackNavigator<AuthStackParamList>();
const BottomTabs = createBottomTabNavigator<BottomTabsParamList>();
const JourneyBottomTabs =
  createBottomTabNavigator<JourneyBottomTabsParamsList>();
const StageStack = createNativeStackNavigator<StageStackParamList>();

/** Calm headers: page background, bold title, no divider. */
const headerOptions = {
  headerTintColor: GlobalStyles.colors.ink,
  headerStyle: { backgroundColor: GlobalStyles.colors.bg },
  headerTitleAlign: 'center' as const,
  headerTitleStyle: { fontWeight: '700' as const, fontSize: 18 },
  headerShadowVisible: false,
};

const navTheme = DefaultTheme;
navTheme.colors.background = 'transparent';

const AuthStack = () => {
  return (
    <>
      <AuthGradient />
      <Auth.Navigator
        screenOptions={{
          headerShown: false,
        }}
      >
        <Auth.Screen name='AuthScreen' component={AuthScreen} />
      </Auth.Navigator>
    </>
  );
};

const BottomTabsNavigator = () => {
  return (
    <>
      <MainGradient />
      <BottomTabs.Navigator
        tabBar={(props) => <AnimatedTabBar {...props} />}
        screenOptions={({
          navigation,
        }: {
          navigation: BottomTabNavigationProp<BottomTabsParamList>;
        }) => ({
          ...headerOptions,
        })}
      >
        <BottomTabs.Screen
          name='AllJourneys'
          component={AllJourneys}
          options={{
            title: 'All Journeys',
            tabBarLabel: 'Journeys',
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? Icons.mapFilled : Icons.map}
                size={size}
                color={color}
              />
            ),
          }}
        />
        <BottomTabs.Screen
          name='Gallery'
          component={Gallery}
          options={{
            tabBarLabel: 'Gallery',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={Icons.images} size={size} color={color} />
            ),
          }}
        />
        <BottomTabs.Screen
          name='Locations'
          component={Locations}
          options={{
            tabBarLabel: 'Locations',
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? Icons.location : Icons.placesToVisit}
                size={size}
                color={color}
              />
            ),
          }}
        />
      </BottomTabs.Navigator>
    </>
  );
};

const JourneyBottomTabsNavigator = () => {
  return (
    <>
      <SecondaryGradient />
      <JourneyBottomTabs.Navigator
        // The stage screens are opened from Planning: going back returns there
        backBehavior='history'
        tabBar={(props) => <AnimatedTabBar {...props} />}
        screenOptions={({ navigation }) => ({
          ...headerOptions,
          headerLeft: ({ tintColor }) => (
            <IconButton
              color={tintColor}
              size={24}
              icon={Icons.arrowBack}
              onPress={() => {
                // Go back on the root stack to the existing start screen.
                // React Navigation 7's navigate() would push a new copy of
                // it, which loads all data again and grows the stack.
                navigation
                  .getParent<NativeStackNavigationProp<StackParamList>>()
                  ?.popTo('BottomTabsNavigator', { screen: 'AllJourneys' });
              }}
            />
          ),
        })}
      >
        <JourneyBottomTabs.Screen
          name='Overview'
          component={Overview}
          options={{
            tabBarLabel: 'Overview',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={Icons.readerOutline} size={size} color={color} />
            ),
          }}
        />
        <JourneyBottomTabs.Screen
          name='Planning'
          component={Planning}
          options={{
            tabBarLabel: 'Planning',
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name={Icons.calendarOutline}
                size={size}
                color={color}
              />
            ),
          }}
        />
        <JourneyBottomTabs.Screen
          name='Map'
          component={Map}
          options={{
            tabBarLabel: 'Map',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={Icons.compassOutline} size={size} color={color} />
            ),
          }}
        />
        <JourneyBottomTabs.Screen
          name='StageStackNavigator'
          component={StageStackNavigator}
          options={{
            tabBarButton: () => null,
            headerShown: false,
          }}
        />
      </JourneyBottomTabs.Navigator>
    </>
  );
};

const StageStackNavigator = () => {
  return (
    <StageStack.Navigator
      screenOptions={() => ({
        ...headerOptions,
        animationEnabled: false,
        headerBackVisible: false,
      })}
    >
      <StageStack.Screen name='StageDetail' component={StageDetail} />
      <StageStack.Screen name='ManageStage' component={ManageStage} />
      <StageStack.Screen
        name='ManageTransportation'
        component={ManageTransportation}
      />
      <StageStack.Screen name='ManageActivity' component={ManageActivity} />
      <StageStack.Screen name='ManageSpending' component={ManageSpending} />
    </StageStack.Navigator>
  );
};

// All Screens, that require Authentication, are wrapped in AuthenticatedStack
const AuthenticatedStack = () => {
  const authCtx = useContext(AuthContext);

  return (
    <UserContextProvider>
      <StagesContextProvider>
        <CustomCountryContextProvider>
          <PlaceContextProvider>
            <MediumContextProvider>
              <Stack.Navigator
                screenOptions={() => ({
                  ...headerOptions,
                  animationEnabled: false,
                  // The navigation theme is transparent, so a screen without
                  // its own MainGradient would show the window background,
                  // which is black when the phone is in dark mode.
                  contentStyle: { backgroundColor: GlobalStyles.colors.bg },
                })}
              >
                <Stack.Screen
                  name='BottomTabsNavigator'
                  component={BottomTabsNavigator}
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name='UserProfile'
                  component={UserProfile}
                  options={{
                    headerRight: ({ tintColor }) => (
                      <IconButton
                        color={tintColor}
                        size={24}
                        icon={Icons.logout}
                        onPress={() => {
                          authCtx.logout();
                        }}
                      />
                    ),
                  }}
                />
                <Stack.Screen name='ManageJourney' component={ManageJourney} />
                <Stack.Screen
                  name='ManageMedium'
                  component={ManageMedium}
                  options={{ headerShown: false }}
                />
                <Stack.Screen name='ImportMedia' component={ImportMedia} />
                <Stack.Screen
                  name='JourneyBottomTabsNavigator'
                  component={JourneyBottomTabsNavigator}
                  options={{ headerShown: false }}
                />
                <Stack.Screen
                  name='ManageCustomCountry'
                  component={ManageCustomCountry}
                />
                <Stack.Screen
                  name='ManageCustomCurrency'
                  component={ManageCustomCurrency}
                />
                <Stack.Screen
                  name='ManagePlaceToVisit'
                  component={ManagePlaceToVisit}
                />
                <Stack.Screen
                  name='PlaceSuggestions'
                  component={PlaceSuggestions}
                />
                <Stack.Screen
                  name='JourneyAnalysis'
                  component={JourneyAnalysis}
                />
                <Stack.Screen
                  name='TripPlans'
                  component={TripPlans}
                  options={{ title: 'Trip plans' }}
                />
                <Stack.Screen name='TripPlanChat' component={TripPlanChat} />
                <Stack.Screen
                  name='DailyBriefing'
                  component={DailyBriefing}
                  options={{ title: 'Today' }}
                />
                <Stack.Screen
                  name='LocationPickMap'
                  component={LocationPickMap}
                />
                <Stack.Screen name='ShowMap' component={ShowMap} />
                <Stack.Screen name='MediaShowMap' component={MediaShowMap} />
              </Stack.Navigator>
            </MediumContextProvider>
          </PlaceContextProvider>
        </CustomCountryContextProvider>
      </StagesContextProvider>
    </UserContextProvider>
  );
};

const Navigation = () => {
  const authCtx = useContext(AuthContext);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <NavigationContainer theme={navTheme}>
        {!authCtx.isAuthenticated && <AuthStack />}
        {authCtx.isAuthenticated && <AuthenticatedStack />}
      </NavigationContainer>
      {authCtx.isAuthenticated && <OfflineBanner />}
    </GestureHandlerRootView>
  );
};

const Root = () => {
  const authCtx = useContext(AuthContext);

  // Logic for auto login
  useEffect(() => {
    async function fetchToken() {
      const storedToken = await AsyncStorage.getItem('token');
      const storedRefreshToken = await AsyncStorage.getItem('refreshToken');

      if (storedToken) {
        authCtx.authenticate(storedToken, storedRefreshToken || '');
      }
    }

    fetchToken();
  }, []);

  return <Navigation />;
};

export default function App() {
  // Hide Android NavigationBar
  useEffect(() => {
    NavigationBar.setVisibilityAsync('hidden');
  }, []);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        // Ionicons-Font vorladen
        await Font.loadAsync(Ionicons.font);
      } catch (err) {
        console.error('Ionicons font loading failed:', err);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  if (!ready) return null;

  return (
    <EventProvider>
      <StatusBar style='dark' hidden={false} />
      <AuthContextProvider>
        <Root />
      </AuthContextProvider>
    </EventProvider>
  );
}
