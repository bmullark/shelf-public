import React, { useReducer, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme } from '@indy-kitty/theme';
import {
  useCreateTicketMutation,
  bugReportReducer,
  bugReportError,
  toTicketRequest,
  describeTicketContext,
  EMPTY_BUG_REPORT,
} from '@indy-kitty/shared';
import { FormFooter, FormHeader } from '../components/form';
import { BugReportForm } from '../components/bug-report/BugReportForm';
import { mobileTicketContext } from '../components/bug-report/bugReportContext';

/** "Report a bug": files a ticket for triage (docs/features/bug-reports.md). */
export const BugReportScreen = () => {
  const theme = useTheme();
  const navigation = useNavigation();
  const from = useRoute<RouteProp<RootStackParamList, 'BugReport'>>().params?.from;
  const [draft, dispatch] = useReducer(bugReportReducer, EMPTY_BUG_REPORT);
  const [createTicket, { isLoading }] = useCreateTicketMutation();
  const [problem, setProblem] = useState<string | null>(null);
  const [sentNumber, setSentNumber] = useState<number | null>(null);
  // The screen the reporter came from, captured once.
  const [context] = useState(() => mobileTicketContext(from));

  const handleSend = async () => {
    const invalid = bugReportError(draft);
    if (invalid) return setProblem(invalid);
    setProblem(null);
    try {
      const { ticket } = await createTicket(toTicketRequest(draft, context)).unwrap();
      setSentNumber(ticket.number);
    } catch (err) {
      const apiError = err as { data?: { error?: string } };
      setProblem(apiError.data?.error || 'Couldn’t send that. Try again in a moment.');
    }
  };

  const text = { fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted, lineHeight: 22 };

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <FormHeader title="Report a bug" backLabel={sentNumber ? 'Back' : 'Cancel'} onBack={() => navigation.goBack()} />
      {sentNumber != null ? (
        <View style={{ padding: theme.spacing.lg, gap: theme.spacing.lg }}>
          <Text accessibilityRole="text" style={text}>
            Thanks! That’s ticket #{sentNumber}. It’ll be checked and, if it’s a real bug, a fix will be proposed.
          </Text>
          <FormFooter label="Done" onPress={() => navigation.goBack()} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md }} keyboardShouldPersistTaps="handled">
            <BugReportForm draft={draft} onChange={(patch) => dispatch({ type: 'patch', patch })} />
            <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textSubtle }}>
              Also sent: {describeTicketContext(context)}
            </Text>
            {problem ? (
              <Text accessibilityRole="alert" style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.danger }}>
                {problem}
              </Text>
            ) : null}
          </ScrollView>
          <FormFooter label="Send report" onPress={handleSend} loading={isLoading} />
        </>
      )}
    </View>
  );
};
