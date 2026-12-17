import { ReactElement, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';

import { Icons } from '../../../models';
import { GlobalStyles } from '../../../constants/styles';

interface PlaceThumbProps {
  imageUrl?: string;
  visited: boolean;
}

/** Photo of a place; a pin if there is none or it cannot be loaded. */
const PlaceThumb: React.FC<PlaceThumbProps> = ({
  imageUrl,
  visited,
}): ReactElement => {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [imageUrl]);

  return (
    <View style={[styles.thumb, visited && styles.visited]}>
      {imageUrl && !failed ? (
        <Image
          source={{ uri: imageUrl }}
          contentFit='cover'
          onError={() => setFailed(true)}
          style={[styles.image, visited && styles.imageVisited]}
        />
      ) : (
        <Ionicons
          name={Icons.location}
          size={20}
          color={
            visited ? GlobalStyles.colors.inkMuted : GlobalStyles.colors.primary
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  thumb: {
    width: 48,
    height: 48,
    borderRadius: GlobalStyles.radius.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GlobalStyles.colors.primarySoft,
  },
  visited: {
    backgroundColor: GlobalStyles.colors.surfaceMuted,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageVisited: {
    opacity: 0.6,
  },
});

export default PlaceThumb;
