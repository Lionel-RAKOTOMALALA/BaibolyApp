export const LightTheme = {
  primary: '#1B49A8',
  background: '#FFFFFF',
  card: '#FFFFFF',
  text: '#111111',
  textSecondary: '#777777',
  border: '#E0E0E0',
  verseNumber: '#1B49A8',
  statusBar: 'light' as const,
  barStyle: 'light-content' as const,
};

export const DarkTheme = {
  primary: '#3B6FE0',
  background: '#0E1116',
  card: '#171B22',
  text: '#E8E8E8',
  textSecondary: '#999999',
  border: '#2A2F38',
  verseNumber: '#3B6FE0',
  statusBar: 'light' as const,
  barStyle: 'light-content' as const,
};

export type AppTheme = typeof LightTheme;
