import { useState, useEffect } from 'react';
import { StyleSheet, View, FlatList, TouchableOpacity, Button } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { FontAwesome5 } from '@expo/vector-icons';

const SOUNDS = [
  { id: 'short-whistle', name: 'Короткий свисток', require: require('@/assets/sounds/short-whistle.mp3') },
  { id: 'long-whistle', name: 'Длинный свисток', require: require('@/assets/sounds/long-whistle.mp3') },
  { id: 'start-stop', name: 'Старт-стоп', require: require('@/assets/sounds/start-stop.mp3') },
];

const SELECTED_SOUND_STORAGE_KEY = 'selected_sound';

export default function SettingsScreen() {
  const [selectedSound, setSelectedSound] = useState(SOUNDS[0].id);
  const router = useRouter();

  useEffect(() => {
    const loadSelectedSound = async () => {
      try {
        const storedSound = await AsyncStorage.getItem(SELECTED_SOUND_STORAGE_KEY);
        if (storedSound !== null) {
          setSelectedSound(storedSound);
        }
      } catch (error) {
        console.error('Failed to load selected sound from storage', error);
      }
    };

    loadSelectedSound();
  }, []);

  const handleSelectSound = async (soundId: string) => {
    setSelectedSound(soundId);
    try {
      await AsyncStorage.setItem(SELECTED_SOUND_STORAGE_KEY, soundId);
    } catch (error) {
      console.error('Failed to save selected sound to storage', error);
    }
  };

  const renderItem = ({ item }: { item: typeof SOUNDS[0] }) => (
    <TouchableOpacity
      style={[styles.itemContainer, selectedSound === item.id && styles.selectedItem]}
      onPress={() => handleSelectSound(item.id)}
    >
      <ThemedText style={styles.itemText}>{item.name}</ThemedText>
      {selectedSound === item.id && <FontAwesome5 name="check" size={20} color="#fff" />}
    </TouchableOpacity>
  );

  return (
    <LinearGradient
      colors={['#1D3D47', '#000000']}
      style={styles.container}
    >
      <ThemedText style={styles.title}>Выберите звук</ThemedText>
      <FlatList
        data={SOUNDS}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        style={styles.list}
      />
      <View style={styles.backButtonContainer}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <FontAwesome5 name="arrow-left" size={24} color="white" />
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 80,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 30,
  },
  list: {
    width: '100%',
  },
  itemContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
  },
  selectedItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  itemText: {
    fontSize: 18,
    color: '#fff',
  },
  backButtonContainer: {
    position: 'absolute',
    bottom: 60,
    alignSelf: 'center'
  },
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 20,
    borderRadius: 50,
  },
});
