/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: '#0a0d14',
          card: '#111726',
          cardHover: '#161f33',
          border: '#1f293d',
          accent: '#00f0ff',
          success: '#10b981',
          warning: '#f59e0b',
          danger: '#ef4444',
          neonPink: '#ff0055',
          neonBlue: '#00d2ff'
        }
      },
      fontFamily: {
        mono: ['Fira Code', 'monospace', 'Courier New'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgba(0, 240, 255, 0.25)',
        'glow-red': '0 0 25px rgba(239, 68, 68, 0.4)',
        'glow-emerald': '0 0 20px rgba(16, 185, 129, 0.25)',
      },
      animation: {
        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'threat-flash': 'threatFlash 1.5s infinite',
      },
      keyframes: {
        threatFlash: {
          '0%, 100%': { borderColor: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)' },
          '50%': { borderColor: '#b91c1c', backgroundColor: 'rgba(239, 68, 68, 0.25)' },
        }
      }
    },
  },
  plugins: [],
}
