/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#121212',
        surface: '#181818',
        elevated: '#242424',
        border: '#2E2E2E',
        accent: '#1DB954',
        'accent-hover': '#1AA34A',
        'text-primary': '#FFFFFF',
        'text-secondary': '#A7A7A7',
      },
      fontFamily: {
        sans: [
          'Inter',
          '"Hiragino Kaku Gothic ProN"',
          '"Hiragino Sans"',
          '"Yu Gothic UI"',
          'Meiryo',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
