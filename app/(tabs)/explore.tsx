import { useState, useEffect } from 'react';
import { StyleSheet, FlatList, TouchableOpacity, Modal, View, TextInput, Button } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { FontAwesome5 } from '@expo/vector-icons';

interface Timer {
  id: string;
  name: string;
  intervals: number[];
  repetitions: number;
}

const TIMERS_STORAGE_KEY = 'timers';

export default function TimerListScreen() {
  const [timers, setTimers] = useState<Timer[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newTimerName, setNewTimerName] = useState('');
  const router = useRouter();

  useEffect(() => {
    const loadTimers = async () => {
      try {
        const storedTimers = await AsyncStorage.getItem(TIMERS_STORAGE_KEY);
        if (storedTimers !== null) {
          setTimers(JSON.parse(storedTimers));
        }
      } catch (error) {
        console.error('Failed to load timers from storage', error);
      }
    };

    loadTimers();
  }, []);

  useEffect(() => {
    const saveTimers = async () => {
      try {
        await AsyncStorage.setItem(TIMERS_STORAGE_KEY, JSON.stringify(timers));
      } catch (error) {
        console.error('Failed to save timers to storage', error);
      }
    };

    saveTimers();
  }, [timers]);

  const handleSelectTimer = (timer: Timer) => {
    router.push({ pathname: '/timer', params: { timer: JSON.stringify(timer) } });
  };

  const handleSaveTimer = () => {
    if (newTimerName.trim()) {
      const newTimer: Timer = {
        id: String(Date.now()), // Use timestamp for unique ID
        name: newTimerName,
        intervals: [60], // Default interval
        repetitions: 1, // Default repetitions
      };
      setTimers([...timers, newTimer]);
      setNewTimerName('');
      setModalVisible(false);
    }
  };

  const renderItem = ({ item }: { item: Timer }) => (
    <TouchableOpacity style={styles.itemContainer} onPress={() => handleSelectTimer(item)}>
      <ThemedText style={styles.itemText}>{item.name}</ThemedText>
      <FontAwesome5 name="chevron-right" size={20} color="rgba(255, 255, 255, 0.5)" />
    </TouchableOpacity>
  );

  return (
    <LinearGradient
      colors={['#1D3D47', '#000000']}
      style={styles.container}
    >
      <ThemedText style={styles.title}>Мои таймеры</ThemedText>
      <FlatList
        data={timers}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        style={styles.list}
      />
      <View style={styles.createButtonContainer}>
        <TouchableOpacity style={styles.createButton} onPress={() => setModalVisible(true)}>
            <FontAwesome5 name="plus" size={24} color="white" />
        </TouchableOpacity>
      </View>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <ThemedText style={styles.modalTitle}>Новый таймер</ThemedText>
            <TextInput
              style={styles.input}
              placeholder="Название таймера"
              value={newTimerName}
              onChangeText={setNewTimerName}
              placeholderTextColor="#999"
            />
            <View style={styles.modalButtonContainer}>
                <TouchableOpacity style={styles.modalButton} onPress={() => setModalVisible(false)}>
                    <ThemedText style={{color: 'white'}}>Отмена</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalButton} onPress={handleSaveTimer}>
                    <ThemedText style={{color: 'white'}}>Сохранить</ThemedText>
                </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    marginBottom: 10,
  },
  itemText: {
    fontSize: 18,
    color: '#fff',
  },
  createButtonContainer: {
    position: 'absolute',
    bottom: 60,
    alignSelf: 'center'
  },
  createButton: {
    backgroundColor: '#2D8CFF',
    padding: 20,
    borderRadius: 50,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 2,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#1D3D47',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 22,
    color: '#fff',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 16,
    marginBottom: 20,
    fontSize: 16,
    color: '#fff',
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  }
});
