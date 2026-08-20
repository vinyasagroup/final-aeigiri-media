/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f3ecf8',
          100: '#ead8f1',
          200: '#d5b1e3',
          300: '#c08bd5',
          400: '#a964c7',
          500: '#923db9',
          600: '#4a2573', // Aeigiri Purple
          700: '#3d1e5c',
          800: '#301745',
          900: '#231030',
        },
        neutral: {
          50: '#fafafa',
          100: '#f5f5f5',
          200: '#eeeeee',
          300: '#e0e0e0',
          400: '#bdbdbd',
          500: '#9e9e9e',
          600: '#757575',
          700: '#616161',
          800: '#424242',
          900: '#212121',
        },
        background: {
          DEFAULT: '#f8f9fa',
          secondary: '#ffffff',
          accent: '#f1f3f4',
        },
      },
      fontFamily: {
        'sans': ['var(--font-kannada)', 'var(--font-roboto)', 'Roboto', 'system-ui', 'sans-serif'],
        'heading': ['var(--font-kannada)', 'var(--font-poppins)', 'Poppins', 'system-ui', 'sans-serif'],
        'kannada': ['var(--font-kannada)', 'Anek Kannada', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}