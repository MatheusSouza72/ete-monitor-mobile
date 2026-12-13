import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import {
  EquipamentoETE,
  LeituraTempoReal,
  ParametroEfluente,
  RecomendacaoOperacional,
} from "../../types/ete";
import {
  atualizarStatusEquipamento,
  observarEquipamentos,
  observarRecomendacoes,
  observarTelemetria,
  simularCenarioETE,
} from "../../services/eteService";
import { CriticalAlertBanner } from "../../components/CriticalAlertBanner";
import { EteDiagram } from "../../components/EteDiagram";
import { OfflineBanner } from "../../components/OfflineBanner";
import { FeedbackState, FeedbackToast } from "../../components/FeedbackToast";

const NOMES_PARAMETROS: Record<ParametroEfluente, string> = {
  PH: "pH",
  OD: "Oxigênio Dissolvido",
  DBO: "DBO",
  DQO: "DQO",
  SOLIDOS: "Sólidos",
  NUTRIENTES: "Nutrientes",
  RETORNO_LODO: "Retorno de Lodo",
};

export default function VisaoGeralScreen() {
  const { user, logout } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();

  const [telemetria, setTelemetria] = useState<LeituraTempoReal[]>([]);
  const [equipamentos, setEquipamentos] = useState<EquipamentoETE[]>([]);
  const [recomendacoes, setRecomendacoes] = useState<RecomendacaoOperacional[]>(
    []
  );
  const [equipamentoSelecionado, setEquipamentoSelecionado] =
    useState<EquipamentoETE | null>(null);
  const [simulando, setSimulando] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [erroEquip, setErroEquip] = useState("");

  useEffect(() => {
    const unsubTel = observarTelemetria(setTelemetria);
    const unsubEq = observarEquipamentos(setEquipamentos);
    const unsubRec = observarRecomendacoes(setRecomendacoes);

    return () => {
      unsubTel();
      unsubEq();
      unsubRec();
    };
  }, []);

  const alertasCriticos = recomendacoes.filter(
    (r) => r.ativo && r.severidade === "CRITICO"
  );

  async function handleSimular(cenario: "NORMAL" | "CRITICO") {
    try {
      setSimulando(true);
      await simularCenarioETE(cenario);
      setFeedback({
        tipo: cenario === "CRITICO" ? "aviso" : "sucesso",
        mensagem: `Cenário ${cenario} gravado no Firebase.`,
      });
    } catch (error: any) {
      console.log("ERRO AO SIMULAR:", error);
      setFeedback({
        tipo: "erro",
        titulo: "Erro no Firebase",
        mensagem: error?.message || "Não foi possível gravar os dados.",
      });
    } finally {
      setSimulando(false);
    }
  }

  async function handleMudarStatus(novoStatus: EquipamentoETE["status"]) {
    if (!equipamentoSelecionado) return;
    setErroEquip("");
    try {
      await atualizarStatusEquipamento(equipamentoSelecionado.id, novoStatus);
      setEquipamentoSelecionado({
        ...equipamentoSelecionado,
        status: novoStatus,
        atualizadoEm: new Date().toISOString(),
      });
    } catch (error: any) {
      setErroEquip(
        error?.message || "Não foi possível atualizar o status agora."
      );
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Cabeçalho rápido do operador */}
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.greeting, { color: theme.text }]}>
              ETE Principal
            </Text>
            <Text style={[styles.operator, { color: theme.textSecondary }]}>
              Operador: {user?.email}
            </Text>
          </View>

          <View style={styles.topActions}>
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
              onPress={toggleTheme}
            >
              <Ionicons
                name={isDark ? "sunny" : "moon"}
                size={20}
                color={theme.text}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
              onPress={logout}
            >
              <Ionicons
                name="log-out-outline"
                size={20}
                color={theme.severity.CRITICO.main}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Aviso de Modo Offline / Cache Local */}
        <OfflineBanner />

        {/* Banner de Alerta Crítico */}
        <CriticalAlertBanner alertasCriticos={alertasCriticos} />

        {/* Painel do Simulador */}
        <View
          style={[
            styles.simBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.simTitle, { color: theme.text }]}>
            Simulador de Sensores (Firebase)
          </Text>
          <View style={styles.simButtons}>
            <TouchableOpacity
              style={[
                styles.simBtn,
                { backgroundColor: theme.severity.ESTAVEL.main },
              ]}
              onPress={() => handleSimular("NORMAL")}
              disabled={simulando}
            >
              {simulando ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.simBtnText}>Simular Normal</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.simBtn,
                { backgroundColor: theme.severity.CRITICO.main },
              ]}
              onPress={() => handleSimular("CRITICO")}
              disabled={simulando}
            >
              {simulando ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.simBtnText}>Simular Crítico</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Diagrama Esquemático Interativo */}
        <EteDiagram
          equipamentos={equipamentos}
          onSelectEquipamento={(eq) => {
            setErroEquip("");
            setEquipamentoSelecionado(eq);
          }}
        />

        {/* Grade de Indicadores em Tempo Real */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Indicadores em Tempo Real
        </Text>

        {telemetria.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={{ color: theme.textSecondary, textAlign: "center" }}>
              Nenhuma leitura encontrada no Realtime Database. Toque em um dos
              botões do Simulador acima para carregar os dados da estação.
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {telemetria.map((item) => (
              <View
                key={item.parametro}
                style={[
                  styles.metricCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text
                  style={[styles.metricName, { color: theme.textSecondary }]}
                  numberOfLines={1}
                >
                  {NOMES_PARAMETROS[item.parametro] || item.parametro}
                </Text>
                <View style={styles.metricValueRow}>
                  <Text style={[styles.metricValue, { color: theme.text }]}>
                    {item.valor}
                  </Text>
                  <Text style={[styles.metricUnit, { color: theme.primary }]}>
                    {item.unidade}
                  </Text>
                </View>
                <Text
                  style={[styles.metricLocal, { color: theme.textSecondary }]}
                  numberOfLines={1}
                >
                  {item.unidadeOperacional}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Aviso discreto que desaparece sozinho */}
      <FeedbackToast feedback={feedback} onFechar={() => setFeedback(null)} />

      {/* Modal de Inspeção do Equipamento clicado no SVG */}
      <Modal
        visible={equipamentoSelecionado !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEquipamentoSelecionado(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              {equipamentoSelecionado?.nome}
            </Text>
            <Text style={[styles.modalMeta, { color: theme.textSecondary }]}>
              Tipo: {equipamentoSelecionado?.tipo} • Status atual:{" "}
              {equipamentoSelecionado?.status}
            </Text>

            {erroEquip !== "" && (
              <Text
                style={[
                  styles.modalError,
                  { color: theme.severity.CRITICO.main },
                ]}
              >
                {erroEquip}
              </Text>
            )}

            <Text style={[styles.modalLabel, { color: theme.text }]}>
              Alterar estado no Realtime Database:
            </Text>
            <View style={styles.statusRow}>
              {(["OPERANDO", "PARADO", "FALHA"] as const).map((st) => {
                const bg =
                  st === "OPERANDO"
                    ? theme.severity.ESTAVEL.main
                    : st === "PARADO"
                    ? theme.severity.ATENCAO.main
                    : theme.severity.CRITICO.main;
                return (
                  <TouchableOpacity
                    key={st}
                    style={[styles.statusBtn, { backgroundColor: bg }]}
                    onPress={() => handleMudarStatus(st)}
                  >
                    <Text style={styles.statusBtnText}>{st}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[
                styles.closeBtn,
                { backgroundColor: theme.surfaceSecondary },
              ]}
              onPress={() => setEquipamentoSelecionado(null)}
            >
              <Text style={[styles.closeBtnText, { color: theme.text }]}>
                Fechar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  greeting: { fontSize: 20, fontWeight: "700" },
  operator: { fontSize: 12, marginTop: 2 },
  topActions: { flexDirection: "row", gap: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  simBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  simTitle: { fontSize: 13, fontWeight: "700", marginBottom: 8 },
  simButtons: { flexDirection: "row", gap: 10 },
  simBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  simBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 10 },
  emptyCard: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
  },
  metricCard: {
    width: "48%",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  metricName: { fontSize: 12, fontWeight: "600" },
  metricValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 5,
    marginTop: 6,
  },
  metricValue: { fontSize: 24, fontWeight: "800" },
  metricUnit: { fontSize: 13, fontWeight: "700" },
  metricLocal: { fontSize: 11, marginTop: 6 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: "700" },
  modalMeta: { fontSize: 13, marginTop: 4, marginBottom: 12 },
  modalError: { fontSize: 12, fontWeight: "600", marginBottom: 10 },
  modalLabel: { fontSize: 13, fontWeight: "600", marginBottom: 10 },
  statusRow: { flexDirection: "row", gap: 8, marginBottom: 18 },
  statusBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  statusBtnText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  closeBtn: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  closeBtnText: { fontSize: 14, fontWeight: "700" },
});