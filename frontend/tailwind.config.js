/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        itsi: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#1d4ed8',
          700: '#1e3a5f',
          800: '#152c4a',
          900: '#0f2138',
          950: '#091526',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(15, 33, 56, 0.08), 0 1px 4px -1px rgba(15, 33, 56, 0.05)',
      },
    },
  },
  plugins: [],
};
