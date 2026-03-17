/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: '#58CC02',
        'primary-dark': '#46a302',
        danger: '#FF4B4B',
        warning: '#FF9600',
        // Surface: very faintly green-tinted white (academic, not sterile)
        surface: '#F6F8F4',
        // Text: dark slate, not pure neutral gray
        'text-main': '#1E2218',
        // Dark mode surfaces (deep slate, not pure gray)
        'dark-bg': '#14171A',
        'dark-card': '#1C2026',
        'dark-border': '#2A3040',
      },
      fontFamily: {
        sans: ['Outfit', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        tight: '-0.02em',
        tighter: '-0.03em',
      },
    },
  },
  plugins: [],
};
