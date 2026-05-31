import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext();
export const useTheme = () => useContext(ThemeContext);

const ACCENTS = {
  blue: "#0088cc",
  teal: "#16a394",
  purple: "#8b5cf6",
  pink: "#ec4899",
  orange: "#f97316",
};

export const ThemeProvider = ({ children }) => {
  const [dark, setDark] = useState(() => localStorage.getItem("theme") !== "light");
  const [accent, setAccent] = useState(() => localStorage.getItem("accent") || "blue");

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.classList.toggle("light", !dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    document.documentElement.style.setProperty("--accent", ACCENTS[accent] || ACCENTS.blue);
    localStorage.setItem("accent", accent);
  }, [accent]);

  return (
    <ThemeContext.Provider
      value={{ dark, setDark, accent, setAccent, accents: ACCENTS }}
    >
      {children}
    </ThemeContext.Provider>
  );
};
