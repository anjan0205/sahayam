/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#2563EB',
        success: '#16A34A',
        danger: '#DC2626',
        warning: '#F59E0B',
        background: '#F8FAFC',
        'navy-dark': '#0F172A',
        'navy-deep': '#0B132B',
      }
    },
  },
  plugins: [],
}
