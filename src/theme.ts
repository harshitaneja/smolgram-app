import { useColorScheme } from 'react-native';

export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return {
    isDark,
    colors: {
      bg: isDark ? '#000000' : '#ffffff',
      bgSecondary: isDark ? '#1a1a1a' : '#f5f5f5',
      bgElevated: isDark ? '#262626' : '#f0f0f0',
      text: isDark ? '#f5f5f5' : '#1a1a1a',
      textSecondary: isDark ? '#aaaaaa' : '#999999',
      textMuted: isDark ? '#666666' : '#cccccc',
      border: isDark ? '#333333' : '#eeeeee',
      accent: '#0095f6',
      error: '#ef4444',
      success: '#22c55e',
      buttonBg: isDark ? '#f5f5f5' : '#1a1a1a',
      buttonText: isDark ? '#1a1a1a' : '#ffffff',
      statusBar: (isDark ? 'light-content' : 'dark-content') as 'light-content' | 'dark-content',
    },
  };
}
