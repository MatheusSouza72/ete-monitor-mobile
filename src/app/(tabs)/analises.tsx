import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import {
  LeituraTempoReal,
  ParametroEfluente,
  RegistroAnalise,
} from "../../types/ete";
import {
  gerarHistoricoExemplo,
  ItemAnaliseLote,
  observarAnalises,
  PARAMETROS_INFO,
  registrarAnalisesEmLote,
} from "../../services/analiseService";
import { observarTelemetria } from "../../services/eteService";
import { comprimirEEnviarImagem } from "../../services/cloudinaryService";
import { ParameterChart } from "../../components/ParameterChart";
import { FeedbackState, FeedbackToast } from "../../components/FeedbackToast";

const TODOS_PARAMETROS: ParametroEfluente[] = [
  "PH",
  "OD",
  "DBO",
  "DQO",
  "SOLIDOS",
  "NUTRIENTES",
  "RETORNO_LODO",
];

type PeriodoFiltro = "24H" | "7D" | "30D" | "TODOS";

const PERIODOS: { id: PeriodoFiltro; label: string; ms: number | null }[] = [
  { id: "24H", label: "24h", ms: 24 * 60 * 60 * 1000 },
  { id: "7D", label: "7 dias", ms: 7 * 24 * 60 * 60 * 1000 },
  { id: "30D", label: "30 dias", ms: 30 * 24 * 60 * 60 * 1000 },
  { id: "TODOS", label: "Todos", ms: null },
];

interface ItemFormulario {
  selecionado: boolean;
  valor: string;
  valorAnterior: number | null;
}

type MapaFormulario = Record<ParametroEfluente, ItemFormulario>;

function formatarDataHora(iso: string) {
  const d = new Date(iso);
  return `${d.toLocaleDateString("pt-BR")} às ${d.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

function foiAlterado(item: ItemFormulario): boolean {
  if (item.valorAnterior === null) return true;
  const num = parseFloat(item.valor.replace(",", ".").trim());
  if (isNaN(num)) return true;
  return Math.abs(num - item.valorAnterior) > 0.0001;
}

function criarMapaInicial(
  telemetria: LeituraTempoReal[],
  analises: RegistroAnalise[],
  preencherAtuais: boolean
): MapaFormulario {
  const mapa = {} as MapaFormulario;

  for (const param of TODOS_PARAMETROS) {
    const leituraRtdb = telemetria.find((t) => t.parametro === param);
    const leituraHist = analises.find((a) => a.parametro === param);
    const valorAnterior = leituraRtdb?.valor ?? leituraHist?.valor ?? null;

    const devePreencher = preencherAtuais && valorAnterior !== null;
    mapa[param] = {
      selecionado: devePreencher,
      valor: devePreencher ? String(valorAnterior) : "",
      valorAnterior,
    };
  }

  return mapa;
}

export default function AnalisesScreen() {
  const { user } = useAuth();
  const { theme, isDark } = useTheme();

  const [analises, setAnalises] = useState<RegistroAnalise[]>([]);
  const [telemetria, setTelemetria] = useState<LeituraTempoReal[]>([]);
  const [parametroFiltro, setParametroFiltro] =
    useState<ParametroEfluente>("PH");
  const [periodoFiltro, setPeriodoFiltro] = useState<PeriodoFiltro>("30D");

  const [modalAberto, setModalAberto] = useState(false);
  const [formMapa, setFormMapa] = useState<MapaFormulario>(() =>
    criarMapaInicial([], [], false)
  );
  const [obsForm, setObsForm] = useState("");
  const [fotoLocalUri, setFotoLocalUri] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [gerandoExemplo, setGerandoExemplo] = useState(false);
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null);

  const [feedbackTela, setFeedbackTela] = useState<FeedbackState | null>(null);
  const [feedbackModal, setFeedbackModal] = useState<FeedbackState | null>(
    null
  );
  const [uploadFalhou, setUploadFalhou] = useState<{
    itens: ItemAnaliseLote[];
    motivo: string;
  } | null>(null);

  useEffect(() => {
    const unsubAnalises = observarAnalises(setAnalises);
    const unsubTel = observarTelemetria(setTelemetria);
    return () => {
      unsubAnalises();
      unsubTel();
    };
  }, []);

  const analisesFiltradas = useMemo(() => {
    const periodoObj = PERIODOS.find((p) => p.id === periodoFiltro);
    const limiteMs = periodoObj?.ms ? Date.now() - periodoObj.ms : null;

    return analises.filter((item) => {
      if (item.parametro !== parametroFiltro) return false;
      if (limiteMs && new Date(item.criadoEm).getTime() < limiteMs) return false;
      return true;
    });
  }, [analises, parametroFiltro, periodoFiltro]);

  const resumoSelecao = useMemo(() => {
    let selecionados = 0;
    let alterados = 0;
    for (const p of TODOS_PARAMETROS) {
      const item = formMapa[p];
      if (item.selecionado) {
        selecionados++;
        if (foiAlterado(item)) alterados++;
      }
    }
    return { selecionados, alterados, mantidos: selecionados - alterados };
  }, [formMapa]);

  function abrirFormulario() {
    setFormMapa(criarMapaInicial(telemetria, analises, true));
    setObsForm("");
    setFotoLocalUri(null);
    setFeedbackModal(null);
    setUploadFalhou(null);
    setModalAberto(true);
  }

  function handleRepetirAtuais() {
    const novoMapa = criarMapaInicial(telemetria, analises, true);
    const temAlgum = TODOS_PARAMETROS.some((p) => novoMapa[p].selecionado);
    if (!temAlgum) {
      setFeedbackModal({
        tipo: "aviso",
        mensagem:
          "Ainda não existem dados salvos para repetir. Preencha os valores manualmente.",
      });
      return;
    }
    setFeedbackModal(null);
    setUploadFalhou(null);
    setFormMapa(novoMapa);
  }

  function handleLimparCampos() {
    setFeedbackModal(null);
    setUploadFalhou(null);
    setFormMapa(criarMapaInicial(telemetria, analises, false));
  }

  function handleToggleParametro(param: ParametroEfluente) {
    setUploadFalhou(null);
    setFormMapa((prev) => {
      const atual = prev[param];
      const proximoSelecionado = !atual.selecionado;
      const valorAtualizado =
        proximoSelecionado &&
        !atual.valor.trim() &&
        atual.valorAnterior !== null
          ? String(atual.valorAnterior)
          : atual.valor;

      return {
        ...prev,
        [param]: {
          ...atual,
          selecionado: proximoSelecionado,
          valor: valorAtualizado,
        },
      };
    });
  }

  function handleAlterarValor(param: ParametroEfluente, texto: string) {
    setUploadFalhou(null);
    setFormMapa((prev) => ({
      ...prev,
      [param]: {
        ...prev[param],
        valor: texto,
        selecionado: texto.trim().length > 0,
      },
    }));
  }

  async function escolherImagem(origem: "CAMERA" | "GALERIA") {
    try {
      const perm =
        origem === "CAMERA"
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!perm.granted) {
        setFeedbackModal({
          tipo: "aviso",
          titulo: "Permissão necessária",
          mensagem:
            origem === "CAMERA"
              ? "Libere o acesso à câmera para fotografar ocorrências em campo."
              : "Libere o acesso à galeria para anexar imagens.",
        });
        return;
      }

      const res =
        origem === "CAMERA"
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ["images"],
              quality: 0.7,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ["images"],
              quality: 0.7,
            });

      if (!res.canceled && res.assets[0]) {
        setFotoLocalUri(res.assets[0].uri);
        setUploadFalhou(null);
      }
    } catch (error: any) {
      setFeedbackModal({
        tipo: "erro",
        mensagem: error?.message || "Não foi possível selecionar a foto.",
      });
    }
  }

  async function concluirGravacaoLote(
    itensValidados: ItemAnaliseLote[],
    fotoUrl?: string,
    fotoPublicId?: string
  ) {
    const resultado = await registrarAnalisesEmLote({
      itens: itensValidados,
      observacao: obsForm,
      fotoUrl,
      fotoPublicId,
      registradoPor: user?.email || "operador",
    });

    setUploadFalhou(null);
    setModalAberto(false);

    const linhaResumo = `${resultado.totalSalvos} parâmetro(s) salvo(s) (${resultado.alterados} alt., ${resultado.mantidos} mant.).`;

    if (resultado.criticos.length > 0) {
      setFeedbackTela({
        tipo: "aviso",
        titulo: `Ronda salva com ${resultado.criticos.length} alerta(s) crítico(s)`,
        mensagem: `${linhaResumo} Confira a aba Recomendações.`,
      });
    } else {
      setFeedbackTela({
        tipo: "sucesso",
        titulo: "Ronda registrada",
        mensagem: linhaResumo,
      });
    }
  }

  async function handleConfirmarSemFoto() {
    if (!uploadFalhou) return;
    try {
      setSalvando(true);
      await concluirGravacaoLote(uploadFalhou.itens);
    } catch (error: any) {
      setFeedbackModal({
        tipo: "erro",
        mensagem: error?.message || "Não foi possível gravar a ronda.",
      });
    } finally {
      setSalvando(false);
    }
  }

  async function handleSalvarLote() {
    setFeedbackModal(null);
    setUploadFalhou(null);

    const itensValidados: ItemAnaliseLote[] = [];

    for (const param of TODOS_PARAMETROS) {
      const item = formMapa[param];
      if (!item.selecionado) continue;

      const numeroLimpo = item.valor.replace(",", ".").trim();
      const valorNumerico = parseFloat(numeroLimpo);

      if (isNaN(valorNumerico)) {
        setFeedbackModal({
          tipo: "erro",
          mensagem: `Informe um número válido para ${PARAMETROS_INFO[param].nome} ou desmarque a caixa ao lado.`,
        });
        return;
      }

      itensValidados.push({
        parametro: param,
        valor: valorNumerico,
        alterado: foiAlterado(item),
      });
    }

    if (itensValidados.length === 0) {
      setFeedbackModal({
        tipo: "aviso",
        mensagem:
          "Marque e preencha pelo menos um parâmetro ou toque em Repetir atuais.",
      });
      return;
    }

    try {
      setSalvando(true);
      let fotoUrl: string | undefined;
      let fotoPublicId: string | undefined;

      if (fotoLocalUri) {
        try {
          const upload = await comprimirEEnviarImagem(fotoLocalUri);
          fotoUrl = upload.fotoUrl;
          fotoPublicId = upload.fotoPublicId;
        } catch (uploadError: any) {
          setUploadFalhou({
            itens: itensValidados,
            motivo:
              uploadError?.message || "Erro de conexão com o Cloudinary.",
          });
          return;
        }
      }

      await concluirGravacaoLote(itensValidados, fotoUrl, fotoPublicId);
    } catch (error: any) {
      setFeedbackModal({
        tipo: "erro",
        mensagem:
          error?.message || "Não foi possível gravar a ronda no Firebase.",
      });
    } finally {
      setSalvando(false);
    }
  }

  async function handleGerarExemplo() {
    try {
      setGerandoExemplo(true);
      await gerarHistoricoExemplo(user?.email || "operador@ete.com");
      setFeedbackTela({
        tipo: "sucesso",
        mensagem: "Leituras históricas de exemplo criadas.",
      });
    } catch (error: any) {
      setFeedbackTela({
        tipo: "erro",
        mensagem: error?.message || "Falha ao gerar dados de exemplo.",
      });
    } finally {
      setGerandoExemplo(false);
    }
  }

  const infoAtual = PARAMETROS_INFO[parametroFiltro];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Ações principais no topo */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
            onPress={abrirFormulario}
          >
            <Ionicons
              name="clipboard-outline"
              size={20}
              color={theme.primaryText}
            />
            <Text style={[styles.primaryBtnText, { color: theme.primaryText }]}>
              Nova Ronda Completa / Foto
            </Text>
          </TouchableOpacity>

          {analises.length === 0 && (
            <TouchableOpacity
              style={[
                styles.secondaryBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
              onPress={handleGerarExemplo}
              disabled={gerandoExemplo}
            >
              {gerandoExemplo ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
                  Exemplos
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Seletor de Parâmetro */}
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          Parâmetro
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {TODOS_PARAMETROS.map((param) => {
            const ativo = parametroFiltro === param;
            return (
              <TouchableOpacity
                key={param}
                onPress={() => setParametroFiltro(param)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: ativo ? theme.primary : theme.surface,
                    borderColor: ativo ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: ativo ? theme.primaryText : theme.text,
                    fontSize: 12,
                    fontWeight: "700",
                  }}
                >
                  {param === "RETORNO_LODO" ? "Lodo" : param}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Filtro de Período */}
        <View style={styles.periodRow}>
          {PERIODOS.map((p) => {
            const ativo = periodoFiltro === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                onPress={() => setPeriodoFiltro(p.id)}
                style={[
                  styles.periodBtn,
                  {
                    backgroundColor: ativo
                      ? theme.surfaceSecondary
                      : theme.surface,
                    borderColor: ativo ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: ativo ? theme.primary : theme.textSecondary,
                    fontSize: 12,
                    fontWeight: "700",
                  }}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Gráfico de Evolução */}
        <ParameterChart
          titulo={infoAtual.nome}
          unidade={infoAtual.unidade}
          faixaIdeal={infoAtual.faixaIdeal}
          dados={analisesFiltradas}
        />

        {/* Lista de Histórico */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Histórico de Medições ({analisesFiltradas.length})
        </Text>

        {analisesFiltradas.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={{ color: theme.textSecondary, textAlign: "center" }}>
              Nenhum registro encontrado para {infoAtual.nome} no período
              selecionado.
            </Text>
          </View>
        ) : (
          analisesFiltradas.map((item) => (
            <View
              key={item.id}
              style={[
                styles.historyCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={styles.historyTop}>
                <View style={styles.valueBadge}>
                  <Text style={[styles.historyValue, { color: theme.text }]}>
                    {item.valor}
                  </Text>
                  <Text style={[styles.historyUnit, { color: theme.primary }]}>
                    {item.unidade}
                  </Text>
                </View>
                <Text
                  style={[styles.historyDate, { color: theme.textSecondary }]}
                >
                  {formatarDataHora(item.criadoEm)}
                </Text>
              </View>

              {item.observacao ? (
                <Text style={[styles.historyObs, { color: theme.text }]}>
                  {item.observacao}
                </Text>
              ) : null}

              {item.fotoUrl ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setFotoAmpliada(item.fotoUrl!)}
                  style={styles.photoWrapper}
                >
                  <Image
                    source={{ uri: item.fotoUrl }}
                    style={styles.historyPhoto}
                    resizeMode="cover"
                  />
                  <Text style={[styles.photoHint, { color: theme.primary }]}>
                    Toque na imagem para ampliar (Cloudinary)
                  </Text>
                </TouchableOpacity>
              ) : null}

              <Text
                style={[styles.historyAuthor, { color: theme.textSecondary }]}
              >
                Registrado por: {item.registradoPor}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      {/* Aviso discreto na tela principal */}
      <FeedbackToast
        feedback={feedbackTela}
        onFechar={() => setFeedbackTela(null)}
      />

      {/* Modal: Formulário Completo de Ronda */}
      <Modal
        visible={modalAberto}
        animationType="slide"
        transparent
        onRequestClose={() => !salvando && setModalAberto(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  Ronda Operacional Completa
                </Text>
                <Text style={[styles.modalSub, { color: theme.textSecondary }]}>
                  Edite apenas o que mudou ou repita os valores atuais para
                  manter o registro atualizado.
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => !salvando && setModalAberto(false)}
                style={{ paddingLeft: 8 }}
              >
                <Ionicons name="close" size={24} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.quickRow}>
              <TouchableOpacity
                style={[
                  styles.quickBtn,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme.primary,
                  },
                ]}
                onPress={handleRepetirAtuais}
              >
                <Ionicons name="refresh" size={15} color={theme.primary} />
                <Text style={[styles.quickBtnText, { color: theme.primary }]}>
                  Repetir atuais
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.quickBtn,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme.border,
                  },
                ]}
                onPress={handleLimparCampos}
              >
                <Ionicons
                  name="backspace-outline"
                  size={15}
                  color={theme.textSecondary}
                />
                <Text
                  style={[styles.quickBtnText, { color: theme.textSecondary }]}
                >
                  Limpar tudo
                </Text>
              </TouchableOpacity>
            </View>

            {/* Aviso inline dentro do formulário */}
            <FeedbackToast
              feedback={feedbackModal}
              onFechar={() => setFeedbackModal(null)}
              inline
            />

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {TODOS_PARAMETROS.map((param) => {
                const meta = PARAMETROS_INFO[param];
                const item = formMapa[param];
                const alterado = item.selecionado && foiAlterado(item);
                const mantido = item.selecionado && !alterado;

                return (
                  <View
                    key={param}
                    style={[
                      styles.paramRowCard,
                      {
                        backgroundColor: theme.background,
                        borderColor: alterado
                          ? theme.severity.ATENCAO.main
                          : item.selecionado
                          ? theme.primary
                          : theme.border,
                        opacity: item.selecionado ? 1 : 0.65,
                      },
                    ]}
                  >
                    <TouchableOpacity
                      style={styles.paramRowLeft}
                      onPress={() => handleToggleParametro(param)}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={item.selecionado ? "checkbox" : "square-outline"}
                        size={22}
                        color={
                          item.selecionado
                            ? theme.primary
                            : theme.textSecondary
                        }
                      />
                      <View style={{ flex: 1 }}>
                        <View style={styles.paramTitleLine}>
                          <Text
                            style={[styles.paramName, { color: theme.text }]}
                            numberOfLines={1}
                          >
                            {meta.nome}
                          </Text>
                          {alterado && (
                            <Text
                              style={[
                                styles.statusTag,
                                {
                                  backgroundColor: isDark
                                    ? theme.severity.ATENCAO.darkBackground
                                    : theme.severity.ATENCAO.background,
                                  color: isDark
                                    ? theme.severity.ATENCAO.darkText
                                    : theme.severity.ATENCAO.text,
                                },
                              ]}
                            >
                              Alterado
                            </Text>
                          )}
                          {mantido && (
                            <Text
                              style={[
                                styles.statusTag,
                                {
                                  backgroundColor: isDark
                                    ? theme.severity.DICA.darkBackground
                                    : theme.severity.DICA.background,
                                  color: isDark
                                    ? theme.severity.DICA.darkText
                                    : theme.severity.DICA.text,
                                },
                              ]}
                            >
                              Mantido
                            </Text>
                          )}
                        </View>
                        <Text
                          style={[
                            styles.paramMetaText,
                            { color: theme.textSecondary },
                          ]}
                        >
                          Meta: {meta.faixaIdeal}
                          {item.valorAnterior !== null
                            ? ` • Atual: ${item.valorAnterior} ${meta.unidade}`
                            : " • Sem leitura"}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    <View style={styles.paramInputWrap}>
                      <TextInput
                        style={[
                          styles.paramInput,
                          {
                            backgroundColor: theme.surface,
                            color: theme.text,
                            borderColor: theme.border,
                          },
                        ]}
                        placeholder="--"
                        placeholderTextColor={theme.textSecondary}
                        keyboardType="decimal-pad"
                        value={item.valor}
                        onChangeText={(txt) => handleAlterarValor(param, txt)}
                      />
                      <Text
                        style={[
                          styles.paramUnitSmall,
                          { color: theme.textSecondary },
                        ]}
                      >
                        {meta.unidade}
                      </Text>
                    </View>
                  </View>
                );
              })}

              <Text style={[styles.formLabel, { color: theme.text }]}>
                Observação da ronda (opcional)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: theme.background,
                    color: theme.text,
                    borderColor: theme.border,
                  },
                ]}
                placeholder="Ex.: Ronda do turno noturno, espuma leve na aeração..."
                placeholderTextColor={theme.textSecondary}
                multiline
                numberOfLines={3}
                value={obsForm}
                onChangeText={setObsForm}
              />

              <Text style={[styles.formLabel, { color: theme.text }]}>
                Foto da ronda (opcional — enviada uma única vez)
              </Text>
              <View style={styles.photoBtnsRow}>
                <TouchableOpacity
                  style={[
                    styles.photoBtn,
                    {
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => escolherImagem("CAMERA")}
                >
                  <Ionicons
                    name="camera-outline"
                    size={18}
                    color={theme.primary}
                  />
                  <Text style={[styles.photoBtnText, { color: theme.text }]}>
                    Tirar Foto
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.photoBtn,
                    {
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => escolherImagem("GALERIA")}
                >
                  <Ionicons
                    name="images-outline"
                    size={18}
                    color={theme.primary}
                  />
                  <Text style={[styles.photoBtnText, { color: theme.text }]}>
                    Galeria
                  </Text>
                </TouchableOpacity>
              </View>

              {fotoLocalUri && (
                <View style={styles.previewBox}>
                  <Image
                    source={{ uri: fotoLocalUri }}
                    style={styles.previewImg}
                  />
                  <TouchableOpacity
                    style={styles.removePhotoBtn}
                    onPress={() => {
                      setFotoLocalUri(null);
                      setUploadFalhou(null);
                    }}
                  >
                    <Ionicons name="trash" size={16} color="#FFFFFF" />
                    <Text
                      style={{
                        color: "#FFFFFF",
                        fontSize: 12,
                        fontWeight: "700",
                      }}
                    >
                      Remover foto
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>

            {/* Confirmação inline caso o upload da foto falhe */}
            {uploadFalhou && (
              <View
                style={[
                  styles.uploadFallbackBox,
                  {
                    backgroundColor: isDark
                      ? theme.severity.ATENCAO.darkBackground
                      : theme.severity.ATENCAO.background,
                    borderColor: theme.severity.ATENCAO.main,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.uploadFallbackTitle,
                    {
                      color: isDark
                        ? theme.severity.ATENCAO.darkText
                        : theme.severity.ATENCAO.text,
                    },
                  ]}
                >
                  Falha ao enviar a foto: {uploadFalhou.motivo}
                </Text>
                <View style={styles.uploadFallbackActions}>
                  <TouchableOpacity
                    style={[
                      styles.fallbackBtn,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      },
                    ]}
                    onPress={() => setUploadFalhou(null)}
                    disabled={salvando}
                  >
                    <Text style={[styles.fallbackBtnText, { color: theme.text }]}>
                      Cancelar
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.fallbackBtn,
                      {
                        backgroundColor: theme.severity.ATENCAO.main,
                        borderColor: theme.severity.ATENCAO.main,
                      },
                    ]}
                    onPress={handleConfirmarSemFoto}
                    disabled={salvando}
                  >
                    <Text style={[styles.fallbackBtnText, { color: "#FFFFFF" }]}>
                      Salvar sem foto
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.saveBtn,
                {
                  backgroundColor:
                    resumoSelecao.selecionados > 0
                      ? theme.primary
                      : theme.surfaceSecondary,
                },
              ]}
              onPress={handleSalvarLote}
              disabled={salvando || resumoSelecao.selecionados === 0}
            >
              {salvando ? (
                <ActivityIndicator color={theme.primaryText} />
              ) : (
                <Text
                  style={[
                    styles.saveBtnText,
                    {
                      color:
                        resumoSelecao.selecionados > 0
                          ? theme.primaryText
                          : theme.textSecondary,
                    },
                  ]}
                >
                  Salvar {resumoSelecao.selecionados} parâmetro(s) •{" "}
                  {resumoSelecao.alterados} alt. / {resumoSelecao.mantidos}{" "}
                  mant.
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal: Foto Ampliada */}
      <Modal
        visible={fotoAmpliada !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setFotoAmpliada(null)}
      >
        <View style={styles.lightboxOverlay}>
          <TouchableOpacity
            style={styles.lightboxClose}
            onPress={() => setFotoAmpliada(null)}
          >
            <Ionicons name="close-circle" size={36} color="#FFFFFF" />
          </TouchableOpacity>
          {fotoAmpliada && (
            <Image
              source={{ uri: fotoAmpliada }}
              style={styles.lightboxImg}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  actionsRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  primaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  primaryBtnText: { fontSize: 14, fontWeight: "700" },
  secondaryBtn: {
    paddingHorizontal: 14,
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 1,
  },
  secondaryBtnText: { fontSize: 12, fontWeight: "700" },
  label: { fontSize: 12, fontWeight: "700", marginBottom: 6 },
  chipsRow: { gap: 8, paddingBottom: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  periodRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  periodBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 10 },
  emptyCard: { padding: 20, borderRadius: 12, borderWidth: 1 },
  historyCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
  },
  historyTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 6,
  },
  valueBadge: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  historyValue: { fontSize: 22, fontWeight: "800" },
  historyUnit: { fontSize: 13, fontWeight: "700" },
  historyDate: { fontSize: 11 },
  historyObs: { fontSize: 13, lineHeight: 18, marginBottom: 8 },
  photoWrapper: { marginTop: 4, marginBottom: 8 },
  historyPhoto: { width: "100%", height: 170, borderRadius: 10 },
  photoHint: { fontSize: 11, fontWeight: "600", marginTop: 4 },
  historyAuthor: { fontSize: 11, marginTop: 4 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
  },
  modalCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 16,
    maxHeight: "92%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: "700" },
  modalSub: { fontSize: 12, lineHeight: 16, marginTop: 2 },
  quickRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  quickBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  quickBtnText: { fontSize: 12, fontWeight: "700" },
  paramRowCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    gap: 10,
  },
  paramRowLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  paramTitleLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  paramName: { fontSize: 13, fontWeight: "700" },
  statusTag: {
    fontSize: 10,
    fontWeight: "800",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: "hidden",
  },
  paramMetaText: { fontSize: 11, marginTop: 2 },
  paramInputWrap: { alignItems: "center", width: 78 },
  paramInput: {
    width: "100%",
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  paramUnitSmall: { fontSize: 10, fontWeight: "600", marginTop: 2 },
  formLabel: { fontSize: 13, fontWeight: "600", marginBottom: 6, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 8,
  },
  textArea: { minHeight: 68, textAlignVertical: "top" },
  photoBtnsRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  photoBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  photoBtnText: { fontSize: 13, fontWeight: "600" },
  previewBox: { marginBottom: 12, position: "relative" },
  previewImg: { width: "100%", height: 150, borderRadius: 10 },
  removePhotoBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(220, 38, 38, 0.9)",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  uploadFallbackBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
    gap: 8,
  },
  uploadFallbackTitle: {
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 16,
  },
  uploadFallbackActions: {
    flexDirection: "row",
    gap: 8,
  },
  fallbackBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  fallbackBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  saveBtn: {
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  saveBtnText: { fontSize: 13, fontWeight: "700" },
  lightboxOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.92)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  lightboxClose: { position: "absolute", top: 48, right: 20, zIndex: 10 },
  lightboxImg: { width: "100%", height: "80%" },
});