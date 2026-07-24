import './global.css';
import { StatusBar } from 'expo-status-bar';
import { useState, useEffect } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useColorScheme } from 'nativewind';

import TaskList from './components/TaskList';
import AddTaskModal from './components/AddTaskModal';
import WelcomeScreen from './components/WelcomeScreen';
import FilterBar from './components/FilterBar';
import BottomTabBar from './components/BottomTabBar';
import ShoppingListsScreen from './components/ShoppingListsScreen';
import HelpScreen from './components/HelpScreen';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const { colorScheme, toggleColorScheme } = useColorScheme();

  const [userName, setUserName] = useState(null);
  const [isNameLoading, setIsNameLoading] = useState(true);
  const [subtitleToggle, setSubtitleToggle] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('tasks');

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const storedName = await AsyncStorage.getItem('@userName');
        if (storedName) {
          setUserName(storedName);
        }
        const storedTasks = await AsyncStorage.getItem('@tasks');
        if (storedTasks) {
          const parsed = JSON.parse(storedTasks);
          // Validar que os dados são um array antes de setar
          if (Array.isArray(parsed)) {
            setTasks(parsed);
          } else {
            console.warn('Stored tasks is not an array, resetting...');
            await AsyncStorage.removeItem('@tasks');
          }
        }
      } catch (e) {
        console.error('Failed to load initial data, resetting storage...', e);
        // Se der erro no parse, limpar dados corrompidos para não travar novamente
        try {
          await AsyncStorage.removeItem('@tasks');
        } catch (cleanupError) {
          console.error('Failed to cleanup corrupted data', cleanupError);
        }
      } finally {
        setIsNameLoading(false);
      }
    };

    loadInitialData();
    requestNotificationPermissions();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') {
      if (colorScheme === 'dark') {
        document.documentElement.classList.add('dark');
        document.body.style.backgroundColor = '#030712'; // gray-950
      } else {
        document.documentElement.classList.remove('dark');
        document.body.style.backgroundColor = '#f9fafb'; // gray-50
      }
    }
  }, [colorScheme]);

  // Alternar subtítulo a cada 7 segundos
  useEffect(() => {
    const interval = setInterval(() => {
      setSubtitleToggle(prev => !prev);
    }, 7000);
    return () => clearInterval(interval);
  }, []);

  // Configurar categorias e escutas de notificação
  useEffect(() => {
    if (Platform.OS !== 'web') {
      Notifications.setNotificationCategoryAsync('task-alarm', [
        {
          identifier: 'complete-task',
          buttonTitle: 'Concluir Tarefa',
          options: {
            opensAppToForeground: true,
          },
        },
        {
          identifier: 'dismiss',
          buttonTitle: 'Fechar',
          options: {
            opensAppToForeground: false,
          },
        },
      ]);
    }

    const receivedSubscription = Notifications.addNotificationReceivedListener(notification => {
      const { title, body, data } = notification.request.content;
      const taskId = data?.taskId;
      
      Alert.alert(
        `Alarme: ${title}`,
        body,
        [
          {
            text: "Concluir Tarefa",
            onPress: () => {
              if (taskId) {
                handleCompleteTaskDirectly(taskId);
              }
            }
          },
          {
            text: "Fechar",
            style: "cancel"
          }
        ],
        { cancelable: false }
      );
    });

    const responseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
      const { actionIdentifier, notification } = response;
      const { title, body, data } = notification.request.content;
      const taskId = data?.taskId;

      if (actionIdentifier === 'complete-task') {
        if (taskId) {
          handleCompleteTaskDirectly(taskId);
          Alert.alert("Tarefa Concluída", `A tarefa "${title}" foi marcada como concluída.`);
        }
      } else if (actionIdentifier === 'dismiss') {
        // do nothing
      } else {
        if (taskId) {
          Alert.alert(
            `Alarme: ${title}`,
            body,
            [
              {
                text: "Concluir Tarefa",
                onPress: () => handleCompleteTaskDirectly(taskId)
              },
              {
                text: "Fechar",
                style: "cancel"
              }
            ],
            { cancelable: false }
          );
        }
      }
    });

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, []);

  const requestNotificationPermissions = async () => {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('alarms', {
        name: 'Alarmes de Tarefas',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
        sound: 'default',
        enableVibrate: true,
        bypassDnd: true,
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted' && Platform.OS !== 'web') {
      Alert.alert(
        'Permissão de Notificação',
        'As notificações estão desativadas. Para receber alertas de tarefas, ative-as nas configurações.'
      );
    }
  };

  const handleCompleteTaskDirectly = async (taskId) => {
    try {
      const storedTasks = await AsyncStorage.getItem('@tasks');
      if (storedTasks) {
        const parsed = JSON.parse(storedTasks);
        if (!Array.isArray(parsed)) return;
        const updated = parsed.map(t => {
          if (t.id === taskId) {
            if (t.notificationIds && t.notificationIds.length > 0) {
              t.notificationIds.forEach(id => {
                Notifications.cancelScheduledNotificationAsync(id).catch(err => console.log(err));
              });
            } else if (t.notificationId) {
              Notifications.cancelScheduledNotificationAsync(t.notificationId).catch(err => console.log(err));
            }
            return { ...t, completed: true };
          }
          return t;
        });
        await AsyncStorage.setItem('@tasks', JSON.stringify(updated));
        setTasks(updated);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const saveTasks = async (newTasks) => {
    try {
      await AsyncStorage.setItem('@tasks', JSON.stringify(newTasks));
      setTasks(newTasks);
    } catch (e) {
      console.error('Failed to save tasks', e);
    }
  };

  const handleAddTask = async (task) => {
    let notificationIds = [];
    
    // Agendar notificações (apenas em plataformas nativas)
    if (task.reminderDate && Platform.OS !== 'web') {
      const targetDate = new Date(task.reminderDate);
      
      const createTrigger = (dateToTrigger, recurrenceType) => {
        // Para notificações sem recorrência: usar intervalo em segundos
        if (!recurrenceType || recurrenceType === 'none') {
          const secondsUntil = Math.max(
            Math.round((dateToTrigger.getTime() - Date.now()) / 1000),
            1
          );
          return {
            type: 'timeInterval',
            seconds: secondsUntil,
            channelId: 'alarms',
          };
        }

        // Para notificações recorrentes: usar trigger de calendário
        const trigger = {
          type: 'calendar',
          repeats: true,
          hour: dateToTrigger.getHours(),
          minute: dateToTrigger.getMinutes(),
          channelId: 'alarms',
        };

        if (recurrenceType === 'daily') {
          // Apenas hora e minuto para repetição diária
        } else if (recurrenceType === 'weekly') {
          trigger.weekday = dateToTrigger.getDay() + 1; // 1 = Sunday
        } else if (recurrenceType === 'monthly') {
          trigger.day = dateToTrigger.getDate();
        } else if (recurrenceType === 'yearly') {
          trigger.month = dateToTrigger.getMonth() + 1; // 1-indexed (1 = January)
          trigger.day = dateToTrigger.getDate();
        }

        return trigger;
      };

      try {
        // 1. Notificação Principal
        const now = new Date();
        if ((task.recurrenceType && task.recurrenceType !== 'none') || targetDate > now) {
          const mainId = await Notifications.scheduleNotificationAsync({
            content: {
              title: "Lembrete: " + task.title,
              body: task.description || "Você tem uma tarefa programada para agora!",
              data: { taskId: task.id || Date.now().toString() },
              sound: true,
              priority: Notifications.AndroidNotificationPriority.MAX,
              categoryIdentifier: 'task-alarm',
              channelId: 'alarms',
            },
            trigger: createTrigger(targetDate, task.recurrenceType),
          });
          notificationIds.push(mainId);
        }

        // 2. Notificação 1 dia antes
        if (task.remindBefore) {
          const earlyDate = new Date(targetDate.getTime() - 24 * 60 * 60 * 1000);
          
          if ((task.recurrenceType && task.recurrenceType !== 'none') || earlyDate > new Date()) {
            const earlyId = await Notifications.scheduleNotificationAsync({
              content: {
                title: "Lembrete Amanhã: " + task.title,
                body: "Sua tarefa vence em exatamente 24 horas!",
                data: { taskId: task.id || Date.now().toString() },
                sound: true,
                priority: Notifications.AndroidNotificationPriority.MAX,
                categoryIdentifier: 'task-alarm',
                channelId: 'alarms',
              },
              trigger: createTrigger(earlyDate, task.recurrenceType),
            });
            notificationIds.push(earlyId);
          }
        }
      } catch (e) {
        console.error("Failed to schedule notification", e);
        Alert.alert("Aviso", "Não foi possível agendar a notificação: " + e.message);
      }
    }

    const newTasks = [...tasks, { ...task, id: Date.now().toString(), completed: false, notificationIds }];
    saveTasks(newTasks);
    setIsModalVisible(false);
  };

  const handleToggleTask = async (taskId) => {
    let tasksCopy = [...tasks];
    const taskIndex = tasksCopy.findIndex(t => t.id === taskId);
    if (taskIndex > -1) {
      const task = tasksCopy[taskIndex];
      task.completed = !task.completed;
      
      // Cancelar notificações se a tarefa for concluída (retrocompatibilidade para id único também)
      if (task.completed) {
        if (task.notificationIds && task.notificationIds.length > 0) {
          for (const id of task.notificationIds) {
            await Notifications.cancelScheduledNotificationAsync(id).catch(e => console.log(e));
          }
        } else if (task.notificationId) {
          await Notifications.cancelScheduledNotificationAsync(task.notificationId).catch(e => console.log(e));
        }
      }
      
      saveTasks(tasksCopy);
    }
  };

  const handleDeleteTask = (taskId) => {
    Alert.alert(
      "Excluir Tarefa",
      "Tem certeza que deseja excluir esta tarefa?",
      [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Excluir", 
          style: "destructive",
          onPress: async () => {
            const task = tasks.find(t => t.id === taskId);
            if (task) {
              if (task.notificationIds && task.notificationIds.length > 0) {
                for (const id of task.notificationIds) {
                  await Notifications.cancelScheduledNotificationAsync(id).catch(e => console.log(e));
                }
              } else if (task.notificationId) {
                await Notifications.cancelScheduledNotificationAsync(task.notificationId).catch(e => console.log(e));
              }
            }
            const newTasks = tasks.filter(t => t.id !== taskId);
            saveTasks(newTasks);
          }
        }
      ]
    );
  };

  const handleTestNotification = async () => {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Teste de Alarme 🚨",
          body: "Seu sistema de notificações e alarmes do aplicativo está funcionando perfeitamente!",
          sound: true,
          priority: Notifications.AndroidNotificationPriority.MAX,
          categoryIdentifier: 'task-alarm',
          channelId: 'alarms',
        },
        trigger: {
          type: 'timeInterval',
          seconds: 5,
          channelId: 'alarms',
        },
      });
      Alert.alert(
        "Teste Agendado",
        "Uma notificação de teste foi programada para disparar em 5 segundos.\n\nBloqueie a tela do celular ou saia do aplicativo para testar o alarme recebido em segundo plano!"
      );
    } catch (e) {
      console.error(e);
      Alert.alert("Erro no Teste", "Falha ao agendar teste: " + e.message);
    }
  };

  const getGreeting = (name) => {
    const hr = new Date().getHours();
    const displayName = name || "você";
    if (hr >= 5 && hr < 12) {
      return `Bom dia, ${displayName}!`;
    } else if (hr >= 12 && hr < 18) {
      return `Boa tarde, ${displayName}!`;
    } else {
      return `Boa noite, ${displayName}!`;
    }
  };

  const filteredTasks = tasks.filter(task => {
    if (activeFilter === 'all') {
      return true;
    }
    if (activeFilter === 'daily') {
      return task.recurrenceType === 'daily';
    }
    if (activeFilter === 'monthly') {
      return task.recurrenceType === 'monthly';
    }
    if (activeFilter === 'yearly') {
      return task.recurrenceType === 'yearly';
    }
    return true;
  });

  if (isNameLoading) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50 dark:bg-gray-950">
        <Text className="text-gray-500 dark:text-gray-400 font-medium">Carregando...</Text>
      </View>
    );
  }

  if (!userName) {
    return <WelcomeScreen onNameSaved={(name) => setUserName(name)} />;
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-950 transition-colors duration-300">
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <View className="flex-1 px-6 pt-16 pb-24">
        {activeTab === 'tasks' ? (
          <>
            <View className="flex-row justify-between items-center mb-6">
              <View className="flex-1 mr-4">
                <Text className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight" numberOfLines={1}>
                  {userName}
                </Text>
                <Text className="text-gray-500 dark:text-gray-400 font-medium mt-1" numberOfLines={1}>
                  {subtitleToggle ? getGreeting(userName) : "Vamos Organizar Suas Tarefas!"}
                </Text>
              </View>
              <View className="flex-row gap-3">
                <TouchableOpacity 
                  className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800"
                  onPress={toggleColorScheme}
                >
                  <Ionicons name={colorScheme === 'dark' ? 'sunny' : 'moon'} size={24} color={colorScheme === 'dark' ? '#FBBF24' : '#4F46E5'} />
                </TouchableOpacity>
                <TouchableOpacity 
                  className="bg-indigo-600 dark:bg-indigo-500 p-4 rounded-2xl shadow-xl shadow-indigo-600/30"
                  onPress={() => setIsModalVisible(true)}
                >
                  <Ionicons name="add" size={24} color="white" />
                </TouchableOpacity>
              </View>
            </View>

            <FilterBar activeFilter={activeFilter} onChangeFilter={setActiveFilter} />

            <TaskList 
              tasks={filteredTasks} 
              onToggle={handleToggleTask} 
              onDelete={handleDeleteTask} 
            />
          </>
        ) : activeTab === 'shopping' ? (
          <ShoppingListsScreen />
        ) : (
          <HelpScreen onTestNotification={handleTestNotification} />
        )}
      </View>

      <AddTaskModal 
        visible={isModalVisible} 
        onClose={() => setIsModalVisible(false)} 
        onAdd={handleAddTask} 
      />

      <BottomTabBar activeTab={activeTab} onTabChange={setActiveTab} />
    </SafeAreaView>
  );
}
