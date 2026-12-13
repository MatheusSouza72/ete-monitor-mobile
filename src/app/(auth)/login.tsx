import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";

export default function LoginScreen() {
  const { login } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function handleLogin() {
    setErro("");

    if (!email.trim() || !senha.trim()) {
      setErro("Preencha o e-mail e a senha para entrar.");
      return;
    }

    try {
      setCarregando(true);
      await login(email, senha);
    } catch (error: any) {
      const code = error?.code || "";
      if (
        code === "auth/invalid-credential" ||
        code === "auth/wrong-password" ||
        code === "auth/user-not-found"
      ) {
        setErro("E-mail ou senha incorretos.");
      } else if (code === "auth/invalid-email") {
        setErro("Digite um e-mail válido.");
      } else if (code === "auth/too-many-requests") {
        setErro("Muitas tentativas. Aguarde alguns instantes.");
      } else {
        setErro("Não foi possível conectar. Verifique sua internet.");
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <TouchableOpacity
        style={[styles.themeButton, { backgroundColor: theme.surface }]}
        onPress={toggleTheme}
      >
        <Ionicons
          name={isDark ? "sunny" : "moon"}
          size={20}
          color={theme.text}
        />
      </TouchableOpacity>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={[styles.iconBadge, { backgroundColor: theme.primary }]}>
          <Ionicons name="water" size={32} color={theme.primaryText} />
        </View>

        <Text style={[styles.title, { color: theme.text }]}>ETE Monitor</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Acesso restrito a operadores e supervisores
        </Text>

        {erro !== "" && (
          <View
            style={[
              styles.errorBox,
              {
                backgroundColor: isDark
                  ? theme.severity.CRITICO.darkBackground
                  : theme.severity.CRITICO.background,
              },
            ]}
          >
            <Text
              style={{
                color: isDark
                  ? theme.severity.CRITICO.darkText
                  : theme.severity.CRITICO.text,
                fontSize: 13,
                fontWeight: "600",
              }}
            >
              {erro}
            </Text>
          </View>
        )}

        <Text style={[styles.label, { color: theme.text }]}>E-mail</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.background,
              color: theme.text,
              borderColor: theme.border,
            },
          ]}
          placeholder="operador@ete.com"
          placeholderTextColor={theme.textSecondary}
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={[styles.label, { color: theme.text }]}>Senha</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.background,
              color: theme.text,
              borderColor: theme.border,
            },
          ]}
          placeholder="Digite sua senha"
          placeholderTextColor={theme.textSecondary}
          secureTextEntry
          value={senha}
          onChangeText={setSenha}
        />

        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.primary }]}
          onPress={handleLogin}
          disabled={carregando}
        >
          {carregando ? (
            <ActivityIndicator color={theme.primaryText} />
          ) : (
            <Text style={[styles.buttonText, { color: theme.primaryText }]}>
              Entrar na Planta
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  themeButton: {
    position: "absolute",
    top: 56,
    right: 20,
    padding: 10,
    borderRadius: 999,
    elevation: 2,
  },
  card: {
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    elevation: 3,
  },
  iconBadge: {
    width: 60,
    height: 60,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 24,
  },
  errorBox: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 16,
  },
  button: {
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "700",
  },
});