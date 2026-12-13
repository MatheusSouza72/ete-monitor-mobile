import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { RecomendacaoOperacional } from "../types/ete";
import { useTheme } from "../contexts/ThemeContext";

interface Props {
  alertasCriticos: RecomendacaoOperacional[];
}

export function CriticalAlertBanner({ alertasCriticos }: Props) {
  const { theme } = useTheme();
  const router = useRouter();

  if (alertasCriticos.length === 0) return null;

  const principal = alertasCriticos[0];

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => router.push("/(tabs)/recomendacoes")}
      style={[
        styles.banner,
        { backgroundColor: theme.severity.CRITICO.main },
      ]}
    >
      <Ionicons name="alert-circle" size={26} color="#FFFFFF" />
      <View style={styles.content}>
        <Text style={styles.badge}>
          AÇÃO NECESSÁRIA ({alertasCriticos.length})
        </Text>
        <Text style={styles.title} numberOfLines={1}>
          {principal.titulo}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          Toque para ver a recomendação operacional
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    gap: 12,
    elevation: 3,
  },
  content: {
    flex: 1,
  },
  badge: {
    color: "#FEE2E2",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 2,
  },
  subtitle: {
    color: "#FEE2E2",
    fontSize: 12,
    marginTop: 2,
  },
});