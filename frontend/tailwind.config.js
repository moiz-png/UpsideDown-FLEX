/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        quyl: {
          purple: '#8B5CF6',
          'purple-light': '#F5F3FF',
          bg: '#F8FAFC',
          sidebar: '#FFFFFF',
          text: '#1E293B',
          'text-light': '#64748B',
          border: '#E2E8F0',
          accent: '#A78BFA'
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        'quyl': '1.25rem',
      }
    },
  },
  plugins: [],
}
