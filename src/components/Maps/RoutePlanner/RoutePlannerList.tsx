import { ReactElement, useState } from 'react';
import { ListRenderItemInfo, StyleSheet, View } from 'react-native';
import ReorderableList, {
  ReorderableListReorderEvent,
  reorderItems,
  useIsActive,
  useReorderableDrag,
} from 'react-native-reorderable-list';

import { GlobalStyles } from '../../../constants/styles';
import { ColorScheme, Location } from '../../../models';
import Button from '../../UI/Button';
import RoutePlannerListElement from './RoutePlannerListElement';
import LocationsSelectionModal from './LocationsSelectionModal';

interface RouteRowProps {
  name: string;
  index: number;
  count: number;
  onPress: (index: number) => void;
  onRemove: (name: string) => void;
}

// The drag hooks only work inside a list cell, so each row is its own component.
const RouteRow: React.FC<RouteRowProps> = ({
  name,
  index,
  count,
  onPress,
  onRemove,
}): ReactElement => {
  const drag = useReorderableDrag();
  const isActive = useIsActive();
  return (
    <>
      <RoutePlannerListElement
        name={name}
        onPress={() => onPress(index + 1)}
        onRemove={onRemove}
        onLongPress={drag}
        subtitle={
          index === 0 ? 'Origin' : index === count - 1 ? 'Destination' : ''
        }
        isActive={isActive}
        index={index}
      />
      {index !== count - 1 && <View style={styles.seperator}></View>}
    </>
  );
};

interface RoutePlannerListProps {
  locations: Location[];
  routeElements: string[];
  onAddElement: (loc: string, index: number) => void;
  onRemoveElement: (loc: string) => void;
  onSwitchElements: (locs: string[]) => void;
}

const RoutePlannerList: React.FC<RoutePlannerListProps> = ({
  locations,
  routeElements,
  onAddElement,
  onRemoveElement,
  onSwitchElements,
}): ReactElement => {
  const [showModal, setShowModal] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const choosableLocations = locations.filter(
    (loc) => !routeElements.includes(loc.data.name)
  );

  function handlePressButton() {
    setCurrentIndex(99);
    setShowModal(true);
  }

  function handlePressElement(index: number) {
    setCurrentIndex(index);
    setShowModal(true);
  }

  function handleAddElement(name: string) {
    onAddElement(name, currentIndex);
    setShowModal(false);
  }

  function handleRemoveElement(name: string) {
    onRemoveElement(name);
  }

  function handleReorder({ from, to }: ReorderableListReorderEvent) {
    onSwitchElements(reorderItems(routeElements, from, to));
  }

  function renderRouteElement({ item, index }: ListRenderItemInfo<string>) {
    return (
      <RouteRow
        name={item}
        index={index}
        count={routeElements.length}
        onPress={handlePressElement}
        onRemove={handleRemoveElement}
      />
    );
  }

  return (
    <>
      {showModal && (
        <LocationsSelectionModal
          choosableLocations={choosableLocations}
          handleAddElement={handleAddElement}
          setShowModal={setShowModal}
          showModal={showModal}
        />
      )}
      {routeElements.length < 2 && (
        <>
          <RoutePlannerListElement
            name={routeElements[0] || ''}
            subtitle={'Origin'}
            onPress={() => handlePressElement(0)}
            onRemove={handleRemoveElement}
            onLongPress={() => {}}
            index={0}
          />
          <RoutePlannerListElement
            name={routeElements[1] || ''}
            subtitle={'Destination'}
            onPress={() => handlePressElement(1)}
            onRemove={handleRemoveElement}
            onLongPress={() => {}}
            index={1}
          />
        </>
      )}
      {!showModal && routeElements.length > 1 && (
        <ReorderableList
          data={routeElements}
          style={styles.list}
          keyExtractor={(item) => item}
          renderItem={renderRouteElement}
          onReorder={handleReorder}
          shouldUpdateActiveItem
        />
      )}
      {routeElements.length > 1 && routeElements.length < 25 && (
        <Button
          onPress={handlePressButton}
          colorScheme={ColorScheme.neutral}
          style={styles.stopoverButton}
          textStyle={styles.stopoverButtonText}
        >
          Add Stopover
        </Button>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  seperator: {
    width: '45%',
    height: 12,
    alignSelf: 'flex-start',
    borderRightWidth: 2,
    borderColor: GlobalStyles.colors.inkMuted,
  },
  iconContainer: {
    marginVertical: 4,
    paddingVertical: 0,
  },
  icon: {
    justifyContent: 'center',
    marginHorizontal: 'auto',
  },
  stopoverButton: {
    marginHorizontal: 'auto',
    marginTop: 12,
  },
  stopoverButtonText: {
    fontSize: 14,
  },
  list: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
    maxHeight: 400,
  },
});

export default RoutePlannerList;
