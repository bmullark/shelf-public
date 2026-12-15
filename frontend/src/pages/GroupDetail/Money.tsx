import { balanceText, effectText, type LedgerTone } from '@indy-kitty/shared';
import styles from './GroupDetail.module.css';

const TONE_CLASS: Record<LedgerTone, string> = { owed: styles.owed, owes: styles.owes, square: styles.square };

const Tone = ({ text, tone }: { text: string; tone: LedgerTone }) => <span className={TONE_CLASS[tone]}>{text}</span>;

/** A signed balance: green when you're owed, red when you owe. */
export const Balance = ({ net, currency }: { net: number; currency: string }) => <Tone {...balanceText(net, currency)} />;

/** What one expense means for you: lent (you paid more than your share) or borrowed. */
export const ExpenseEffect = ({ effect, currency }: { effect: number; currency: string }) => <Tone {...effectText(effect, currency)} />;
