import { useCallback, useRef, useState } from 'react';
import { Animated, PanResponder } from 'react-native';
import { shouldClaimHorizontalSwipe, resolveSwipe } from '../utils/homeSwipe';

const startOfDay = (date: Date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

/** 'Today' / 'Tomorrow' / 'Yesterday' / 'Wed, Nov 25'. */
export const formatDayLabel = (date: Date): string => {
  const diffDays = Math.round((startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

/** The Today screen's viewed day: prev/next/today navigation plus a horizontal
 *  swipe gesture that never competes with vertical scrolling. */
export function useDayNavigation() {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const swipeX = useRef(new Animated.Value(0)).current;

  const shiftDay = useCallback((delta: number) => {
    setCurrentDate((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + delta);
      return next;
    });
  }, []);
  const goToPreviousDay = useCallback(() => shiftDay(-1), [shiftDay]);
  const goToNextDay = useCallback(() => shiftDay(1), [shiftDay]);
  const goToToday = useCallback(() => setCurrentDate(new Date()), []);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => shouldClaimHorizontalSwipe(g.dx, g.dy),
      onPanResponderTerminationRequest: () => true,
      onPanResponderMove: (_, g) => swipeX.setValue(g.dx),
      onPanResponderRelease: (_, g) => {
        const direction = resolveSwipe(g.dx, g.vx);
        if (direction) {
          Animated.timing(swipeX, { toValue: 0, duration: 200, useNativeDriver: true }).start(() =>
            shiftDay(direction === 'prev' ? -1 : 1)
          );
        } else {
          Animated.spring(swipeX, { toValue: 0, useNativeDriver: true }).start();
        }
      },
    })
  ).current;

  const isToday = startOfDay(currentDate).getTime() === startOfDay(new Date()).getTime();

  return {
    currentDate,
    setCurrentDate,
    goToPreviousDay,
    goToNextDay,
    goToToday,
    isToday,
    dateLabel: formatDayLabel(currentDate),
    swipeX,
    panHandlers: panResponder.panHandlers,
  };
}
