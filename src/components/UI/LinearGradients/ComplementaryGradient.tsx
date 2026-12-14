import { GlobalStyles } from '../../../constants/styles';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactElement } from 'react';

const ComplementaryGradient: React.FC = (): ReactElement => {
  return (
    <LinearGradient
      style={{
        height: '100%',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      }}
      colors={[GlobalStyles.colors.bg, GlobalStyles.colors.bg]}
    />
  );
};

export default ComplementaryGradient;
