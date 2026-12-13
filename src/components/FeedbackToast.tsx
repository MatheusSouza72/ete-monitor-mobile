import React, { useEffect, useRef } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../contexts/ThemeContext";

export interface FeedbackState {
  tipo: "sucesso" | "erro" | "aviso";
  titulo?: string;
  mensagem: string;
}

interface Props {
  feedback: FeedbackState | null;
  onFechar: () => void;
  duracaoMs?: number;
  inline?: boolean;
}

const ICONES: Record<FeedbackState["tipo"], keyof typeof Ionicons.glyphMap> = {
  sucesso: "checkmark-circle",
  aviso: "warning",
  erro: "alert-circle",
};

export function FeedbackToast({
  feedback,
  onFechar,
  duracaoMs,
  inline = false,
}: Props) {
  const { theme, isDark } = useTheme();
  const onFecharRef = useRef(onFechar);

  useEffect(() => {
    onFecharRef.current = onFechar;
  }, [onFechar]);

  useEffect(() => {
    if (!feedback) return;
    const tempo = duracaoMs ?? (feedback.tipo === "sucesso" ? 3000 : 5000);
    const timer = setTimeout(() => {
      onFecharRef.current();
    }, tempo);

    return () => clearTimeout(timer);
  }, [feedback, duracaoMs]);

  if (!feedback) return null;

  const sev =
    feedback.tipo === "sucesso"
      ? theme.severity.ESTAVEL
      : feedback.tipo === "aviso"
      ? theme.severity.ATENCAO
      : theme.severity.CRITICO;

  const bgColor = isDark ? sev.darkBackground : sev.background;
  const textColor = isDark ? sev.darkText : sev.text;

  return (
    <View
      style={[
        styles.box,
        inline ? styles.inline : styles.floating,
        { backgroundColor: bgColor, borderColor: sev.main },
      ]}
    >
      <Ionicons name={ICONES[feedback.tipo]} size={20} color={sev.main} />
      <View style={styles.content}>
        {feedback.titulo ? (
          <Text style={[styles.title, { color: textColor }]}>
            {feedback.titulo}
          </Text>
        ) : null}
        <Text style={[styles.message, { color: textColor }]}>
          {feedback.mensagem}
        </Text>
      </View>
      <TouchableOpacity onPress={onFechar} hitSlop={8}>
        <Ionicons name="close" size={18} color={textColor} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  floating: {
    position: "absolute",
    top: 12,
    left: 14,
    right: 14,
    zIndex: 999,
    elevation: 6,
  },
  inline: {
    marginBottom: 10,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 2,
  },
  message: {
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 17,
  },
});