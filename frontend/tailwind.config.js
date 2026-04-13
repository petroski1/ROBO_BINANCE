/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        dark: {
          900: '#0a0a0f',
          800: '#12121a',
          700: '#1a1a26',
          600: '#22223a',
        },
        brand: {
          green: '#00d97e',
          red: '#ff5252',
          yellow: '#ffc107',
          blue: '#4c9de8',
        },
      },
    },
  },
  plugins: [],
};
