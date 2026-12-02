/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0F2A4A',
          mid:     '#1B4B7A',
          light:   '#1B4B7A',
          dark:    '#0A1D35',
        },
        teal: {
          DEFAULT: '#12A79D',
          light:   '#E3F5F3',
          dark:    '#0B6E68',
        },
        gold: {
          DEFAULT: '#E0A92F',
          hover:   '#EBB845',
          light:   '#FBF3DC',
          dark:    '#8A6108',
        },
        cream: {
          DEFAULT: '#FAF8F1',
          dark:    '#EFECE1',
        },
      },
      fontFamily: {
        heading: ['Montserrat', 'sans-serif'],
        body:    ['Inter', 'sans-serif'],
      },
      animation: {
        'fade-in':     'fadeIn 0.25s ease-out',
        'slide-up':    'slideUp 0.4s ease-out',
        'toast-in':    'toastIn 0.2s ease-out',
        'pulse-slow':  'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        toastIn: { from: { opacity: '0', transform: 'translateY(-8px) scale(0.98)' }, to: { opacity: '1', transform: 'translateY(0) scale(1)' } },
      },
    },
  },
  plugins: [],
};
