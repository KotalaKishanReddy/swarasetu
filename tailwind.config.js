/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans Telugu"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Tamil"',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
      },
      colors: {
        brand: {
          50: '#eef7ff',
          100: '#d8ecff',
          500: '#0b6bcb',
          600: '#0853a1',
          700: '#063d78',
          900: '#042245',
        },
        warm: {
          50: '#fdfaf5',
          100: '#f9f1e4',
          200: '#efe2cb',
        },
      },
    },
  },
  plugins: [],
};
