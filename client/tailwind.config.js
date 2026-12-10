/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8F9FC',
        surface: '#FFFFFF',
        brand: {
          DEFAULT: '#5925DC',
          hover: '#4A1FB8',
          soft: '#F0EAFF',
          border: '#DDD1FE',
          dark: '#3E1C96',
        },
        ink: {
          DEFAULT: '#171923',
          secondary: '#667085',
          muted: '#98A2B3',
        },
        line: '#E7E9F0',
        success: {
          DEFAULT: '#079455',
          soft: '#ECFDF3',
        },
        warning: {
          DEFAULT: '#DC8B16',
          soft: '#FFFAEB',
        },
        // Preserved for pages not yet redesigned in Phase 4A
        navy: {
          950: '#060B19',
          900: '#0A1128',
          800: '#0F1A38',
          700: '#16244C',
          600: '#1F3366',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 24, 40, 0.04), 0 1px 3px rgba(16, 24, 40, 0.03)',
        'card-hover': '0 4px 12px rgba(16, 24, 40, 0.06), 0 1px 3px rgba(16, 24, 40, 0.04)',
      },
      fontFamily: {
        sans: ['Geist', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
