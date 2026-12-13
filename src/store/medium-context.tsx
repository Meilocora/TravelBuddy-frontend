import { createContext, useState } from 'react';

import { MediaStorageMode, Medium } from '../models/media';
import { fetchAllMedia } from '../utils/http/media';
import { loadCachedDataIfOffline, saveToCache } from '../utils/offline/cache';

interface MediumContextType {
  media: Medium[];
  fetchMedia: (mode: MediaStorageMode) => Promise<void | string>;
  findMedium: (mediumId: number) => Medium | undefined;
  deleteMedium: (mediumId: number) => void;
  deleteMedia: (mediumIds: number[]) => void;
  hasMedia: (
    mode: 'Stage' | 'Stages' | 'PlaceToVisit' | 'CustomCountry',
    singleId?: number,
    idArray?: number[],
  ) => boolean;
}

export const MediumContext = createContext<MediumContextType>({
  media: [],
  fetchMedia: async () => {},
  findMedium: () => undefined,
  deleteMedium: () => undefined,
  deleteMedia: () => undefined,
  hasMedia: () => false,
});

export default function MediumContextProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [media, setMedia] = useState<Medium[]>([]);

  async function fetchMedia(
    storageMode: MediaStorageMode,
  ): Promise<void | string> {
    const response = await fetchAllMedia(storageMode);
    if (!response.error) {
      setMedia(response.media || []);
      saveToCache('media', response.media || []);
      return;
    }

    const cached = await loadCachedDataIfOffline<Medium[]>(
      'media',
      response.status,
    );
    if (cached) {
      setMedia(cached);
      return;
    }
    return response.error;
  }

  function findMedium(mediumId: number) {
    const medium = media.find((medium) => medium.id === mediumId);
    return medium;
  }

  function deleteMedium(mediumId: number) {
    setMedia((currentMedia) =>
      currentMedia.filter((medium) => medium.id !== mediumId),
    );
  }

  function deleteMedia(mediumIds: number[]) {
    setMedia((currentMedia) =>
      currentMedia.filter((medium) => !mediumIds.includes(medium.id)),
    );
  }

  function hasMedia(
    mode: 'Stage' | 'Stages' | 'PlaceToVisit' | 'CustomCountry',
    singleId?: number,
    idArray?: number[],
  ) {
    if (!singleId && !idArray) return false;

    if (idArray && mode === 'CustomCountry') {
      for (const medium of media) {
        if (medium.placeToVisitId && idArray.includes(medium.placeToVisitId))
          return true;
      }
    } else if (mode === 'Stage') {
      for (const medium of media) {
        if (medium.stageId === singleId) return true;
      }
    } else if (mode === 'Stages' && idArray) {
      for (const medium of media) {
        if (medium.stageId && idArray.includes(medium.stageId)) return true;
      }
    } else if (mode === 'PlaceToVisit') {
      for (const medium of media) {
        if (medium.placeToVisitId === singleId) return true;
      }
    }
    return false;
  }

  const value = {
    media,
    fetchMedia,
    findMedium,
    deleteMedium,
    deleteMedia,
    hasMedia,
  };

  return (
    <MediumContext.Provider value={value}>{children}</MediumContext.Provider>
  );
}
