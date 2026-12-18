// Same theme as the Gemini Canvas original; content scans index.html (incl. JS class strings)
module.exports = {
  darkMode: 'class',
  content: ['./index.html'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        bg: '#0b0d12',
        surface: '#131722',
        surfaceHover: '#1a2030',
        borderDark: '#232a3b',
        accent: '#38bdf8',
      },
    },
  },
};
