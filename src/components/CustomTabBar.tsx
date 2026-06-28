import React, { useEffect, useRef } from 'react';
import {
  View,
  Pressable,
  Animated,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { scale, fontScale } from '../utils/responsive';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

const TAB_CONFIG: Record<string, {
  label: string;
  iconFocused: keyof typeof Ionicons.glyphMap;
  iconDefault: keyof typeof Ionicons.glyphMap;
}> = {
  HomeTab: { label: 'Accueil', iconFocused: 'home', iconDefault: 'home-outline' },
  FavoritesTab: { label: 'Fandaharana', iconFocused: 'bookmark', iconDefault: 'bookmark-outline' },
  SearchTab: { label: 'Fikarohana', iconFocused: 'search', iconDefault: 'search-outline' },
};

function TabButton({
  routeName,
  isFocused,
  onPress,
  onLongPress,
}: {
  routeName: string;
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const { theme } = useTheme();
  const config = TAB_CONFIG[routeName];
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const iconTranslateY = useRef(new Animated.Value(0)).current;
  const dotScale = useRef(new Animated.Value(isFocused ? 1 : 0)).current;
  const labelOpacity = useRef(new Animated.Value(isFocused ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(dotScale, {
        toValue: isFocused ? 1 : 0,
        useNativeDriver: true,
        speed: 20,
        bounciness: 12,
      }),
      Animated.spring(iconTranslateY, {
        toValue: isFocused ? -2 : 0,
        useNativeDriver: true,
        speed: 20,
        bounciness: 8,
      }),
      Animated.timing(labelOpacity, {
        toValue: isFocused ? 1 : 0.6,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isFocused]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.85,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 10,
    }).start();
  };

  if (!config) return null;

  const color = isFocused ? theme.primary : theme.textSecondary;
  const iconSize = scale(22);
  const bgSize = scale(46);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabButton}>
      <Animated.View
        style={[
          styles.tabContent,
          { width: bgSize, height: scale(30), transform: [{ scale: scaleAnim }, { translateY: iconTranslateY }] },
        ]}>
        {isFocused && (
          <Animated.View
            style={[
              styles.activeBackground,
              {
                width: bgSize,
                height: scale(30),
                borderRadius: scale(15),
                backgroundColor: theme.primary + '15',
                transform: [{ scale: dotScale }],
              },
            ]}
          />
        )}
        <Ionicons
          name={isFocused ? config.iconFocused : config.iconDefault}
          size={iconSize}
          color={color}
        />
      </Animated.View>
      <Animated.Text
        style={[
          styles.tabLabel,
          { color, opacity: labelOpacity, fontSize: fontScale(11) },
        ]}
        numberOfLines={1}>
        {config.label}
      </Animated.Text>
      <Animated.View
        style={[
          styles.dot,
          {
            backgroundColor: theme.primary,
            width: scale(5),
            height: scale(5),
            borderRadius: scale(2.5),
            transform: [{ scale: dotScale }],
          },
        ]}
      />
    </Pressable>
  );
}

export default function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          paddingBottom: Math.max(insets.bottom, scale(6)),
        },
      ]}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const onLongPress = () => {
          navigation.emit({ type: 'tabLongPress', target: route.key });
        };

        return (
          <TabButton
            key={route.key}
            routeName={route.name}
            isFocused={isFocused}
            onPress={onPress}
            onLongPress={onLongPress}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: scale(6),
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingVertical: scale(4),
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBackground: {
    position: 'absolute',
  },
  tabLabel: {
    fontWeight: '600',
    marginTop: scale(2),
  },
  dot: {
    marginTop: scale(3),
  },
});
