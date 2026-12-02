export const demoAccountGroups = [
  {
    label: 'Admin',
    accounts: [{ id: 'admin', label: 'Masuk sebagai Admin' }],
  },
  {
    label: 'Pengajar',
    accounts: [
      { id: 'instructor-1', label: 'Pengajar 1' },
      { id: 'instructor-2', label: 'Pengajar 2' },
      { id: 'instructor-3', label: 'Pengajar 3' },
    ],
  },
  {
    label: 'Peserta',
    accounts: [
      { id: 'participant-1', label: 'Peserta 1' },
      { id: 'participant-2', label: 'Peserta 2' },
      { id: 'participant-3', label: 'Peserta 3' },
      { id: 'participant-4', label: 'Peserta 4' },
      { id: 'participant-5', label: 'Peserta 5' },
      { id: 'participant-6', label: 'Peserta 6' },
    ],
  },
] as const;

export type DemoAccountId = (typeof demoAccountGroups)[number]['accounts'][number]['id'];
