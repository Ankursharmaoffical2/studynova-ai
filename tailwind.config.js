/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        aurora: {
          navy: '#070B1A',
          surface: '#0C1226',
          card: 'rgba(15, 22, 46, 0.62)',
          violet: '#7C5CFF',
          purple: '#A855F7',
          pink: '#EC4899',
          pinkSoft: '#F472B6',
          cyan: '#22D3EE',
          info: '#38BDF8',
          success: '#22C55E',
          warning: '#F59E0B',
        },
        brand: {
          primary: '#7C5CFF',
          secondary: '#A855F7',
          blue: '#38BDF8',
          success: '#22C55E',
          warning: '#F59E0B',
          lavender: '#F4F1FF',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: {
        card: '22px',
        btn: '14px',
        input: '14px',
      },
      boxShadow: {
        'aurora-sm': '0 4px 20px -4px rgba(124, 92, 252, 0.22)',
        'aurora-md': '0 10px 36px -8px rgba(124, 92, 252, 0.28), 0 0 0 1px rgba(255,255,255,0.06)',
        'aurora-lg': '0 18px 50px -12px rgba(124, 92, 252, 0.35), 0 0 32px -12px rgba(34, 211, 238, 0.22)',
        'aurora-light': '0 8px 30px -10px rgba(124, 92, 252, 0.14), 0 1px 3px rgba(15, 23, 42, 0.04)',
      }
    },
  },
  plugins: [],
};
