import type { Asset as GalleryAsset } from 'expo-media-library/legacy';
import { NavigatorScreenParams, RouteProp } from '@react-navigation/native';
import { Location, MapLocation, MediumLocation } from './map';
import { ColorScheme } from './ui';
import { Stage } from './stage';

export type BottomTabsParamList = {
  AllJourneys: undefined | { popupText?: string };
  Locations: undefined | { popupText?: string };
  UserProfile: undefined;
  Gallery: { popupText?: string; refresh?: boolean } | undefined;
};

/** Tabs of the stage view, in their order. */
export type StageTab = 'transport' | 'places' | 'activities' | 'spendings';

export type StageStackParamList = {
  StageDetail: { stageId: number; tab?: StageTab };
  ManageStage: { journeyId: number; stageId?: number };
  ManageTransportation: {
    journeyId: number;
    stageId: number;
    transportationId?: number;
  };
  ManageActivity: {
    stageId: number;
    activityId?: number;
  };
  ManageSpending: {
    stageId: number;
    spendingId?: number;
    /** Opened from the All Journeys shortcut: leave back to it. */
    returnTo?: 'AllJourneys';
  };
};

export type JourneyBottomTabsParamsList = {
  Planning: { journeyId: number; popupText?: string };
  Overview: undefined;
  Map: { stage?: Stage };
  StageStackNavigator: NavigatorScreenParams<StageStackParamList>;
};

export type StackParamList = {
  AuthStackNavigator: NavigatorScreenParams<AuthStackParamList>;
  BottomTabsNavigator: NavigatorScreenParams<BottomTabsParamList>;
  UserProfile: undefined;
  ManageJourney: { journeyId?: number };
  JourneyBottomTabsNavigator: NavigatorScreenParams<JourneyBottomTabsParamsList>;
  ManageCustomCountry: { countryId: number };
  ManageCustomCurrency: { currencyId?: number };
  ManagePlaceToVisit: {
    placeId: number | null;
    countryId: number | null;
    stageId?: number;
    lat?: number;
    lng?: number;
  };
  LocationPickMap: {
    initialTitle: string | undefined;
    initialLat?: number;
    initialLng?: number;
    onPickLocation: (location: MapLocation) => void;
    onResetLocation?: () => void;
    hasLocation: boolean;
    colorScheme?: ColorScheme;
    customCountryIds?: number[];
    onPressMarker?: (location: MapLocation) => void;
    /** With stageId: tapping a place adds it to or removes it from the stage. */
    assignPlacesToStage?: boolean;
    stageId?: number;
    noMapTouch?: boolean;
  };
  ShowMap: {
    customCountryIds: number[];
    colorScheme?: string;
    location?: Location;
  };
  MediaShowMap: {
    mediumLocation?: MediumLocation;
  };
  ManageMedium: { mediumId?: number; lat?: number; lng?: number };
  ImportMedia: { assets: GalleryAsset[] };
  PlaceSuggestions: { countryId: number };
  JourneyAnalysis: { journeyId: number };
  DailyBriefing: { journeyId: number };
  TripPlans: undefined;
  /** Without planId a new chat starts. */
  /** `journeyId` starts a chat that changes that journey. */
  TripPlanChat: { planId?: number; journeyId?: number };
};

export type AuthStackParamList = {
  AuthScreen: undefined;
};

export type PlanningRouteProp = RouteProp<
  JourneyBottomTabsParamsList,
  'Planning'
>;
export type UserProfileRouteProp = RouteProp<StackParamList, 'UserProfile'>;

export type ManageCustomCountryRouteProp = RouteProp<
  StackParamList,
  'ManageCustomCountry'
>;

export type ManagePlaceToVisitRouteProp = RouteProp<
  StackParamList,
  'ManagePlaceToVisit'
>;
