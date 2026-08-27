/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        space: {
          950: '#060A16',
          900: '#0B1120',
          850: '#0F1728',
          800: '#131C31',
          700: '#1C2740',
          600: '#2A3A5C',
          500: '#3E5280',
          400: '#6C81AB',
          300: '#A3B2D1',
          200: '#CBD5EA',
          100: '#E9EEF9'
        },
        star: {
          300: '#FFE0A3',
          400: '#FBC96B',
          500: '#F5B740',
          600: '#DB9822',
          700: '#B87A16'
        },
        success: {
          50: '#EAFBF3',
          400: '#34D399',
          500: '#12B981',
          600: '#0D9868',
          700: '#0A7A54'
        },
        danger: {
          50: '#FDEDEE',
          400: '#F97066',
          500: '#EF4444',
          600: '#DC2626',
          700: '#B91C1C'
        },
        warn: {
          50: '#FEF6E7',
          400: '#FBBF4A',
          500: '#F59E0B',
          600: '#D97F06'
        }
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif']
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(245,183,64,0.25), 0 8px 30px -8px rgba(245,183,64,0.35)',
        card: '0 1px 2px rgba(6,10,22,0.4), 0 8px 24px -8px rgba(6,10,22,0.6)'
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'flash-in': 'flashIn 0.25s ease-out'
      },
      keyframes: {
        flashIn: {
          '0%': { opacity: 0, transform: 'scale(0.96)' },
          '100%': { opacity: 1, transform: 'scale(1)' }
        }
      }
    }
  },
  plugins: []
}
