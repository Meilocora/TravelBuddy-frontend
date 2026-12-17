import { ReactElement, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Stage } from '../../../models';
import { GlobalStyles } from '../../../constants/styles';
import { useIsOffline } from '../../../utils/offline/connectivity';
import PlaceRow from '../../Locations/Places/PlaceRow';
import VisitedProgress from '../../Locations/Places/VisitedProgress';
import EmptyState from './EmptyState';

interface PlacesTabProps {
  stage: Stage;
  onAdd: () => void;
  onRemove: (placeId: number) => void;
}

/** Places of the stage as a checklist: tick off what you have seen. */
const PlacesTab: React.FC<PlacesTabProps> = ({
  stage,
  onAdd,
  onRemove,
}): ReactElement => {
  const isOffline = useIsOffline();
  const [openId, setOpenId] = useState<number | null>(null);
  const places = stage.placesToVisit ?? [];
  const visited = places.filter((place) => place.visited).length;

  if (places.length === 0) {
    return (
      <EmptyState
        text={`No places picked for ${stage.title} yet.`}
        actionLabel='+ Add'
        onAction={onAdd}
        disabled={isOffline}
      />
    );
  }

  return (
    <View style={styles.container}>
      <VisitedProgress visited={visited} total={places.length} />
      <View style={styles.card}>
        {places.map((place, index) => (
          <PlaceRow
            key={place.id}
            place={place}
            stageId={stage.id}
            isFirst={index === 0}
            isOpen={openId === place.id}
            onToggleOpen={() =>
              setOpenId((current) => (current === place.id ? null : place.id))
            }
            onRemove={() => onRemove(place.id)}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  card: {
    paddingVertical: 4,
    borderRadius: GlobalStyles.radius.lg,
    backgroundColor: GlobalStyles.colors.surface,
    ...GlobalStyles.shadow.card,
  },
});

export default PlacesTab;
