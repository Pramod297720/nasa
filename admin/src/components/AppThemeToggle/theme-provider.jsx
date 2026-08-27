import { APPTHEME, APPTHEMESTORAGEKEY } from "@/utils/constants";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

const ThemeProviderContext = createContext({
  theme: APPTHEME.SYSTEM,
  setTheme: (theme) => {},
});

export function ThemeProvider({
  children,
  defaultTheme = APPTHEME.SYSTEM,
  storageKey = APPTHEMESTORAGEKEY,
  ...props
}) {
  const [theme, setTheme] = useState(
    () => localStorage.getItem(storageKey) || defaultTheme
  );
  useEffect(() => {
    const root = window.document.documentElement;
    
    // Remove all theme classes first
    root.classList.remove("light", "dark");

    if (theme === APPTHEME.SYSTEM) {
      const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
      root.classList.add(systemTheme);
      return;
    }

    root.classList.add(theme);
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: (theme) => {
        localStorage.setItem(storageKey, theme);
        setTheme(theme);
      },
    }),
    [storageKey]
  );

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);

  if (context === undefined)
    throw new Error("useTheme must be used within a ThemeProvider");

  return context;
};
