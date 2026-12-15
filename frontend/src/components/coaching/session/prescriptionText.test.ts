import { prescriptionText } from './prescriptionText';

const p = (over: object) => ({ prescription: { sets: null, reps: null, rpe: null, tempo: null, restSeconds: null, ...over } });

describe('prescriptionText', () => {
  it('joins the prescribed parts', () => {
    expect(prescriptionText(p({ sets: '3', reps: '12/10/8', rpe: '8/9/10', tempo: '3011', restSeconds: 90 }))).toBe(
      '3 × 12/10/8 · RPE 8/9/10 · tempo 3011 · 90s rest'
    );
  });

  it('copes with partial prescriptions', () => {
    expect(prescriptionText(p({ reps: '60s' }))).toBe('60s');
    expect(prescriptionText(p({ sets: '2' }))).toBe('2 sets');
    expect(prescriptionText(p({}))).toBe('');
  });
});
