import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { onValue, ref } from "firebase/database";
import { rtdb } from "../services/firebase";
import { useTheme } from "../contexts/ThemeContext";

export function OfflineBanner() {
  const { theme, isDark } = useTheme();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const connectedRef = ref(rtdb, ".info/connected");
    let timer: ReturnType<typeof setTimeout> | null = null;

    const unsubscribe = onValue(connectedRef, (snapshot) => {
      const conectado = snapshot.val() === true;

      if (timer) {
        clearTimeout(timer);
        timer = null;
      }

      if (conectado) {
        setOffline(false);
      } else {
        // Aguarda 3 segundos antes de exibir para evitar piscar ao abrir o app
        timer = setTimeout(() => {
          setOffline(true);
        }, 3000);
      }
    });

    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  if (!offline) return null;

  const sev = theme.severity.ATENCAO;

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: isDark ? sev.darkBackground : sev.background,
          borderColor: sev.main,
        },
      ]}
    >
      <Ionicons name="cloud-offline-outline" size={18} color={sev.main} />
      <Text
        style={[
          styles.text,
          { color: isDark ? sev.darkText : sev.text },
        ]}
      >
        Sem conexão com o servidor — exibindo últimos dados em cache local.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  text: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
  },
});