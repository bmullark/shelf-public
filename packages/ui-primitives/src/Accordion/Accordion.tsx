import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ChevronDown, ChevronRight } from 'lucide-react-native';

export interface AccordionProps {
  title: string;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  /** Controlled expansion (pair with `onToggle`). Omit for self-managed state. */
  expanded?: boolean;
  onToggle?: (next: boolean) => void;
  /**
   * Visual style. `'surface'` (default) is the light card used on Today's pinned
   * lists. `'card'` matches the task-selector category accordions: a bordered
   * surface with an optional leading icon, trailing meta, and a chevron toggle.
   */
  variant?: 'surface' | 'card';
  /** `'card'` only — a leading icon rendered before the title. */
  icon?: React.ReactNode;
  /** `'card'` only — trailing meta text (e.g. a count) shown before the chevron. */
  meta?: string;
  containerStyle?: ViewStyle;
  headerStyle?: ViewStyle;
  titleStyle?: TextStyle;
  contentStyle?: ViewStyle;
}

export const Accordion: React.FC<AccordionProps> = ({
  title,
  children,
  defaultExpanded = false,
  expanded,
  onToggle,
  variant = 'surface',
  icon,
  meta,
  containerStyle,
  headerStyle,
  titleStyle,
  contentStyle,
}) => {
  const theme = useTheme();
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const isControlled = expanded !== undefined;
  const isExpanded = isControlled ? expanded : internalExpanded;
  const isCard = variant === 'card';

  const toggle = () => {
    const next = !isExpanded;
    if (!isControlled) setInternalExpanded(next);
    onToggle?.(next);
  };

  return (
    <View
      style={[
        styles.container,
        isCard
          ? {
              backgroundColor: theme.roles.surface,
              borderRadius: theme.shape.radiusControl,
              borderWidth: theme.shape.borderWidth,
              borderColor: theme.roles.borderStrong,
              overflow: 'hidden',
            }
          : {
              backgroundColor: theme.roles.bg,
              borderRadius: theme.shape.radiusControl,
              borderWidth: theme.shape.borderWidth,
              borderColor: theme.colors.neutral[300],
            },
        containerStyle,
      ]}
    >
      <Pressable
        onPress={toggle}
        style={[
          styles.header,
          { padding: isCard ? theme.spacing.md : theme.spacing.lg, gap: isCard ? theme.spacing.sm : 0 },
          headerStyle,
        ]}
      >
        {isCard && icon}
        <Text
          numberOfLines={isCard ? 1 : undefined}
          style={[
            styles.title,
            {
              color: theme.roles.text,
              fontSize: theme.typography.fontSize.base,
              fontFamily: isCard ? theme.typography.fontFamily.semibold : theme.typography.fontFamily.medium,
              fontWeight: isCard
                ? theme.typography.fontWeight.semibold
                : theme.typography.fontWeight.medium,
            },
            titleStyle,
          ]}
        >
          {title}
        </Text>
        {isCard ? (
          <>
            {meta ? (
              <Text
                style={{
                  fontSize: theme.typography.fontSize.xs,
                  color: theme.roles.textMuted,
                  marginRight: theme.spacing.sm,
                }}
              >
                {meta}
              </Text>
            ) : null}
            {isExpanded ? (
              <ChevronDown size={18} color={theme.roles.textMuted} />
            ) : (
              <ChevronRight size={18} color={theme.roles.textMuted} />
            )}
          </>
        ) : (
          <Text style={{ color: theme.roles.textMuted, fontSize: theme.typography.fontSize.lg }}>
            {isExpanded ? '−' : '+'}
          </Text>
        )}
      </Pressable>
      {isExpanded && (
        <View
          style={[
            styles.content,
            {
              padding: theme.spacing.lg,
              borderTopWidth: theme.shape.borderWidth,
              borderTopColor: isCard ? theme.roles.borderStrong : theme.colors.neutral[200],
            },
            contentStyle,
          ]}
        >
          {children}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    flex: 1,
  },
  content: {},
});
