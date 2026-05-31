/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        tg: {
          blue: "#0088cc",
          dark: "#0e1621",
          panel: "#17212b",
          panel2: "#202b36",
          hover: "#2b5278",
          bubble: "#2b5278",
          bubbleIn: "#182533",
          text: "#e9edf0",
          muted: "#7d8e9a",
        },
      },
      keyframes: {
        slideup: { "0%": { transform: "translateY(8px)", opacity: 0 }, "100%": { transform: "translateY(0)", opacity: 1 } },
        pop: { "0%": { transform: "scale(.8)", opacity: 0 }, "100%": { transform: "scale(1)", opacity: 1 } },
        pulsering: { "0%,100%": { transform: "scale(1)", opacity: 1 }, "50%": { transform: "scale(1.08)", opacity: .85 } },
      },
      animation: {
        slideup: "slideup .2s ease-out",
        pop: "pop .15s ease-out",
        pulsering: "pulsering 1.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
