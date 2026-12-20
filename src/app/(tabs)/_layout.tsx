import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  type LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { RideTheme } from '@/theme/tokens';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const BAR_HORIZONTAL_PADDING = 10;
const PILL_WIDTH = 56;
const INDICATOR_WIDTH = 26;

const TAB_META: Record<
  string,
  { label: string; activeIcon: IoniconName; inactiveIcon: IoniconName }
> = {
  index: {
    label: 'Home',
    activeIcon: 'home',
    inactiveIcon: 'home-outline',
  },
  trips: {
    label: 'Trips',
    activeIcon: 'git-branch',
    inactiveIcon: 'git-branch-outline',
  },
  map: {
    label: 'Map',
    activeIcon: 'map',
    inactiveIcon: 'map-outline',
  },
  profile: {
    label: 'Profile',
    activeIcon: 'person',
    inactiveIcon: 'person-outline',
  },
};

type CustomTabBarProps = NonNullable<
  React.ComponentProps<typeof Tabs>['tabBar']
> extends (props: infer P) => React.ReactNode
  ? P
  : never;

const SPRING_CONFIG = {
  damping: 20,
  stiffness: 260,
  mass: 0.72,
};

function AnimatedTabButton({
  meta,
  isFocused,
  accessibilityLabel,
  onPress,
  onLongPress,
}: {
  meta: { label: string; activeIcon: IoniconName; inactiveIcon: IoniconName };
  isFocused: boolean;
  accessibilityLabel: string;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const [isPressed, setIsPressed] = useState(false);
  const scale = useSharedValue(isFocused ? 1.08 : 1);
  const translateY = useSharedValue(isFocused ? -1.5 : 0);

  useEffect(() => {
    if (isPressed) {
      scale.value = withTiming(0.9, { duration: 90 });
    } else {
      scale.value = withSpring(isFocused ? 1.08 : 1, {
        damping: 14,
        stiffness: 300,
        mass: 0.65,
      });
    }
    translateY.value = withSpring(isFocused ? -1.5 : 0, SPRING_CONFIG);
  }, [isFocused, isPressed, scale, translateY]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      style={styles.tabButton}
    >
      <Animated.View style={[styles.iconWrap, iconAnimatedStyle]}>
        <Ionicons
          name={isFocused ? meta.activeIcon : meta.inactiveIcon}
          size={22}
          color={isFocused ? '#063B22' : '#43564D'}
        />
      </Animated.View>
      <Text
        style={[styles.tabLabel, isFocused && styles.tabLabelActive]}
        numberOfLines={1}
      >
        {meta.label}
      </Text>
      <View style={styles.indicatorSpacer} />
    </Pressable>
  );
}

function FloatingTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: CustomTabBarProps) {
  const bottomOffset = Math.max(insets.bottom, Platform.OS === 'web' ? 16 : 12);
  const visibleRoutes = state.routes.filter((r) => Boolean(TAB_META[r.name]));
  const activeRouteKey = state.routes[state.index]?.key;
  const activeVisibleIndex = Math.max(
    0,
    visibleRoutes.findIndex((r) => r.key === activeRouteKey),
  );

  const [barWidth, setBarWidth] = useState(0);
  const activeX = useSharedValue(0);
  const pillOpacity = useSharedValue(0);

  const innerWidth = Math.max(0, barWidth - BAR_HORIZONTAL_PADDING * 2);
  const tabWidth = visibleRoutes.length > 0 ? innerWidth / visibleRoutes.length : 0;

  useEffect(() => {
    if (tabWidth <= 0) {
      return;
    }
    const targetX = BAR_HORIZONTAL_PADDING + activeVisibleIndex * tabWidth + tabWidth / 2;
    if (pillOpacity.value === 0) {
      activeX.value = targetX;
      pillOpacity.value = withTiming(1, { duration: 150 });
    } else {
      activeX.value = withSpring(targetX, SPRING_CONFIG);
    }
  }, [activeVisibleIndex, tabWidth, activeX, pillOpacity]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const nextWidth = e.nativeEvent.layout.width;
    if (nextWidth > 0 && nextWidth !== barWidth) {
      setBarWidth(nextWidth);
    }
  };

  const slidingPillStyle = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    transform: [{ translateX: activeX.value - PILL_WIDTH / 2 }],
  }));

  const slidingIndicatorStyle = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    transform: [{ translateX: activeX.value - INDICATOR_WIDTH / 2 }],
  }));

  return (
    <View
      pointerEvents="box-none"
      style={[styles.barWrapper, { bottom: bottomOffset }]}
    >
      <View style={styles.tabBarPill} onLayout={handleLayout}>
        {/* Smooth sliding lime active highlight capsule */}
        <Animated.View
          pointerEvents="none"
          style={[styles.slidingPill, slidingPillStyle]}
        />

        {/* Smooth sliding emerald bottom indicator bar */}
        <Animated.View
          pointerEvents="none"
          style={[styles.slidingIndicator, slidingIndicatorStyle]}
        />

        {visibleRoutes.map((route) => {
          const meta = TAB_META[route.name];
          const isFocused = route.key === activeRouteKey;
          const { options } = descriptors[route.key];

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <AnimatedTabButton
              key={route.key}
              meta={meta}
              isFocused={isFocused}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? meta.label}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, animation: 'fade' }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="trips" options={{ title: 'Trips' }} />
      <Tabs.Screen name="map" options={{ title: 'Map' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  barWrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  tabBarPill: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 1)',
    paddingHorizontal: BAR_HORIZONTAL_PADDING,
    ...RideTheme.shadow.floating,
  },
  slidingPill: {
    position: 'absolute',
    left: 0,
    top: 8,
    width: PILL_WIDTH,
    height: 38,
    borderRadius: 19,
    backgroundColor: RideTheme.colors.accentSoft,
  },
  slidingIndicator: {
    position: 'absolute',
    left: 0,
    bottom: 8,
    width: INDICATOR_WIDTH,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: RideTheme.colors.primaryLight,
  },
  tabButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 6,
    paddingBottom: 4,
    gap: 2,
    zIndex: 1,
  },
  iconWrap: {
    width: 56,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#465A51',
    letterSpacing: 0.1,
  },
  tabLabelActive: {
    color: RideTheme.colors.primaryLight,
    fontWeight: '800',
  },
  indicatorSpacer: {
    height: 4,
  },
});
