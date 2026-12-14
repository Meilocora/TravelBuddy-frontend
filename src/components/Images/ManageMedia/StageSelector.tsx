import React, { ReactElement, useContext, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { GlobalStyles } from '../../../constants/styles';
import { Icons, Stage } from '../../../models';
import Input from '../../UI/form/Input';
import StageSelectorList from './StageSelectorList';
import { StagesContext } from '../../../store/stages-context';
import IconButton from '../../UI/IconButton';

interface StageSelectorProps {
  onChangeStage: (stageId: number | undefined) => void;
  invalid: boolean;
  defaultValue: number | undefined;
  errors: string[];
  disabled?: boolean;
}

const StageSelector: React.FC<StageSelectorProps> = ({
  onChangeStage,
  invalid,
  defaultValue,
  errors,
  disabled,
}): ReactElement => {
  const [openSelection, setOpenSelection] = useState(false);
  const stagesCtx = useContext(StagesContext);

  let stage: Stage | undefined;
  if (defaultValue) {
    stage = stagesCtx.findStage(defaultValue);
  }

  function handleOpenModal() {
    setOpenSelection(true);
  }

  return (
    <>
      <StageSelectorList
        visible={openSelection}
        defaultValue={stage || ''}
        onCancel={() => setOpenSelection(false)}
        onChangeStage={onChangeStage}
      />

      <View style={styles.container}>
        <View>
          <Pressable onPress={handleOpenModal} disabled={disabled}>
            <Input
              maxLength={12}
              label='Stage'
              errors={errors}
              textInputConfig={{
                value: stage ? stage.title : '',
                readOnly: true,
                textAlign: 'left',
              }}
            />
          </Pressable>
          {defaultValue && (
            <IconButton
              icon={Icons.delete}
              onPress={() => onChangeStage(undefined)}
              style={styles.deleteButton}
              color={GlobalStyles.colors.surfaceMuted}
              disabled={disabled}
            />
          )}
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  outside: {
    flex: 1,
    height: '100%',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  deleteButton: {
    position: 'absolute',
    right: -4,
    bottom: 10,
  },
});

export default StageSelector;
