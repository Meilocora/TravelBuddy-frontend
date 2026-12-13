import { createContext, useEffect, useState } from 'react';
import {
  loadCachedDataIfOffline,
  loadFromCache,
  saveToCache,
} from '../utils/offline/cache';

import {
  Activity,
  Journey,
  PlaceToVisit,
  Stage,
  Transportation,
} from '../models';
import { fetchStagesDatas } from '../utils/http';
import { parseDate, parseDateAndTime, parseEndDate } from '../utils';

interface ActiveHeader {
  stageId?: number;
  header?: string;
}

interface CurrentShownElements {
  nextJourney: boolean;
  currentStage: boolean;
  currentAccommodation: boolean;
  nextTransportation: boolean;
}

export enum Indicators {
  nextJourney = 'nextJourney',
  currentStage = 'currentStage',
  currentAccommodation = 'currentAccommodation',
  nextTransportation = 'nextTransportation',
}

interface StagesContextType {
  journeys: Journey[];
  fetchStagesData: () => Promise<void | string>;
  findJourney: (journeyId: number) => Journey | undefined;
  findStage: (stageId: number) => Stage | undefined;
  findStagesJourney: (stageId: number) => Journey | undefined;
  findActivity: (
    stageName: string,
    activityId: number,
  ) => { stageId: number; activity: Activity | undefined } | undefined;
  findPlaceToVisit: (
    stageName: string,
    placeId: number,
  ) => { stageId: number; place: PlaceToVisit | undefined } | undefined;
  findTransportation: (
    transportationId: number,
  ) => { stage: Stage; transportation: Transportation } | undefined;
  selectedJourneyId?: number;
  setSelectedJourneyId: (id: number) => void;
  activeHeader: ActiveHeader;
  setActiveHeaderHandler: (stageId: number, header: string) => void;
  shownCurrentElements: CurrentShownElements;
  setShownCurrentElementsHandler: (
    indicator: Indicators,
    bool: boolean,
  ) => void;
  findNextJourney: () => undefined | Journey;
  findCurrentStage: () => undefined | Stage;
  findNextTransportation: () => undefined | Transportation;
  findTransportationsStage: (transportationId: number) => undefined | Stage;
  findAssignedPlaces: (
    countryId: number,
    stageId: number,
  ) => undefined | PlaceToVisit[];
  findAllStages: () => undefined | Stage[];
  findStageByDate: (timestamp: Date) => Stage | undefined;
  togglePlaceInStage: (stageId: number, placeId: number) => void;
}

export const StagesContext = createContext<StagesContextType>({
  journeys: [],
  fetchStagesData: async () => {},
  findJourney: () => undefined,
  findStage: () => undefined,
  findStagesJourney: () => undefined,
  findActivity: () => undefined,
  findPlaceToVisit: () => undefined,
  findTransportation: () => undefined,
  selectedJourneyId: undefined,
  setSelectedJourneyId: () => {},
  activeHeader: {},
  setActiveHeaderHandler: () => {},
  shownCurrentElements: {
    nextJourney: false,
    currentStage: false,
    currentAccommodation: false,
    nextTransportation: false,
  },
  setShownCurrentElementsHandler: () => {},
  findNextJourney: () => undefined,
  findCurrentStage: () => undefined,
  findNextTransportation: () => undefined,
  findTransportationsStage: () => undefined,
  findAssignedPlaces: () => undefined,
  findAllStages: () => undefined,
  findStageByDate: () => undefined,
  togglePlaceInStage: () => {},
});

export default function StagesContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [selectedJourneyId, setSelectedJourneyId] = useState<
    number | undefined
  >(undefined);
  const [activeHeader, setActiveHeader] = useState<ActiveHeader>({
    stageId: undefined,
    header: undefined,
  });
  const [shownCurrentElements, setShownCurrentElements] =
    useState<CurrentShownElements>({
      nextJourney: true,
      currentStage: true,
      currentAccommodation: true,
      nextTransportation: true,
    });

  useEffect(() => {
    const timers: NodeJS.Timeout[] = [];

    timers.push(
      setTimeout(() => {
        setShownCurrentElements((prev) => ({
          ...prev,
          nextJourney: false,
        }));
      }, 1000),
    );
    timers.push(
      setTimeout(() => {
        setShownCurrentElements((prev) => ({
          ...prev,
          nextTransportation: false,
        }));
      }, 1200),
    );
    timers.push(
      setTimeout(() => {
        setShownCurrentElements((prev) => ({
          ...prev,
          currentAccommodation: false,
        }));
      }, 1400),
    );
    timers.push(
      setTimeout(() => {
        setShownCurrentElements((prev) => ({
          ...prev,
          currentStage: false,
        }));
      }, 1600),
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  const [shouldSetStages, setShouldSetStages] = useState(false);

  // Show the last loaded journeys right away, until fresh data arrives
  useEffect(() => {
    (async () => {
      const cached = await loadFromCache<Journey[]>('journeys');
      if (cached) {
        setJourneys(cached.data);
        setShouldSetStages(true);
      }
    })();
  }, []);

  async function fetchStagesData(): Promise<void | string> {
    const response = await fetchStagesDatas();

    if (response.journeys) {
      setJourneys(response.journeys);
      saveToCache('journeys', response.journeys);
      setShouldSetStages(true); // trigger effect
      return;
    }

    const cached = await loadCachedDataIfOffline<Journey[]>(
      'journeys',
      response.status,
    );
    if (cached) {
      setJourneys(cached);
      setShouldSetStages(true);
      return;
    }
    return response.error;
  }

  useEffect(() => {
    if (shouldSetStages && journeys.length > 0) {
      setCurrentStages();
      setShouldSetStages(false); // prevent loop
    }
  }, [shouldSetStages, journeys]);

  function findJourney(journeyId: number) {
    return journeys.find((journey) => journey.id === journeyId);
  }

  function findAllStages(): Stage[] | undefined {
    if (!journeys || journeys.length === 0) {
      return undefined;
    }
    return journeys.flatMap((journey) => journey.stages || []);
  }

  function findStage(stageId: number) {
    if (!stageId) {
      return undefined;
    }
    for (const journey of journeys) {
      const stage = journey.stages?.find((stage) => stage.id === stageId);
      if (stage) {
        return stage;
      }
    }
    return undefined;
  }

  function findStagesJourney(stageId: number) {
    if (!stageId) {
      return undefined;
    }
    return journeys.find((journey) =>
      journey.stages?.some((stage) => stage.id === stageId),
    );
  }

  function findStageByTitle(stageName: string) {
    for (const journey of journeys) {
      const stage = journey.stages?.find((stage) => stage.title === stageName);
      if (stage) {
        return stage;
      }
    }
    return undefined;
  }

  function findActivity(stageName: string, activityId: number) {
    const stage = findStageByTitle(stageName);
    if (!stage) {
      return undefined;
    }
    const activity = stage.activities?.find(
      (activity) => activity.id === activityId,
    );
    return { stageId: stage.id, activity };
  }

  function findPlaceToVisit(stageName: string, placeId: number) {
    const stage = findStageByTitle(stageName);
    if (!stage) {
      return undefined;
    }
    const place = stage.placesToVisit?.find((place) => place.id === placeId);
    return { stageId: stage.id, place };
  }

  function findTransportation(transportationId: number) {
    for (const journey of journeys) {
      for (const stage of journey.stages || []) {
        const transportation = stage.transportations?.find(
          (transportation) => transportation.id === transportationId,
        );
        if (transportation) {
          return { stage, transportation };
        }
      }
    }
    return undefined;
  }

  function findTransportationsStage(transportationId: number) {
    return findTransportation(transportationId)?.stage;
  }

  function setActiveHeaderHandler(stageId: number, header: string) {
    setActiveHeader({ stageId, header });
  }

  function isCurrent(startDate: string, endDate: string, currentDate: Date) {
    return (
      parseDate(startDate) <= currentDate &&
      currentDate <= parseEndDate(endDate)
    );
  }

  function setCurrentStages() {
    const currentDate = new Date();
    const currentJourney = journeys.find((journey) =>
      isCurrent(
        journey.scheduled_start_time,
        journey.scheduled_end_time,
        currentDate,
      ),
    );
    const currentStage = currentJourney?.stages?.find((stage) =>
      isCurrent(
        stage.scheduled_start_time,
        stage.scheduled_end_time,
        currentDate,
      ),
    );

    setJourneys((prevJourneys) =>
      prevJourneys.map((journey) => ({
        ...journey,
        currentJourney: journey.id === currentJourney?.id,
        stages: journey.stages?.map((stage) => ({
          ...stage,
          currentStage: stage.id === currentStage?.id,
        })),
      })),
    );
  }

  function setShownCurrentElementsHandler(
    indicator: Indicators,
    bool: boolean,
  ) {
    setShownCurrentElements((prevValues) => ({
      ...prevValues,
      [indicator]: bool,
    }));
  }

  function findNextJourney(): undefined | Journey {
    if (journeys.length === 0) {
      return undefined;
    }
    if (journeys.some((journey) => journey.currentJourney)) {
      return undefined;
    }
    return journeys.find(
      (journey) => parseDate(journey.scheduled_start_time) >= new Date(),
    );
  }

  function findCurrentStage(): undefined | Stage {
    for (const journey of journeys) {
      const stage = journey.stages?.find((stage) => stage.currentStage);
      if (stage) {
        return stage;
      }
    }
    return undefined;
  }

  function findNextTransportation(): undefined | Transportation {
    const now = new Date();
    const currentJourney = journeys.find((journey) => journey.currentJourney);
    if (!currentJourney) return undefined;

    const transportations = (currentJourney.stages || [])
      .flatMap((stage) => stage.transportations || [])
      .sort(
        (a, b) =>
          parseDateAndTime(a.start_time).getTime() -
          parseDateAndTime(b.start_time).getTime(),
      );

    return transportations.find(
      (transportation) => parseDateAndTime(transportation.start_time) > now,
    );
  }

  // Places of the country, that are already assigned to other stages of the same journey
  function findAssignedPlaces(
    countryId: number,
    stageId: number,
  ): undefined | PlaceToVisit[] {
    const journey = findStagesJourney(stageId);
    if (!journey?.stages) {
      return undefined;
    }

    return journey.stages
      .filter(
        (stage) => stage.country?.id === countryId && stage.id !== stageId,
      )
      .flatMap((stage) => stage.placesToVisit || []);
  }

  function findStageByDate(timestamp: Date) {
    const stages = findAllStages();
    return stages?.find((stage) =>
      isCurrent(
        stage.scheduled_start_time,
        stage.scheduled_end_time,
        timestamp,
      ),
    );
  }

  function togglePlaceInStage(stageId: number, placeId: number) {
    setJourneys((prevJourneys) => {
      let placeToToggle: PlaceToVisit | undefined;

      for (const journey of prevJourneys) {
        for (const stage of journey.stages || []) {
          placeToToggle =
            stage.placesToVisit?.find((place) => place.id === placeId) ??
            stage.country?.placesToVisit?.find((place) => place.id === placeId);
          if (placeToToggle) break;
        }
        if (placeToToggle) break;
      }

      return prevJourneys.map((journey) => ({
        ...journey,
        stages: journey.stages?.map((stage) => {
          if (stage.id !== stageId) {
            return stage;
          }

          const currentPlaces = stage.placesToVisit || [];
          const alreadyAssigned = currentPlaces.some(
            (place) => place.id === placeId,
          );

          if (alreadyAssigned) {
            return {
              ...stage,
              placesToVisit: currentPlaces.filter(
                (place) => place.id !== placeId,
              ),
            };
          }

          if (!placeToToggle) {
            return stage;
          }

          return {
            ...stage,
            placesToVisit: [...currentPlaces, placeToToggle],
          };
        }),
      }));
    });
  }

  const value = {
    journeys,
    fetchStagesData,
    findJourney,
    findStage,
    findStagesJourney,
    findActivity,
    findPlaceToVisit,
    findTransportation,
    selectedJourneyId,
    setSelectedJourneyId,
    activeHeader,
    setActiveHeaderHandler,
    shownCurrentElements,
    setShownCurrentElementsHandler,
    findNextJourney,
    findCurrentStage,
    findNextTransportation,
    findTransportationsStage,
    findAssignedPlaces,
    findAllStages,
    findStageByDate,
    togglePlaceInStage,
  };

  return (
    <StagesContext.Provider value={value}>{children}</StagesContext.Provider>
  );
}
