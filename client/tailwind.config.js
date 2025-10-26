/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // TITO HR Brand Colors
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
      },
      spacing: {
        'xs': '4px',
        'sm': '8px',
        'md': '16px',
        'lg': '24px',
        'xl': '32px',
        '2xl': '48px',
        '3xl': '64px',
      },
    },
  },
  plugins: [],
}
