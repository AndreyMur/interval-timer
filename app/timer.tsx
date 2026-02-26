import { useState, useEffect } from 'react';
import { StyleSheet, View, Platform, TouchableOpacity } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { LinearGradient } from 'expo-linear-gradient';
import { FontAwesome5 } from '@expo/vector-icons';

// Correctly configure the notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true, // Added to fix the behavior type error
    shouldShowList: false, // Added to fix the behavior type error
  }),
});

interface Timer {
  id: string;
  name: string;
  intervals: number[];
  repetitions: number;
}

const SOUNDS = [
  { id: 'short-whistle', name: 'Короткий свисток', require: require('@/assets/sounds/short-whistle.mp3') },
  { id: 'long-whistle', name: 'Длинный свисток', require: require('@/assets/sounds/long-whistle.mp3') },
  { id: 'start-stop', name: 'Старт-стоп', require: require('@/assets/sounds/start-stop.mp3') },
];

const SELECTED_SOUND_STORAGE_KEY = 'selected_sound';

export default function TimerScreen() {
  const { timer: timerString } = useLocalSearchParams();
  const timer: Timer = JSON.parse(timerString as string);
  const router = useRouter();

  const [currentIntervalIndex, setCurrentIntervalIndex] = useState(0);
  const [remainingTime, setRemainingTime] = useState(timer.intervals[0]);
  const [repetitions, setRepetitions] = useState(timer.repetitions);
  const [isPaused, setIsPaused] = useState(false);
  const [sound, setSound] = useState<Audio.Sound>();
  const [selectedSoundId, setSelectedSoundId] = useState(SOUNDS[0].id);

  // Refactored notification subscription management
  useEffect(() => {
    registerForPushNotificationsAsync();

    const notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
    });

    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification response received:', response);
    });

    // Cleanup subscriptions using the .remove() method
    return () => {
      notificationListener.remove();
      responseListener.remove();
    };
  }, []);

  useEffect(() => {
    const loadSelectedSound = async () => {
      try {
        const storedSound = await AsyncStorage.getItem(SELECTED_SOUND_STORAGE_KEY);
        if (storedSound !== null) {
          setSelectedSoundId(storedSound);
        }
      } catch (error) {
        console.error('Failed to load selected sound from storage', error);
      }
    };

    loadSelectedSound();
  }, []);

  useEffect(() => {
    if (!isPaused) {
      const intervalId = setInterval(() => {
        setRemainingTime(prevTime => prevTime > 0 ? prevTime - 1 : 0);
      }, 1000);

      return () => clearInterval(intervalId);
    }
  }, [isPaused, remainingTime]);

  useEffect(() => {
    if (remainingTime === 1) { // Schedule notification 1 second before interval ends
      schedulePushNotification();
    } 
    if (remainingTime === 0) {
      playSound();
      if (currentIntervalIndex < timer.intervals.length - 1) {
        setCurrentIntervalIndex(currentIntervalIndex + 1);
        setRemainingTime(timer.intervals[currentIntervalIndex + 1]);
      } else if (repetitions > 1) {
        setRepetitions(repetitions - 1);
        setCurrentIntervalIndex(0);
        setRemainingTime(timer.intervals[0]);
      } else {
        setIsPaused(true);
      }
    }
  }, [remainingTime, currentIntervalIndex, timer.intervals, repetitions]);

  async function playSound() {
    const soundToPlay = SOUNDS.find(s => s.id === selectedSoundId) || SOUNDS[0];
    const { sound } = await Audio.Sound.createAsync(soundToPlay.require);
    setSound(sound);
    await sound.playAsync();
  }

  useEffect(() => {
    return sound
      ? () => {
          sound.unloadAsync();
        }
      : undefined;
  }, [sound]);

  const handlePauseResume = () => {
    setIsPaused(!isPaused);
  };

  const handleRepeat = () => {
    setRepetitions(timer.repetitions);
    setCurrentIntervalIndex(0);
    setRemainingTime(timer.intervals[0]);
    setIsPaused(false);
  };

  const handleExit = () => {
    router.push('/(tabs)/explore');
  };

  const handleSettings = () => {
    router.push('/settings');
  };

  return (
    <LinearGradient
      colors={['#1D3D47', '#000000']}
      style={styles.container}
    >
      <ThemedText style={styles.timerText}>{remainingTime}</ThemedText>
      <ThemedText style={styles.repsText}>Повторения: {repetitions}</ThemedText>
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={handlePauseResume}>
          <FontAwesome5 name={isPaused ? "play" : "pause"} size={24} color="white" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={handleRepeat}>
          <FontAwesome5 name="redo" size={24} color="white" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={handleExit}>
          <FontAwesome5 name="stop" size={24} color="white" />
        </TouchableOpacity>
      </View>
      <View style={styles.settingsButtonContainer}>
        <TouchableOpacity style={styles.settingsButton} onPress={handleSettings}>
          <FontAwesome5 name="cog" size={24} color="white" />
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

// Correctly set the trigger type for time interval
async function schedulePushNotification() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Интервал завершен!",
      body: 'Время для следующего раунда!',
    },
    trigger: { 
      seconds: 1,
    } as Notifications.NotificationTriggerInput,
  });
}


async function registerForPushNotificationsAsync() {
  let token;
  if (Device.isDevice) {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      alert('Failed to get push token for push notification!');
      return;
    }
    try {
      token = (await Notifications.getExpoPushTokenAsync()).data;
      console.log(token);
    } catch (error) {
      console.error("Failed to get push token", error);
    }
  } else {
    alert('Must use physical device for Push Notifications');
  }

  return token;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timerText: {
    fontSize: 120,
    color: '#fff',
    marginBottom: 20,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
  },
  repsText: {
    fontSize: 28,
    color: '#fff',
    marginBottom: 60,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '80%',
    marginBottom: 20,
  },
  button: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 20,
    borderRadius: 50,
  },
  settingsButtonContainer: {
    position: 'absolute',
    bottom: 60,
  },
  settingsButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 15,
    borderRadius: 50,
  },
});
