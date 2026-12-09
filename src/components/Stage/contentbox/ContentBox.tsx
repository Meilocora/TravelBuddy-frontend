import { ReactElement, useContext } from 'react';
import { View, StyleSheet } from 'react-native';

import { Stage } from '../../../models';
import ContentHeader from './ContentHeader';
import { GlobalStyles } from '../../../constants/styles';
import MainContent from './MainContent';
import { validateIsOver } from '../../../utils';
import { StagesContext } from '../../../store/stages-context';

interface ContenBoxProps {
  stage: Stage;
  journeyId: number;
}

const ContentBox: React.FC<ContenBoxProps> = ({
  journeyId,
  stage,
}): ReactElement => {
  const stagesCtx = useContext(StagesContext);
  const isOver = validateIsOver(stage.scheduled_end_time);

  const handleOnPressHeader = (header: string) => {
    stagesCtx.setActiveHeaderHandler(stage.id, header.toLowerCase());
  };

  let contentHeaders = ['Transport', 'Places', 'Activities', 'Spendings'];

  return (
    <>
      <View
        style={[
          styles.contentHeaderContainer,
          isOver && styles.inactiveContentHeaderContainer,
        ]}
      >
        {contentHeaders.map((header) => {
          return (
            <ContentHeader
              onPress={handleOnPressHeader}
              title={header}
              key={header}
              headerStyle={
                stagesCtx.activeHeader.stageId === stage.id &&
                stagesCtx.activeHeader.header === header.toLowerCase()
                  ? styles.activeHeader
                  : {}
              }
            />
          );
        })}
      </View>
      <MainContent journeyId={journeyId} stage={stage} />
    </>
  );
};

const styles = StyleSheet.create({
  contentHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
    marginBottom: 10,
    paddingBottom: 5,
    borderBottomWidth: 2,
    borderBottomColor: GlobalStyles.colors.purpleAccent,
  },
  inactiveContentHeaderContainer: {
    borderBottomColor: GlobalStyles.colors.grayMedium,
  },
  activeHeader: {
    color: GlobalStyles.colors.purpleAccent,
    fontWeight: 'bold',
    fontSize: 18,
  },
  activeContainer: {
    backgroundColor: GlobalStyles.colors.amberAccent,
  },
});

export default ContentBox;
