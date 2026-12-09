import React, { ReactElement, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  Text,
  StyleProp,
  TextStyle,
} from 'react-native';
import OutsidePressHandler from 'react-native-outside-press';

import ListItem from '../UI/search/ListItem';
import Button from '../UI/Button';
import { ButtonMode, ColorScheme, Journey, MapType } from '../../models';
import { GlobalStyles } from '../../constants/styles';

export interface StageData {
  stageType: 'Journey' | 'Stage';
  id: number;
  name: string;
}

interface MapScopeSelectorProps {
  onChangeMapScope: (mapScope: StageData) => void;
  journey: Journey;
  value: StageData;
  mapType: MapType;
}

const MapScopeSelector: React.FC<MapScopeSelectorProps> = ({
  onChangeMapScope,
  journey,
  value,
  mapType,
}): ReactElement => {
  const [openSelection, setOpenSelection] = useState(false);

  let subtitle: StyleProp<TextStyle> = {
    fontSize: 14,
    fontStyle: 'italic',
    fontWeight: 'bold',
    textAlign: 'center',
    color: GlobalStyles.colors.grayDark,
  };
  if (mapType !== 'standard') {
    subtitle.color = GlobalStyles.colors.graySoft;
  }

  const selectedStageName =
    value.stageType === 'Stage' ? value.name : 'All stages';

  // Stages of the journey in their order, without the shown one
  const selectableStages: StageData[] = (journey?.stages ?? [])
    .filter((stage) => !(value.stageType === 'Stage' && stage.id === value.id))
    .map((stage) => ({
      stageType: 'Stage',
      id: stage.id,
      name: `${stage.position}. ${stage.title}`,
    }));

  function handleOpenModal() {
    setOpenSelection(selectableStages.length > 0);
  }

  function handlePressListElement(item: StageData) {
    setOpenSelection(false);
    const stage = journey.stages?.find((stage) => stage.id === item.id);
    onChangeMapScope({
      stageType: 'Stage',
      id: item.id,
      name: stage?.title ?? item.name,
    });
  }

  function handlePressClear() {
    onChangeMapScope({
      id: journey.id,
      name: journey.name,
      stageType: 'Journey',
    });
    setOpenSelection(false);
  }

  function handlePressOutside() {
    setOpenSelection(false);
  }

  return (
    <View style={styles.root}>
      <View style={styles.container}>
        <View style={styles.innerContainer}>
          <View style={styles.row}>
            <View style={styles.element}>
              <Text style={subtitle}>Journey</Text>
              <Pressable onPress={() => {}} style={styles.headerContainer}>
                <Text style={styles.header} numberOfLines={1}>
                  {journey.name}
                </Text>
              </Pressable>
            </View>
            <View style={styles.element}>
              <Text style={subtitle}>Stage</Text>
              <Pressable
                onPress={handleOpenModal}
                style={[
                  styles.headerContainer,
                  openSelection && styles.activeHeader,
                ]}
              >
                <Text style={styles.header} numberOfLines={1}>
                  {selectedStageName}
                </Text>
              </Pressable>
              {openSelection && (
                <OutsidePressHandler onOutsidePress={handlePressOutside}>
                  <View style={styles.listContainer}>
                    <ScrollView style={styles.list}>
                      {selectableStages.map((item: StageData) => (
                        <ListItem
                          key={item.id}
                          onPress={() => handlePressListElement(item)}
                          textStyles={styles.listItemText}
                          containerStyles={styles.listItemContainer}
                        >
                          {item.name}
                        </ListItem>
                      ))}
                    </ScrollView>
                    {value.stageType === 'Stage' && (
                      <Button
                        colorScheme={ColorScheme.neutral}
                        mode={ButtonMode.flat}
                        onPress={handlePressClear}
                        style={styles.button}
                        textStyle={styles.buttonText}
                      >
                        Clear
                      </Button>
                    )}
                  </View>
                </OutsidePressHandler>
              )}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'stretch',
    position: 'absolute',
  },
  container: {
    zIndex: 2,
    flexDirection: 'row',
  },
  innerContainer: {
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    flexWrap: 'wrap',
  },
  element: {
    flexBasis: '32%',
    alignSelf: 'flex-start',
    marginHorizontal: 2,
  },
  headerContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 5,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  activeHeader: {
    borderBottomWidth: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  header: {
    textAlign: 'left',
    fontSize: 14,
  },
  errorText: {
    fontSize: 16,
    color: GlobalStyles.colors.error200,
    fontStyle: 'italic',
  },
  listContainer: {
    backgroundColor: 'white',
    borderColor: GlobalStyles.colors.grayDark,
    borderWidth: 1,
    borderTopWidth: 0,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    maxWidth: 150,
    maxHeight: 200,
  },
  list: {
    borderBottomWidth: 1,
  },
  listItemContainer: {
    marginTop: 0,
    padding: 0,
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: GlobalStyles.colors.graySoft,
    borderColor: GlobalStyles.colors.grayDark,
  },
  listItemText: {
    fontSize: 14,
    color: GlobalStyles.colors.grayDark,
  },
  button: {
    alignSelf: 'center',
    marginVertical: 0,
  },
  buttonText: {
    color: GlobalStyles.colors.grayDark,
  },
});

export default MapScopeSelector;
