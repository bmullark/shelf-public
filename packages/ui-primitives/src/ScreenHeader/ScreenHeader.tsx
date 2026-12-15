import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ChevronLeft } from 'lucide-react-native';
import { IconButton } from '../IconButton/IconButton';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** When provided, renders a back chevron on the left. */
  onBack?: () => void;
  /** Arbitrary right-aligned content (actions, avatar, etc.). */
  right?: React.ReactNode;
  /**
   * Safe-area top inset, passed by the app (e.g. from useSafeAreaInsets) so the
   * library stays free of a safe-area dependency.
   */
  topInset?: number;
  style?: ViewStyle;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  onBack,
  right,
  topInset = 0,
  style,
}) => {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: topInset + theme.spacing.md,
          paddingBottom: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          backgroundColor: theme.roles.bg,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: theme.roles.border,
        },
        style,
      ]}
    >
      <View style={styles.side}>
        {onBack && (
          <IconButton onPress={onBack} accessibilityLabel="Go back" size={36}>
            <ChevronLeft size={26} color={theme.roles.text} />
          </IconButton>
        )}
      </View>

      <View style={styles.titleWrap}>
        <Text
          numberOfLines={1}
          style={{
            color: theme.roles.text,
            fontSize: theme.typography.fontSize.lg,
            fontFamily: theme.typography.fontFamily.bold,
            textAlign: 'center',
          }}
        >
          {title}
        </Text>
        {subtitle && (
          <Text
            numberOfLines={1}
            style={{
              color: theme.roles.textSubtle,
              fontSize: theme.typography.fontSize.sm,
              textAlign: 'center',
            }}
          >
            {subtitle}
          </Text>
        )}
      </View>

      <View style={[styles.side, styles.sideRight]}>{right}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Equal-width sides keep the title optically centred regardless of content.
  side: {
    minWidth: 44,
    justifyContent: 'center',
  },
  sideRight: {
    alignItems: 'flex-end',
  },
  titleWrap: {
    flex: 1,
    justifyContent: 'center',
  },
});
