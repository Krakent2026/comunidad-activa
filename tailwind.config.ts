import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef7ff',
          100: '#d9ecff',
          500: '#2f80ed',
          600: '#1f6fdc',
          700: '#1a5cb8',
          900: '#0e2a52',
        },
      },
    },
  },
  plugins: [],
};
export default config;
