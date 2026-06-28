import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { TouchableOpacity } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import HomeScreen from '../screens/HomeScreen';
import BookChaptersScreen from '../screens/BookChaptersScreen';
import ChapterReaderScreen from '../screens/ChapterReaderScreen';
import SearchScreen from '../screens/SearchScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import SettingsScreen from '../screens/SettingsScreen';
import CustomTabBar from '../components/CustomTabBar';
import type { BookEntry } from '../data/types';

type HomeStackParamList = {
  Home: undefined;
  BookChapters: { bookEntry: BookEntry };
  ChapterReader: { bookFile: string; chapterIndex: number; verse?: number };
  Settings: undefined;
};

const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const Tab = createBottomTabNavigator();

function HomeStackNavigator() {
  const { theme } = useTheme();

  return (
    <HomeStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.primary },
        headerTintColor: '#FFF',
        headerTitleStyle: { fontWeight: 'bold' },
        animation: 'slide_from_right',
      }}>
      <HomeStack.Screen
        name="Home"
        component={HomeScreen}
        options={({ navigation }) => ({
          title: 'BAIBOLY MANÀNA FINOANA',
          headerRight: () => (
            <TouchableOpacity
              onPress={() => navigation.navigate('Settings')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="settings-outline" size={24} color="#FFF" />
            </TouchableOpacity>
          ),
        })}
      />
      <HomeStack.Screen
        name="BookChapters"
        component={BookChaptersScreen}
        options={({ route }) => {
          const entry = (route.params as any).bookEntry as BookEntry;
          return {
            title: entry.translation
              ? `${entry.name} (${entry.translation})`
              : entry.name,
          };
        }}
      />
      <HomeStack.Screen
        name="ChapterReader"
        component={ChapterReaderScreen}
        options={{ title: '' }}
      />
      <HomeStack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: 'Parametatra', animation: 'slide_from_bottom' }}
      />
    </HomeStack.Navigator>
  );
}

export default function AppNavigator() {
  const { theme, isDark } = useTheme();

  return (
    <NavigationContainer
      theme={{
        dark: isDark,
        colors: {
          primary: theme.primary,
          background: theme.background,
          card: theme.card,
          text: theme.text,
          border: theme.border,
          notification: theme.primary,
        },
        fonts: {
          regular: { fontFamily: 'System', fontWeight: '400' as const },
          medium: { fontFamily: 'System', fontWeight: '500' as const },
          bold: { fontFamily: 'System', fontWeight: '700' as const },
          heavy: { fontFamily: 'System', fontWeight: '900' as const },
        },
      }}>
      <Tab.Navigator
        tabBar={(props) => <CustomTabBar {...props} />}
        screenOptions={{ headerShown: false }}>
        <Tab.Screen name="HomeTab" component={HomeStackNavigator} />
        <Tab.Screen
          name="FavoritesTab"
          component={FavoritesScreen}
          options={{
            headerShown: true,
            headerStyle: { backgroundColor: theme.primary },
            headerTintColor: '#FFF',
            headerTitleStyle: { fontWeight: 'bold' },
            headerTitle: 'Fandaharana',
          }}
        />
        <Tab.Screen
          name="SearchTab"
          component={SearchScreen}
          options={{
            headerShown: true,
            headerStyle: { backgroundColor: theme.primary },
            headerTintColor: '#FFF',
            headerTitleStyle: { fontWeight: 'bold' },
            headerTitle: 'Fikarohana',
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
