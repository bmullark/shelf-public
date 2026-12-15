import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Plus, CheckSquare, List as ListIcon } from 'lucide-react-native';
import { FabBubble, BUBBLE_LABEL_WIDTH } from './FabBubble';
import { bubbleOffsets } from './fabBubbleLayout';

interface HomeFabMenuProps {
  onSelectExisting: () => void;
  /** Quick task or note (one sheet with a toggle). */
  onAdd: () => void;
  /** The list wizard; picking type Event gives the event form's fields. */
  onCreateList: () => void;
}

const FAB_SIZE = 56;
const RADIUS = 150;
const DURATION = 220;
// The bubbles live inside this box (FAB in its bottom-right corner) so they stay
// tappable on Android, which ignores touches outside a parent's bounds.
const AREA = RADIUS + FAB_SIZE / 2 + BUBBLE_LABEL_WIDTH / 2 + 8;

/**
 * The Today "+" button. Tapping it dims the screen and fans three round options
 * out of the button along a quarter circle; the + turns into a ×. Rendered in
 * the screen (not a Modal) so the button never moves.
 */
export const HomeFabMenu: React.FC<HomeFabMenuProps> = ({ onSelectExisting, onAdd, onCreateList }) => {
  const theme = useTheme();
  const progress = useRef(new Animated.Value(0)).current;
  const [open, setOpen] = useState(false);

  const iconColor = theme.roles.textOnAccent;
  const options = [
    { title: 'Select task', icon: <CheckSquare size={22} color={iconColor} />, action: onSelectExisting },
    { title: 'Task or note', icon: <Plus size={24} color={iconColor} strokeWidth={2.5} />, action: onAdd },
    { title: 'List or event', icon: <ListIcon size={22} color={iconColor} />, action: onCreateList },
  ];
  const offsets = bubbleOffsets(options.length, RADIUS);
  const origin = { x: AREA - FAB_SIZE / 2, y: AREA - FAB_SIZE / 2 };

  const show = () => {
    setOpen(true);
    Animated.timing(progress, { toValue: 1, duration: DURATION, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
  };

  const close = (then?: () => void) => {
    Animated.timing(progress, { toValue: 0, duration: DURATION * 0.75, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
      setOpen(false);
      then?.();
    });
  };

  useEffect(() => {
    if (!open) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] });

  return (
    <>
      {open && (
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.roles.scrim, opacity: progress }]}>
          <Pressable style={{ flex: 1 }} onPress={() => close()} accessibilityLabel="Close menu" />
        </Animated.View>
      )}

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          bottom: theme.spacing['2xl'],
          right: theme.spacing['2xl'],
          width: open ? AREA : FAB_SIZE,
          height: open ? AREA : FAB_SIZE,
        }}
      >
        {open &&
          options.map((option, i) => (
            <FabBubble
              key={option.title}
              icon={option.icon}
              title={option.title}
              offset={offsets[i]}
              origin={origin}
              progress={progress}
              index={i}
              onPress={() => close(option.action)}
            />
          ))}

        <Pressable
          onPress={() => (open ? close() : show())}
          accessibilityRole="button"
          accessibilityLabel={open ? 'Close menu' : 'Add'}
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: FAB_SIZE,
            height: FAB_SIZE,
            borderRadius: FAB_SIZE / 2,
            backgroundColor: theme.roles.accent,
            justifyContent: 'center',
            alignItems: 'center',
            ...theme.shadows.md,
          }}
        >
          <Animated.View style={{ transform: [{ rotate }] }}>
            <Plus size={28} color={iconColor} strokeWidth={3} />
          </Animated.View>
        </Pressable>
      </View>
    </>
  );
};
