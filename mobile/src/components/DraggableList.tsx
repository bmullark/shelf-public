import React, { useRef, useState, useEffect, useCallback } from 'react';
import { View, Pressable, Animated, PanResponder } from 'react-native';
import * as Haptics from 'expo-haptics';

export interface DraggableRenderProps<T> {
  item: T;
  index: number;
  isDragging: boolean;
  dragHandleProps: import('react-native').GestureResponderHandlers; // spread onto the drag handle element
}

/** How a drag is initiated: an explicit handle, or a long-press anywhere on the row. */
export type DragActivation = 'handle' | 'longPress';

const liftStyle = {
  zIndex: 999,
  elevation: 8,
  opacity: 0.95,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.18,
  shadowRadius: 6,
};

/** Animates a non-dragged row into the gap the dragged row opens, snapping back at rest. */
function useShiftAnim(shift: number, dragActive: boolean, isDragging: boolean) {
  const shiftAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (isDragging) return;
    if (!dragActive) {
      shiftAnim.setValue(0);
      return;
    }
    Animated.spring(shiftAnim, { toValue: shift, useNativeDriver: true, bounciness: 0, speed: 20 }).start();
  }, [shift, dragActive, isDragging, shiftAnim]);
  return shiftAnim;
}

interface ItemProps {
  index: number;
  isDragging: boolean;
  dragActive: boolean;
  shift: number;
  dragY: Animated.Value;
  onDragStart: (index: number) => void;
  onDragMove: (dy: number) => void;
  onDragEnd: (dy: number) => void;
  onDragCancel: () => void;
  renderContent: (dragHandleProps: import('react-native').GestureResponderHandlers) => React.ReactNode;
}

// Handle mode: a dedicated drag handle (spread props) starts the drag on touch.
function HandleDraggableItem({
  index,
  isDragging,
  dragActive,
  shift,
  dragY,
  onDragStart,
  onDragMove,
  onDragEnd,
  renderContent,
}: ItemProps) {
  const onDragStartRef = useRef(onDragStart);
  const onDragMoveRef = useRef(onDragMove);
  const onDragEndRef = useRef(onDragEnd);
  const indexRef = useRef(index);
  const shiftAnim = useShiftAnim(shift, dragActive, isDragging);

  useEffect(() => {
    onDragStartRef.current = onDragStart;
    onDragMoveRef.current = onDragMove;
    onDragEndRef.current = onDragEnd;
    indexRef.current = index;
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dy) > 4,
      onPanResponderGrant: () => onDragStartRef.current(indexRef.current),
      onPanResponderMove: (_, gs) => onDragMoveRef.current(gs.dy),
      onPanResponderRelease: (_, gs) => onDragEndRef.current(gs.dy),
      onPanResponderTerminate: (_, gs) => onDragEndRef.current(gs.dy),
    })
  ).current;

  return (
    <Animated.View
      style={[{ transform: [{ translateY: isDragging ? dragY : shiftAnim }] }, isDragging && liftStyle]}
    >
      {renderContent(panResponder.panHandlers)}
    </Animated.View>
  );
}

// Long-press mode: hold anywhere on the row to lift it, then drag. Short taps fall
// through to child controls, and quick swipes let the parent ScrollView scroll —
// the PanResponder only claims the gesture once the long-press has "armed" it.
function LongPressDraggableItem({
  index,
  isDragging,
  dragActive,
  shift,
  dragY,
  onDragStart,
  onDragMove,
  onDragEnd,
  onDragCancel,
  renderContent,
}: ItemProps) {
  const onDragStartRef = useRef(onDragStart);
  const onDragMoveRef = useRef(onDragMove);
  const onDragEndRef = useRef(onDragEnd);
  const onDragCancelRef = useRef(onDragCancel);
  const indexRef = useRef(index);
  const armedRef = useRef(false); // long-press fired; drag is available
  const startedRef = useRef(false); // a real pan drag took over
  const shiftAnim = useShiftAnim(shift, dragActive, isDragging);

  useEffect(() => {
    onDragStartRef.current = onDragStart;
    onDragMoveRef.current = onDragMove;
    onDragEndRef.current = onDragEnd;
    onDragCancelRef.current = onDragCancel;
    indexRef.current = index;
  });

  const finish = (dy: number) => {
    const started = startedRef.current;
    armedRef.current = false;
    startedRef.current = false;
    if (started) onDragEndRef.current(dy);
    else onDragCancelRef.current();
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, gs) => armedRef.current && Math.abs(gs.dy) > 2,
      onPanResponderGrant: () => {
        startedRef.current = true;
      },
      onPanResponderMove: (_, gs) => onDragMoveRef.current(gs.dy),
      onPanResponderRelease: (_, gs) => finish(gs.dy),
      onPanResponderTerminate: (_, gs) => finish(gs.dy),
    })
  ).current;

  const handleLongPress = () => {
    armedRef.current = true;
    onDragStartRef.current(indexRef.current);
  };

  const handlePressOut = () => {
    if (!armedRef.current) return;
    // Let a real pan grant win the race before deciding this was a no-move release.
    setTimeout(() => {
      if (armedRef.current && !startedRef.current) {
        armedRef.current = false;
        onDragCancelRef.current();
      }
    }, 0);
  };

  return (
    <Animated.View
      style={[{ transform: [{ translateY: isDragging ? dragY : shiftAnim }] }, isDragging && liftStyle]}
      {...panResponder.panHandlers}
    >
      <Pressable delayLongPress={200} onLongPress={handleLongPress} onPressOut={handlePressOut}>
        {renderContent({} as import('react-native').GestureResponderHandlers)}
      </Pressable>
    </Animated.View>
  );
}

interface DraggableListProps<T> {
  data: T[];
  keyExtractor: (item: T) => string;
  renderItem: (props: DraggableRenderProps<T>) => React.ReactNode;
  onReorder: (newData: T[]) => void;
  onScrollLockChange?: (locked: boolean) => void;
  /** Approximate item height used to calculate drop position. Default 56. */
  itemHeight?: number;
  /** Drag trigger. `'handle'` (default) uses a handle; `'longPress'` grabs the whole row on hold. */
  activation?: DragActivation;
}

export function DraggableList<T>({
  data,
  keyExtractor,
  renderItem,
  onReorder,
  onScrollLockChange,
  itemHeight = 56,
  activation = 'handle',
}: DraggableListProps<T>) {
  const [localData, setLocalData] = useState<T[]>(data);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  // Live target slot the dragged item currently hovers over (drives sibling shifts).
  const [targetIndex, setTargetIndex] = useState<number | null>(null);

  const dragY = useRef(new Animated.Value(0)).current;
  const draggingIndexRef = useRef<number | null>(null);
  const targetIndexRef = useRef<number | null>(null);
  const localDataRef = useRef<T[]>(localData);
  localDataRef.current = localData;

  // Sync external data changes (e.g. after refetch)
  useEffect(() => {
    if (draggingIndexRef.current === null) {
      setLocalData(data);
    }
  }, [data]);

  const computeTarget = useCallback(
    (from: number, dy: number) =>
      Math.max(0, Math.min(localDataRef.current.length - 1, Math.round((from * itemHeight + dy) / itemHeight))),
    [itemHeight]
  );

  const handleDragStart = useCallback(
    (index: number) => {
      draggingIndexRef.current = index;
      targetIndexRef.current = index;
      dragY.setValue(0);
      setDraggingIndex(index);
      setTargetIndex(index);
      onScrollLockChange?.(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    },
    [dragY, onScrollLockChange]
  );

  const handleDragMove = useCallback(
    (dy: number) => {
      dragY.setValue(dy);
      const from = draggingIndexRef.current;
      if (from === null) return;
      const next = computeTarget(from, dy);
      if (next !== targetIndexRef.current) {
        targetIndexRef.current = next;
        setTargetIndex(next);
        Haptics.selectionAsync().catch(() => {});
      }
    },
    [dragY, computeTarget]
  );

  const resetDragState = useCallback(() => {
    draggingIndexRef.current = null;
    targetIndexRef.current = null;
    dragY.setValue(0);
    setDraggingIndex(null);
    setTargetIndex(null);
    onScrollLockChange?.(false);
  }, [dragY, onScrollLockChange]);

  const handleDragEnd = useCallback(
    (dy: number) => {
      const fromIndex = draggingIndexRef.current;
      if (fromIndex === null) return;
      const toIndex = computeTarget(fromIndex, dy);
      resetDragState();

      if (fromIndex !== toIndex) {
        const newData = [...localDataRef.current];
        const [moved] = newData.splice(fromIndex, 1);
        newData.splice(toIndex, 0, moved);
        setLocalData(newData);
        onReorder(newData);
      }
    },
    [computeTarget, resetDragState, onReorder]
  );

  // How far each row shifts to open a gap for the dragged item.
  const shiftFor = (index: number): number => {
    if (draggingIndex === null || targetIndex === null || index === draggingIndex) return 0;
    if (draggingIndex < targetIndex && index > draggingIndex && index <= targetIndex) return -itemHeight;
    if (draggingIndex > targetIndex && index < draggingIndex && index >= targetIndex) return itemHeight;
    return 0;
  };

  const Item = activation === 'longPress' ? LongPressDraggableItem : HandleDraggableItem;

  return (
    <View>
      {localData.map((item, index) => (
        <Item
          key={keyExtractor(item)}
          index={index}
          isDragging={draggingIndex === index}
          dragActive={draggingIndex !== null}
          shift={shiftFor(index)}
          dragY={dragY}
          onDragStart={handleDragStart}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
          onDragCancel={resetDragState}
          renderContent={(dragHandleProps) =>
            renderItem({
              item,
              index,
              isDragging: draggingIndex === index,
              dragHandleProps,
            })
          }
        />
      ))}
    </View>
  );
}
