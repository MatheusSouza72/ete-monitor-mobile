export const severityColors = {
  CRITICO: {
    main: "#DC2626",
    background: "#FEE2E2",
    darkBackground: "#450A0A",
    text: "#991B1B",
    darkText: "#FCA5A5",
    label: "Ação Necessária",
  },
  ATENCAO: {
    main: "#D97706",
    background: "#FEF3C7",
    darkBackground: "#451A03",
    text: "#92400E",
    darkText: "#FCD34D",
    label: "Atenção",
  },
  ESTAVEL: {
    main: "#16A34A",
    background: "#DCFCE7",
    darkBackground: "#052E16",
    text: "#166534",
    darkText: "#86EFAC",
    label: "Não Requer Atenção",
  },
  DICA: {
    main: "#2563EB",
    background: "#DBEAFE",
    darkBackground: "#172554",
    text: "#1E40AF",
    darkText: "#93C5FD",
    label: "Dicas de Operação",
  },
};

export const lightTheme = {
  mode: "light" as const,
  background: "#F1F5F9",
  surface: "#FFFFFF",
  surfaceSecondary: "#E2E8F0",
  text: "#0F172A",
  textSecondary: "#475569",
  border: "#CBD5E1",
  primary: "#0284C7",
  primaryText: "#FFFFFF",
  tabBar: "#FFFFFF",
  severity: severityColors,
};

export const darkTheme = {
  mode: "dark" as const,
  background: "#0F172A",
  surface: "#1E293B",
  surfaceSecondary: "#334155",
  text: "#F8FAFC",
  textSecondary: "#94A3B8",
  border: "#334155",
  primary: "#38BDF8",
  primaryText: "#0F172A",
  tabBar: "#1E293B",
  severity: severityColors,
};

export type AppTheme = typeof lightTheme | typeof darkTheme;