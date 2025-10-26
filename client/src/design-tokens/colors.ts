// TITO HR Design System Colors
export const colors = {
  // Brand Colors
  textPrimary: '#0F0F0F',
  textSecondary: '#6B7280',
  backgroundPrimary: '#FAF9EE',
  backgroundSecondary: '#EEEEEE',
  buttonPrimary: '#181C14',
  buttonSecondary: '#F8FAFC',
  
  // Semantic Colors
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',
  
  // Extended Palette
  gray: {
    50: '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
  },
} as const;

export type ColorKey = keyof typeof colors;
