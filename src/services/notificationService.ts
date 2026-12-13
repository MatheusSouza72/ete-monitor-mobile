import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// Exibe a notificação como banner e reproduz som mesmo com o app aberto
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function inicializarNotificacoes(): Promise<boolean> {
  // 1. Tenta criar o canal de forma isolada para não travar o pedido de permissão no Expo Go
  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Alertas Críticos da ETE",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 300, 250, 300],
        lightColor: "#DC2626",
      });
    } catch (error) {
      console.log("Aviso: canal Android ignorado no Expo Go:", error);
    }
  }

  // 2. Verifica e solicita a permissão mesmo se a criação do canal falhar
  try {
    const { status: statusAtual } = await Notifications.getPermissionsAsync();
    let statusFinal = statusAtual;

    if (statusAtual !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      statusFinal = status;
    }

    console.log("Status da permissão de notificação:", statusFinal);
    return statusFinal === "granted";
  } catch (error) {
    console.log("Erro ao solicitar permissão de notificação:", error);
    return false;
  }
}

export async function dispararAlertaCriticoLocal(
  titulo: string,
  mensagem: string
) {
  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Alerta Crítico: ${titulo}`,
        body: mensagem,
        sound: "default",
        priority: Notifications.AndroidNotificationPriority.MAX,
        color: "#DC2626",
        data: { rota: "/(tabs)/recomendacoes" },
      },
      trigger: null,
    });
    console.log("Notificação local agendada com ID:", id);
  } catch (error) {
    console.log("Erro ao disparar notificação local:", error);
  }
}