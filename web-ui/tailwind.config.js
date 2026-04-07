/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#020617', // slate-950
        card: '#1e293b',       // slate-800
        primary: '#10b981',    // emerald-500
        accent: '#3b82f6',     // blue-500
      },
    },
  },
  plugins: [],
}
