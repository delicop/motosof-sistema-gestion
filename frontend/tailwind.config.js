/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Barlow Condensed"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        garage: {
          canvas: '#F4F2EC',
          surface: '#FFFFFF',
          border: '#E3DFD3',
          asphalt: '#13151A',
          steel: '#20242D',
          accent: '#EA580C',
          accentHover: '#C2410C',
        },
      },
    },
  },
  plugins: [],
};
