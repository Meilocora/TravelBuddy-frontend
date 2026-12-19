import { ReactElement } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';

interface VideoPlayerProps {
  uri: string;
  style?: StyleProp<ViewStyle>;
  shouldPlay?: boolean;
}

/**
 * A video with the platform's controls. Replaces expo-av's <Video>, which
 * Expo removed in SDK 55. A new uri creates a new player, the old one is
 * released automatically.
 */
const VideoPlayer: React.FC<VideoPlayerProps> = ({
  uri,
  style,
  shouldPlay = false,
}): ReactElement => {
  const player = useVideoPlayer(uri, (newPlayer) => {
    if (shouldPlay) {
      newPlayer.play();
    }
  });

  return (
    <VideoView
      player={player}
      style={style}
      nativeControls
      contentFit='contain'
    />
  );
};

export default VideoPlayer;
