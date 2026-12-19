import { ReactElement, useContext, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import IconButton from '../IconButton';
import VideoPlayer from '../VideoPlayer';
import { Icons, StackParamList } from '../../../models';
import { UserContext } from '../../../store/user-context';
import { GlobalStyles } from '../../../constants/styles';
import InAppCameraModal, { CameraCapture } from '../../Images/InAppCameraModal';
import GalleryPickerModal from '../../Images/GalleryPicker/GalleryPickerModal';
import { GalleryAsset, loadImportItems } from '../../../utils/gallery';

interface CustomMediumPickerProps {
  defaultValue: string;
  defaultMediumType?: 'image' | 'video' | undefined;
  favorite: boolean;
  setFavorite: () => void;
  addMedium: (
    url: string,
    mediumType: 'image' | 'video',
    duration?: number,
    lat?: number,
    lng?: number,
    timestamp?: Date,
    assetId?: string,
  ) => void;
  editing: boolean;
  setPickedMedium: (boolean: boolean) => void;
  disabled: boolean;
}

const CustomMediumPicker: React.FC<CustomMediumPickerProps> = ({
  defaultValue,
  defaultMediumType = 'image',
  favorite,
  setFavorite,
  addMedium,
  editing,
  setPickedMedium,
  disabled,
}): ReactElement => {
  const [url, setUrl] = useState<string | undefined>(defaultValue);
  const [mediumType, setMediumType] = useState<'video' | 'image' | undefined>(
    defaultMediumType,
  );
  const [isFav, setIsFav] = useState(favorite);

  const userCtx = useContext(UserContext);

  const { width } = useWindowDimensions();
  const imageSize = width * 0.95;

  const [cameraVisible, setCameraVisible] = useState(false);
  const [cameraMode, setCameraMode] = useState<'photo' | 'video'>('photo');
  const [galleryVisible, setGalleryVisible] = useState(false);

  const navigation = useNavigation<NativeStackNavigationProp<StackParamList>>();

  function openPhotoCamera() {
    setCameraMode('photo');
    setCameraVisible(true);
  }
  function openVideoCamera() {
    setCameraMode('video');
    setCameraVisible(true);
  }

  function handleCaptured(capture: CameraCapture) {
    let lat: number | undefined;
    let lng: number | undefined;

    if (
      userCtx.currentLocation &&
      typeof userCtx.currentLocation.latitude === 'number' &&
      typeof userCtx.currentLocation.longitude === 'number'
    ) {
      lat = userCtx.currentLocation.latitude;
      lng = userCtx.currentLocation.longitude;
    }

    if (capture.type === 'image') {
      setPickedMedium(false);
      setMediumType('image');
      setUrl(capture.uri);
      addMedium(capture.uri, 'image', undefined, lat, lng);
    } else {
      setPickedMedium(false);
      setMediumType('video');
      setUrl(capture.uri);
      addMedium(capture.uri, 'video', capture.duration, lat, lng);
    }
  }

  async function handleGalleryConfirm(assets: GalleryAsset[]) {
    setGalleryVisible(false);
    if (assets.length > 1) {
      // Several media get their own review screen instead of this form.
      navigation.navigate('ImportMedia', { assets });
      return;
    }

    const [item] = await loadImportItems(assets);
    if (!item) return;
    setPickedMedium(true);
    setMediumType(item.mediumType);
    setUrl(item.uri);
    addMedium(
      item.uri,
      item.mediumType,
      item.duration,
      item.latitude,
      item.longitude,
      item.timestamp,
      item.assetId,
    );
  }

  function handlePressFavorite() {
    setIsFav((prevValue) => !prevValue);
    setFavorite();
  }

  return (
    <View style={styles.container}>
      <InAppCameraModal
        visible={cameraVisible}
        mode={cameraMode}
        onClose={() => setCameraVisible(false)}
        onCaptured={handleCaptured}
      />

      <GalleryPickerModal
        visible={galleryVisible}
        onClose={() => setGalleryVisible(false)}
        onConfirm={handleGalleryConfirm}
      />

      <View
        style={[styles.imageContainer, { width: imageSize, height: imageSize }]}
      >
        {url ? (
          <View style={styles.mediumContainer}>
            {mediumType === 'image' ? (
              <Image
                source={{ uri: url }}
                resizeMode='cover'
                style={{ flex: 1 }}
              />
            ) : (
              <VideoPlayer uri={url} style={styles.video} />
            )}
            <IconButton
              icon={isFav ? Icons.heartFilled : Icons.heartOutline}
              onPress={handlePressFavorite}
              color='red'
              containerStyle={styles.icon}
              size={46}
              disabled={disabled}
            />
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <Image
              source={require('../../../../assets/image_picker.png')}
              resizeMode='cover'
              style={{ flex: 1, width: '100%', height: '100%', opacity: 0.5 }}
            />
          </View>
        )}
      </View>
      {!editing && (
        <View style={styles.buttonsRow}>
          <IconButton
            icon={Icons.folderOpen}
            onPress={() => setGalleryVisible(true)}
            color={
              url ? GlobalStyles.colors.surfaceMuted : GlobalStyles.colors.ink
            }
            containerStyle={url ? styles.iconContainer : undefined}
            size={32}
            disabled={disabled}
          />
          <IconButton
            icon={Icons.cameraOutline}
            onPress={openPhotoCamera}
            color={
              url ? GlobalStyles.colors.surfaceMuted : GlobalStyles.colors.ink
            }
            containerStyle={url ? styles.iconContainer : undefined}
            size={32}
            disabled={disabled}
          />
          <IconButton
            icon={Icons.videocam}
            onPress={openVideoCamera}
            color={
              url ? GlobalStyles.colors.surfaceMuted : GlobalStyles.colors.ink
            }
            containerStyle={url ? styles.iconContainer : undefined}
            size={32}
            disabled={disabled}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, marginTop: 40, marginBottom: 20 },
  imageContainer: {
    marginHorizontal: 'auto',
    borderWidth: 1,
    borderRadius: 25,
    overflow: 'hidden',
  },
  mediumContainer: {
    flex: 1,
    backgroundColor: GlobalStyles.colors.inkMuted,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  iconContainer: {
    backgroundColor: GlobalStyles.colors.ink,
    borderRadius: 15,
    padding: 4,
  },
  activeIcon: {
    color: 'red',
  },
  icon: {
    position: 'absolute',
    zIndex: 2,
    bottom: 10,
    right: 10,
  },
  buttonsRow: {
    position: 'absolute',
    bottom: 4,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
  },
});

export default CustomMediumPicker;
