import React, { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../contexts/ThemeContext";
import {
  RecomendacaoOperacional,
  SeveridadeRecomendacao,
} from "../../types/ete";
import { observarRecomendacoes } from "../../services/eteService";

const ORDEM_SEVERIDADE: SeveridadeRecomendacao[] = [
  "CRITICO",
  "ATENCAO",
  "ESTAVEL",
  "DICA",
];

const ICONES_SEVERIDADE: Record<
  SeveridadeRecomendacao,
  keyof typeof Ionicons.glyphMap
> = {
  CRITICO: "alert-circle",
  ATENCAO: "warning",
  ESTAVEL: "checkmark-circle",
  DICA: "bulb",
};

export default function RecomendacoesScreen() {
  const { theme, isDark } = useTheme();
  const [recomendacoes, setRecomendacoes] = useState<RecomendacaoOperacional[]>(
    []
  );
  const [filtro, setFiltro] = useState<SeveridadeRecomendacao | "TODAS">(
    "TODAS"
  );

  useEffect(() => {
    const unsub = observarRecomendacoes(setRecomendacoes);
    return unsub;
  }, []);

  const ativas = recomendacoes
    .filter((r) => r.ativo)
    .filter((r) => (filtro === "TODAS" ? true : r.severidade === filtro))
    .sort(
      (a, b) =>
        ORDEM_SEVERIDADE.indexOf(a.severidade) -
        ORDEM_SEVERIDADE.indexOf(b.severidade)
    );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Filtros horizontais */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}
      >
        {(["TODAS", ...ORDEM_SEVERIDADE] as const).map((opcao) => {
          const selecionado = filtro === opcao;
          const label =
            opcao === "TODAS" ? "Todas" : theme.severity[opcao].label;
          const corAtiva =
            opcao === "TODAS" ? theme.primary : theme.severity[opcao].main;

          return (
            <TouchableOpacity
              key={opcao}
              onPress={() => setFiltro(opcao)}
              style={[
                styles.chip,
                {
                  backgroundColor: selecionado ? corAtiva : theme.surface,
                  borderColor: selecionado ? corAtiva : theme.border,
                },
              ]}
            >
              <Text
                style={{
                  color: selecionado ? "#FFFFFF" : theme.text,
                  fontSize: 12,
                  fontWeight: "700",
                }}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Lista de cards */}
      <ScrollView contentContainerStyle={styles.listContent}>
        {ativas.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={{ color: theme.textSecondary, textAlign: "center" }}>
              Nenhuma recomendação ativa para este filtro. Use o Simulador na
              aba Visão Geral para gerar cenários de teste.
            </Text>
          </View>
        ) : (
          ativas.map((rec) => {
            const sev = theme.severity[rec.severidade];
            const cardBg = isDark ? sev.darkBackground : sev.background;
            const badgeText = isDark ? sev.darkText : sev.text;

            return (
              <View
                key={rec.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    borderLeftColor: sev.main,
                  },
                ]}
              >
                <View style={styles.cardHeader}>
                  <View
                    style={[styles.sevBadge, { backgroundColor: cardBg }]}
                  >
                    <Ionicons
                      name={ICONES_SEVERIDADE[rec.severidade]}
                      size={15}
                      color={sev.main}
                    />
                    <Text style={[styles.sevLabel, { color: badgeText }]}>
                      {sev.label}
                    </Text>
                  </View>

                  {rec.parametro && (
                    <Text
                      style={[
                        styles.paramTag,
                        {
                          backgroundColor: theme.surfaceSecondary,
                          color: theme.text,
                        },
                      ]}
                    >
                      {rec.parametro}
                    </Text>
                  )}
                </View>

                <Text style={[styles.cardTitle, { color: theme.text }]}>
                  {rec.titulo}
                </Text>
                <Text
                  style={[styles.cardDesc, { color: theme.textSecondary }]}
                >
                  {rec.descricao}
                </Text>

                <View
                  style={[
                    styles.actionBox,
                    { backgroundColor: theme.background },
                  ]}
                >
                  <Text style={[styles.actionLabel, { color: sev.main }]}>
                    Ação sugerida
                  </Text>
                  <Text style={[styles.actionText, { color: theme.text }]}>
                    {rec.acaoSugerida}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterBar: { maxHeight: 56 },
  filterContent: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    alignItems: "center",
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  listContent: {
    padding: 16,
    paddingTop: 6,
    paddingBottom: 32,
  },
  emptyBox: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    borderLeftWidth: 5,
    padding: 14,
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sevBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    gap: 6,
  },
  sevLabel: { fontSize: 12, fontWeight: "700" },
  paramTag: {
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cardTitle: { fontSize: 16, fontWeight: "700", marginBottom: 6 },
  cardDesc: { fontSize: 13, lineHeight: 19, marginBottom: 12 },
  actionBox: {
    padding: 10,
    borderRadius: 8,
  },
  actionLabel: { fontSize: 11, fontWeight: "800", marginBottom: 3 },
  actionText: { fontSize: 13, lineHeight: 18 },
});