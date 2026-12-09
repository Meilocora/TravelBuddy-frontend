import { StyleSheet, View, Text, Dimensions, Modal } from 'react-native';
import { useContext, useState } from 'react';

import { ButtonMode, ColorScheme, Stage } from '../../../models';
import Button from '../../UI/Button';
import PlacesSelection from '../ManageStage/PlacesSelection';
import { fetchavailablePlacesByCountry } from '../../../utils/http';
import PlacesListItem from '../../Locations/Places/PlacesListItem';
import { StagesContext } from '../../../store/stages-context';
import { useAppData } from '../../../hooks/useAppData';

interface PlacesElementProps {
  stage: Stage;
  handleAdd: (placeId: number) => void;
  handleDelete: (placeId: number) => void;
}

const PlacesElement: React.FC<PlacesElementProps> = ({
  stage,
  handleAdd,
  handleDelete,
}) => {
  const [openSelection, setOpenSelection] = useState(false);

  const stagesCtx = useContext(StagesContext);
  const { fetchStageCountryPlaceAndMediaData } = useAppData();

  const countryName = stage.country?.name ?? '';

  let defaultPlacesNames: string[] = [];
  if (stage.placesToVisit) {
    defaultPlacesNames = stage.placesToVisit.map((place) => place.name);
  }

  function handleToggleSelection() {
    setOpenSelection((prev) => !prev);
  }

  async function handleToggleFavourite(placeId: number) {
    fetchStageCountryPlaceAndMediaData();
  }

  async function handleToggleVisited(placeId: number) {
    fetchStageCountryPlaceAndMediaData();
  }

  return (
    <View style={styles.container}>
      {!stage.placesToVisit || stage.placesToVisit.length === 0 ? (
        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>No places selected...</Text>
        </View>
      ) : (
        <View>
          {stage.placesToVisit.map((place) => (
            <PlacesListItem
              key={place.id.toString()}
              place={place}
              onToggleFavorite={handleToggleFavourite}
              onToggleVisited={handleToggleVisited}
              onRemovePlace={handleDelete}
              stageId={stage.id}
            />
          ))}
        </View>
      )}

      <View style={styles.buttonContainer}>
        <Button
          onPress={handleToggleSelection}
          colorScheme={ColorScheme.complementary}
          mode={ButtonMode.flat}
        >
          Add Place
        </Button>
      </View>
      {openSelection && (
        <Modal visible={openSelection} transparent>
          <PlacesSelection
            chosenPlaces={defaultPlacesNames}
            countryName={countryName}
            onAddHandler={handleAdd}
            onRemoveHandler={handleDelete}
            onCloseModal={handleToggleSelection}
            onFetchRequest={() =>
              fetchavailablePlacesByCountry(stage.id, countryName)
            }
            stageId={stage.id}
          />
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  infoContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 16,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default PlacesElement;
