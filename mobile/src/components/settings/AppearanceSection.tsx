import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { ThemePreset, useTheme, useThemeController } from '@indy-kitty/theme';

/** Thumbnail drawn in the preset's own colours and corners. */
const Swatch = ({ preset }: { preset: ThemePreset }) => {
  const { roles: r, shape } = preset.theme;
  return (
    <View style={{ backgroundColor: r.bg, padding: 8, borderRadius: 8 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 6,
          backgroundColor: r.surface,
          borderColor: r.border,
          borderWidth: shape.borderWidth,
          borderRadius: Math.min(shape.radiusCard, 10),
        }}
      >
        <View style={{ gap: 3 }}>
          <View style={{ width: 34, height: 4, borderRadius: 2, backgroundColor: r.text }} />
          <View style={{ width: 22, height: 4, borderRadius: 2, backgroundColor: r.textSubtle }} />
        </View>
        <View style={{ width: 18, height: 10, borderRadius: Math.min(shape.radiusControl, 5), backgroundColor: r.accent }} />
      </View>
    </View>
  );
};

/** Settings → Appearance: pick a theme preset. Saved on this device. */
export const AppearanceSection = () => {
  const theme = useTheme();
  const { presets, presetId, setPreset } = useThemeController();

  return (
    <View
      style={{
        marginTop: theme.spacing.md,
        padding: theme.spacing.lg,
        backgroundColor: theme.roles.bg,
        borderRadius: theme.shape.radiusCard,
        gap: theme.spacing.sm,
      }}
      accessibilityRole="radiogroup"
      accessibilityLabel="Theme"
    >
      <Text
        style={{
          fontSize: theme.typography.fontSize.lg,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.text,
          marginBottom: theme.spacing.xs,
        }}
      >
        Appearance
      </Text>
      {presets.map((p) => {
        const selected = p.id === presetId;
        return (
          <Pressable
            key={p.id}
            onPress={() => setPreset(p.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={p.name}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.md,
              padding: theme.spacing.sm,
              borderRadius: theme.shape.radiusControl,
              borderWidth: theme.shape.borderWidthStrong,
              borderColor: selected ? theme.roles.accent : theme.roles.border,
            }}
          >
            <Swatch preset={p} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.roles.text, fontFamily: theme.typography.fontFamily.semibold }}>
                {p.name}
              </Text>
              <Text style={{ color: theme.roles.textSubtle, fontSize: theme.typography.fontSize.xs }} numberOfLines={2}>
                {p.description}
              </Text>
            </View>
            {selected && <Check size={18} color={theme.roles.accentText} />}
          </Pressable>
        );
      })}
    </View>
  );
};
