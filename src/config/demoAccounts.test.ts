import { describe, expect, it } from 'vitest';
import { demoAccountGroups } from './demoAccounts';

describe('demo login accounts', () => {
  it('lists the seeded admin, instructor, and participant accounts', () => {
    expect(demoAccountGroups.map((group) => group.label)).toEqual(['Admin', 'Pengajar', 'Peserta']);
    expect(demoAccountGroups.flatMap((group) => group.accounts.map((account) => account.id))).toEqual([
      'admin',
      'instructor-1',
      'instructor-2',
      'instructor-3',
      'participant-1',
      'participant-2',
      'participant-3',
      'participant-4',
      'participant-5',
      'participant-6',
    ]);
  });
});
