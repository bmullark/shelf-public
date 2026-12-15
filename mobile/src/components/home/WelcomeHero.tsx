import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CalendarCheck, ChevronRight, Dumbbell, Home, ListChecks } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import type { RootStackParamList } from '../../navigation/AppNavigator';

interface WelcomeHeroProps {
  onPlanDay: () => void;
}

/** First-run Today: what Shelf is for, with one tap into each main use. */
export const WelcomeHero: React.FC<WelcomeHeroProps> = ({ onPlanDay }) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const actions = [
    { icon: CalendarCheck, title: 'Plan your day', subtitle: 'Pick what you want to get done today', onPress: onPlanDay },
    {
      icon: Home,
      title: 'Share a list',
      subtitle: 'Shopping or chores with a partner or housemates',
      onPress: () => navigation.navigate('CreateListWizard', { initialType: 'household' }),
    },
    {
      icon: Dumbbell,
      title: 'Track your training',
      subtitle: 'Build a programme, or accept one from your coach',
      onPress: () => navigation.navigate('CreateListWizard', { initialType: 'workout' }),
    },
    {
      icon: ListChecks,
      title: 'Start a list',
      subtitle: 'Projects, hobbies, anything you keep track of',
      onPress: () => navigation.navigate('CreateListWizard', {}),
    },
  ];

  return (
    <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
      <View style={{ gap: theme.spacing.xs }}>
        <Text
          style={{
            fontSize: theme.typography.fontSize['2xl'],
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.text,
          }}
        >
          Welcome to Shelf
        </Text>
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>
          Your day, your lists and your training in one place. Where do you want to start?
        </Text>
      </View>
      {actions.map(({ icon: Icon, title, subtitle, onPress }) => (
        <Pressable key={title} onPress={onPress} accessibilityRole="button" accessibilityLabel={title}>
          <Card variant="outlined">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
              <Icon size={22} color={theme.roles.accentText} />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.base,
                    fontFamily: theme.typography.fontFamily.semibold,
                    color: theme.roles.text,
                  }}
                >
                  {title}
                </Text>
                <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{subtitle}</Text>
              </View>
              <ChevronRight size={20} color={theme.roles.textMuted} />
            </View>
          </Card>
        </Pressable>
      ))}
    </View>
  );
};
