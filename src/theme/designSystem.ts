/**
 * StudyMatrix Design System & Tokens
 * Adhering to Material Design 3 (M3) with Mobile Thumb-Zone Ergonomics
 */

export const M3Colors = {
  light: {
    primary: '#4F46E5', // Indigo 600
    onPrimary: '#FFFFFF',
    primaryContainer: '#EEF2FF',
    onPrimaryContainer: '#312E81',
    secondary: '#0EA5E9', // Sky 500
    onSecondary: '#FFFFFF',
    secondaryContainer: '#E0F2FE',
    onSecondaryContainer: '#075985',
    tertiary: '#10B981', // Emerald 500
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceVariant: '#F1F5F9',
    onSurface: '#0F172A',
    onSurfaceVariant: '#475569',
    outline: '#CBD5E1',
    error: '#EF4444',
    errorContainer: '#FEF2F2',
  },
  dark: {
    primary: '#818CF8', // Indigo 400
    onPrimary: '#1E1B4B',
    primaryContainer: '#312E81',
    onPrimaryContainer: '#E0E7FF',
    secondary: '#38BDF8', // Sky 400
    onSecondary: '#0C4A6E',
    secondaryContainer: '#075985',
    onSecondaryContainer: '#E0F2FE',
    tertiary: '#34D399',
    background: '#0F172A',
    surface: '#1E293B',
    surfaceVariant: '#334155',
    onSurface: '#F8FAFC',
    onSurfaceVariant: '#94A3B8',
    outline: '#475569',
    error: '#F87171',
    errorContainer: '#450A0A',
  }
};

export const SubjectPalette = [
  { name: 'Indigo Accent', hex: '#6366F1' },
  { name: 'Emerald Study', hex: '#10B981' },
  { name: 'Amber Core', hex: '#F59E0B' },
  { name: 'Rose Math', hex: '#F43F5E' },
  { name: 'Sky Tech', hex: '#0EA5E9' },
  { name: 'Purple Science', hex: '#A855F7' },
  { name: 'Teal Humanities', hex: '#14B8A6' },
  { name: 'Orange Physics', hex: '#EA580C' },
];

export const DesignTokens = {
  borderRadius: {
    card: '16px',
    bottomSheet: '24px 24px 0 0',
    button: '12px',
    pill: '9999px'
  },
  touchTargetMin: '48px',
  elevation: {
    sheet: '0px -4px 20px rgba(0, 0, 0, 0.15)',
    card: '0px 2px 8px rgba(0, 0, 0, 0.06)',
    cardHover: '0px 8px 16px rgba(0, 0, 0, 0.1)'
  }
};
