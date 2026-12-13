import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../contexts/ThemeContext";
import {
  EquipamentoETE,
  LeituraTempoReal,
  RecomendacaoOperacional,
  RegistroAnalise,
} from "../../types/ete";
import {
  observarEquipamentos,
  observarRecomendacoes,
  observarTelemetria,
} from "../../services/eteService";
import { observarAnalises } from "../../services/analiseService";
import {
  consultarAssistenteETE,
  MensagemChat,
} from "../../services/geminiService";
import { FeedbackState, FeedbackToast } from "../../components/FeedbackToast";

const PERGUNTAS_RAPIDAS = [
  "Faça um diagnóstico geral da ETE agora",
  "Quais ações críticas devo priorizar primeiro?",
  "Quais podem ser as causas dos desvios atuais?",
  "Sugira ajustes para economizar energia",
];

function horaAtual() {
  return new Date().toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function gerarId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function AssistenteScreen() {
  const { theme } = useTheme();
  const scrollRef = useRef<ScrollView>(null);

  const [telemetria, setTelemetria] = useState<LeituraTempoReal[]>([]);
  const [equipamentos, setEquipamentos] = useState<EquipamentoETE[]>([]);
  const [recomendacoes, setRecomendacoes] = useState<RecomendacaoOperacional[]>(
    []
  );
  const [analises, setAnalises] = useState<RegistroAnalise[]>([]);

  const [mensagens, setMensagens] = useState<MensagemChat[]>([]);
  const [entrada, setEntrada] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  useEffect(() => {
    const u1 = observarTelemetria(setTelemetria);
    const u2 = observarEquipamentos(setEquipamentos);
    const u3 = observarRecomendacoes(setRecomendacoes);
    const u4 = observarAnalises(setAnalises);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, []);

  const totalCriticos = recomendacoes.filter(
    (r) => r.ativo && r.severidade === "CRITICO"
  ).length;

  async function enviarPergunta(textoDireto?: string) {
    const texto = (textoDireto ?? entrada).trim();
    if (!texto || enviando) return;

    setFeedback(null);

    const msgOperador: MensagemChat = {
      id: gerarId(),
      autor: "operador",
      texto,
      horario: horaAtual(),
    };

    const historicoParaApi = [...mensagens];
    setMensagens((prev) => [...prev, msgOperador]);
    setEntrada("");
    setEnviando(true);

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const resposta = await consultarAssistenteETE(
        texto,
        {
          telemetria,
          equipamentos,
          recomendacoes,
          ultimasAnalises: analises,
        },
        historicoParaApi
      );

      const msgGemini: MensagemChat = {
        id: gerarId(),
        autor: "gemini",
        texto: resposta,
        horario: horaAtual(),
      };

      setMensagens((prev) => [...prev, msgGemini]);
    } catch (error: any) {
      setFeedback({
        tipo: "erro",
        titulo: "Assistente indisponível",
        mensagem:
          error?.message || "Não foi possível obter resposta do Gemini.",
      });
      setMensagens(historicoParaApi);
      setEntrada(texto);
    } finally {
      setEnviando(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 75}
    >
      {/* Faixa de contexto em tempo real */}
      <View
        style={[
          styles.contextBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <View style={styles.contextInfo}>
          <Ionicons name="sparkles" size={16} color={theme.primary} />
          <Text style={[styles.contextText, { color: theme.textSecondary }]}>
            Lendo {telemetria.length} parâmetro(s) • {equipamentos.length}{" "}
            equip. •{" "}
            <Text
              style={{
                color:
                  totalCriticos > 0
                    ? theme.severity.CRITICO.main
                    : theme.severity.ESTAVEL.main,
                fontWeight: "700",
              }}
            >
              {totalCriticos} crítico(s)
            </Text>
          </Text>
        </View>

        {mensagens.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              setMensagens([]);
              setFeedback(null);
            }}
            disabled={enviando}
          >
            <Text style={[styles.clearText, { color: theme.primary }]}>
              Limpar
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Aviso inline de erro da API */}
      {feedback && (
        <View style={styles.toastWrap}>
          <FeedbackToast
            feedback={feedback}
            onFechar={() => setFeedback(null)}
            inline
          />
        </View>
      )}

      {/* Área de conversa */}
      <ScrollView
        ref={scrollRef}
        style={styles.chatArea}
        contentContainerStyle={styles.chatContent}
        keyboardShouldPersistTaps="handled"
      >
        {mensagens.length === 0 ? (
          <View style={styles.emptyBox}>
            <View
              style={[styles.badgeIcon, { backgroundColor: theme.surface }]}
            >
              <Ionicons name="sparkles" size={30} color={theme.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              Copiloto Operacional da ETE
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
              A cada pergunta, o Gemini analisa automaticamente os valores em
              tempo real, o estado dos equipamentos e os alertas ativos para
              apoiar sua decisão.
            </Text>

            <View style={styles.suggestionsWrap}>
              {PERGUNTAS_RAPIDAS.map((sugestao) => (
                <TouchableOpacity
                  key={sugestao}
                  style={[
                    styles.suggestionBtn,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => enviarPergunta(sugestao)}
                  disabled={enviando}
                >
                  <Text style={[styles.suggestionText, { color: theme.text }]}>
                    {sugestao}
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={15}
                    color={theme.primary}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          mensagens.map((msg) => {
            const isUser = msg.autor === "operador";
            return (
              <View
                key={msg.id}
                style={[
                  styles.bubble,
                  isUser ? styles.userBubble : styles.aiBubble,
                  {
                    backgroundColor: isUser ? theme.primary : theme.surface,
                    borderColor: isUser ? theme.primary : theme.border,
                  },
                ]}
              >
                {!isUser && (
                  <View style={styles.aiHeader}>
                    <Ionicons name="sparkles" size={13} color={theme.primary} />
                    <Text style={[styles.aiLabel, { color: theme.primary }]}>
                      Gemini • Apoio Operacional
                    </Text>
                  </View>
                )}
                <Text
                  selectable
                  style={[
                    styles.bubbleText,
                    { color: isUser ? theme.primaryText : theme.text },
                  ]}
                >
                  {msg.texto}
                </Text>
                <Text
                  style={[
                    styles.bubbleTime,
                    {
                      color: isUser
                        ? `${theme.primaryText}BB`
                        : theme.textSecondary,
                    },
                  ]}
                >
                  {msg.horario}
                </Text>
              </View>
            );
          })
        )}

        {enviando && (
          <View
            style={[
              styles.loadingBubble,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <ActivityIndicator size="small" color={theme.primary} />
            <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
              Analisando dados atuais da estação...
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Atalhos rápidos compactos quando já existe conversa */}
      {mensagens.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.miniChipsBar}
          contentContainerStyle={styles.miniChipsContent}
        >
          {PERGUNTAS_RAPIDAS.map((sugestao) => (
            <TouchableOpacity
              key={sugestao}
              style={[
                styles.miniChip,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
              onPress={() => enviarPergunta(sugestao)}
              disabled={enviando}
            >
              <Text
                style={{ color: theme.text, fontSize: 11, fontWeight: "600" }}
              >
                {sugestao}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Caixa de envio */}
      <View
        style={[
          styles.inputBar,
          { backgroundColor: theme.surface, borderTopColor: theme.border },
        ]}
      >
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: theme.background,
              color: theme.text,
              borderColor: theme.border,
            },
          ]}
          placeholder="Pergunte sobre o estado atual da ETE..."
          placeholderTextColor={theme.textSecondary}
          multiline
          maxLength={600}
          value={entrada}
          onChangeText={setEntrada}
        />
        <TouchableOpacity
          style={[
            styles.sendBtn,
            {
              backgroundColor:
                entrada.trim() && !enviando
                  ? theme.primary
                  : theme.surfaceSecondary,
            },
          ]}
          onPress={() => enviarPergunta()}
          disabled={!entrada.trim() || enviando}
        >
          <Ionicons
            name="send"
            size={18}
            color={
              entrada.trim() && !enviando
                ? theme.primaryText
                : theme.textSecondary
            }
          />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contextBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  contextInfo: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  contextText: { fontSize: 12 },
  clearText: { fontSize: 12, fontWeight: "700", paddingLeft: 10 },
  toastWrap: { paddingHorizontal: 14, paddingTop: 10 },
  chatArea: { flex: 1 },
  chatContent: { padding: 14, paddingBottom: 20 },
  emptyBox: { alignItems: "center", paddingTop: 20 },
  badgeIcon: {
    width: 62,
    height: 62,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    elevation: 2,
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", textAlign: "center" },
  emptyDesc: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  suggestionsWrap: { width: "100%", gap: 8 },
  suggestionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  suggestionText: { fontSize: 13, fontWeight: "600", flex: 1 },
  bubble: {
    maxWidth: "88%",
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  userBubble: { alignSelf: "flex-end", borderBottomRightRadius: 4 },
  aiBubble: { alignSelf: "flex-start", borderBottomLeftRadius: 4 },
  aiHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 5,
  },
  aiLabel: { fontSize: 11, fontWeight: "800" },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleTime: { fontSize: 10, marginTop: 6, alignSelf: "flex-end" },
  loadingBubble: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  miniChipsBar: { maxHeight: 42 },
  miniChipsContent: { paddingHorizontal: 12, gap: 6, alignItems: "center" },
  miniChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 10,
    gap: 8,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    maxHeight: 100,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
});