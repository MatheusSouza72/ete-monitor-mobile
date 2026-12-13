import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppTheme, darkTheme, lightTheme } from "../theme/colors";

interface ThemeContextData {
  theme: AppTheme;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextData>({} as ThemeContextData);
const THEME_STORAGE_KEY = "@ete_monitor_theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    async function loadSavedTheme() {
      try {
        const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (saved === "dark") {
          setIsDark(true);
        }
      } catch (error) {
        console.log("Erro ao carregar tema:", error);
      }
    }
    loadSavedTheme();
  }, []);

  async function toggleTheme() {
    const nextValue = !isDark;
    setIsDark(nextValue);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextValue ? "dark" : "light");
    } catch (error) {
      console.log("Erro ao salvar tema:", error);
    }
  }

  const theme = isDark ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}