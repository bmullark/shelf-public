import { canEditProgramme, type List } from '@indy-kitty/shared';

const copy = (clientCanEdit?: boolean) =>
  ({
    _id: 'p',
    type: 'workout',
    owner: { _id: 'coach', name: 'Sam' },
    admins: ['coach'],
    members: ['coach', 'client'],
    assignment: { sourceList: 'template', trainerClient: 'tc', client: 'client', assignedAt: null, clientCanEdit },
  }) as unknown as List;

describe('canEditProgramme', () => {
  it('lets a client edit their copy of a coach’s programme unless it is locked', () => {
    expect(canEditProgramme(copy(), 'client')).toBe(true);
    expect(canEditProgramme(copy(false), 'client')).toBe(false);
    expect(canEditProgramme(copy(false), 'coach')).toBe(true);
  });

  it('refuses people outside the programme and signed-out users', () => {
    expect(canEditProgramme(copy(), 'stranger')).toBe(false);
    expect(canEditProgramme(copy(), undefined)).toBe(false);
  });
});
