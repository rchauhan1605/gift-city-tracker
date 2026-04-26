/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#060E1F',
          800: '#0B1628',
          700: '#122040',
          600: '#1A2D52',
          500: '#1E3358',
        },
        gold: {
          300: '#F0D98A',
          400: '#E4C572',
          500: '#C9A84C',
          600: '#A8873A',
        },
        slate: {
          text: '#8A9BBB',
        }
      },
      fontFamily: {
        serif: ['Cormorant Garamond', 'Georgia', 'serif'],
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'base': ['17px', '1.7'],
        'lg': ['19px', '1.6'],
        'xl': ['22px', '1.5'],
        '2xl': ['26px', '1.4'],
        '3xl': ['32px', '1.3'],
        '4xl': ['40px', '1.2'],
      }
    },
  },
  plugins: [],
}