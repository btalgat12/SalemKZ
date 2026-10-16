import { Ionicons } from '@expo/vector-icons';
import { ResizeMode, Video } from 'expo-av';
import { useRouter } from 'expo-router';
import React from 'react';
import { Dimensions, Platform, SafeAreaView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { translate } from '../../constants/i18n';
import { useLanguageStore } from '../../store/languageStore';

const { width, height } = Dimensions.get('window');

export default function PromoScreen() {
  const router = useRouter();
  const language = useLanguageStore((state) => state.language);
  const t = (key: Parameters<typeof translate>[0]) => translate(key, language);

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      <Video
        style={styles.video}
        source={require('../../assets/promo.mp4')} // Убедись, что файл лежит в корневом assets
        resizeMode={ResizeMode.CONTAIN}
        shouldPlay
        isLooping={false}
        onPlaybackStatusUpdate={(status) => {
          if (status.isLoaded && status.didJustFinish) {
            router.replace('/(tabs)');
          }
        }}
      />

      <SafeAreaView style={styles.overlayContainer}>
        <TouchableOpacity style={styles.skipButton} onPress={() => router.replace('/(tabs)')} activeOpacity={0.8}>
          <Text style={styles.skipText}>{t('skip')}</Text>
          <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center'
  },
  video: { 
    width: width,
    height: height,
  },
  overlayContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
  skipButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 40,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(13, 43, 43, 0.6)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 76, 0.4)',
  },
  skipText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 4,
  },
});
