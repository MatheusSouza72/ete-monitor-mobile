import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import {
  Slot,
  useRootNavigationState,
  useRouter,
  useSegments,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";
import { collection, onSnapshot } from "firebase/firestore";
import { AuthProvider, useAuth } from "../contexts/AuthContext";
import { ThemeProvider, useTheme } from "../contexts/ThemeContext";
import { db } from "../services/firebase";
import { PLANTA_ID } from "../services/eteService";
import {
  dispararAlertaCriticoLocal,
  inicializarNotificacoes,
} from "../services/notificationService";
import { RecomendacaoOperacional } from "../types/ete";

function RootNavigator() {
  const { user, loading } = useAuth();
  const { theme, isDark } = useTheme();
  const segments = useSegments();
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const userId = user?.uid;

  // Controle de redirecionamento entre Login e Abas
  useEffect(() => {
    if (loading || !rootNavigationState?.key) return;

    const naTelaDeLogin = segments[0] === "(auth)";

    if (!user && !naTelaDeLogin) {
      router.replace("/(auth)/login");
    } else if (user && naTelaDeLogin) {
      router.replace("/(tabs)");
    }
  }, [user, loading, segments, rootNavigationState?.key, router]);

  // Pede permissão e observa novos alertas críticos no Cloud Firestore
  useEffect(() => {
    if (!userId) return;

    inicializarNotificacoes();

    let primeiraCarga = true;
    const notificados = new Set<string>();
    const recRef = collection(db, "plantas", PLANTA_ID, "recomendacoes");

    const unsubFirestore = onSnapshot(recRef, (snapshot) => {
      // Ignora os alertas que já estavam salvos antes de abrir o aplicativo
      if (primeiraCarga) {
        primeiraCarga = false;
        snapshot.docs.forEach((docSnap) => {
          const dados = docSnap.data() as RecomendacaoOperacional;
          notificados.add(`${docSnap.id}:${dados.atualizadoEm}`);
        });
        return;
      }

      snapshot.docChanges().forEach((change) => {
        if (change.type !== "added" && change.type !== "modified") return;
        const dados = change.doc.data() as RecomendacaoOperacional;
        const chave = `${change.doc.id}:${dados.atualizadoEm}`;

        if (
          dados.ativo &&
          dados.severidade === "CRITICO" &&
          !notificados.has(chave)
        ) {
          notificados.add(chave);
          dispararAlertaCriticoLocal(
            dados.titulo,
            dados.acaoSugerida || dados.descricao
          );
        }
      });
    });

    return () => {
      unsubFirestore();
    };
  }, [userId]);

  // Direciona para a aba de Recomendações quando o operador toca na notificação
  useEffect(() => {
    if (!userId) return;

    const subscription = Notifications.addNotificationResponseReceivedListener(
      () => {
        router.push("/(tabs)/recomendacoes");
      }
    );

    return () => {
      subscription.remove();
    };
  }, [userId, router]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Slot />
      {loading && (
        <View
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            right: 0,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: theme.background,
          }}
        >
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}