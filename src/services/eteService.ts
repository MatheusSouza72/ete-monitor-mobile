import AsyncStorage from "@react-native-async-storage/async-storage";
import { onValue, ref, set, update } from "firebase/database";
import { collection, doc, onSnapshot, setDoc } from "firebase/firestore";
import {
  EquipamentoETE,
  LeituraTempoReal,
  ParametroEfluente,
  RecomendacaoOperacional,
} from "../types/ete";
import { db, rtdb } from "./firebase";

export const PLANTA_ID = "ete-principal";

const CACHE_KEYS = {
  TELEMETRIA: "@ete_cache_telemetria",
  EQUIPAMENTOS: "@ete_cache_equipamentos",
  RECOMENDACOES: "@ete_cache_recomendacoes",
};

// Escuta telemetria em tempo real (Realtime Database) com cache local
export function observarTelemetria(
  callback: (leituras: LeituraTempoReal[]) => void
) {
  AsyncStorage.getItem(CACHE_KEYS.TELEMETRIA).then((cached) => {
    if (cached) callback(JSON.parse(cached));
  });

  const telemetriaRef = ref(rtdb, `plantas/${PLANTA_ID}/telemetria`);
  return onValue(telemetriaRef, (snapshot) => {
    const data = snapshot.val();
    if (!data) {
      callback([]);
      return;
    }
    const lista = Object.values(data) as LeituraTempoReal[];
    callback(lista);
    AsyncStorage.setItem(CACHE_KEYS.TELEMETRIA, JSON.stringify(lista));
  });
}

// Escuta equipamentos em tempo real (Realtime Database) com cache local
export function observarEquipamentos(
  callback: (equipamentos: EquipamentoETE[]) => void
) {
  AsyncStorage.getItem(CACHE_KEYS.EQUIPAMENTOS).then((cached) => {
    if (cached) callback(JSON.parse(cached));
  });

  const equipRef = ref(rtdb, `plantas/${PLANTA_ID}/equipamentos`);
  return onValue(equipRef, (snapshot) => {
    const data = snapshot.val();
    if (!data) {
      callback([]);
      return;
    }
    const lista = Object.values(data) as EquipamentoETE[];
    callback(lista);
    AsyncStorage.setItem(CACHE_KEYS.EQUIPAMENTOS, JSON.stringify(lista));
  });
}

// Escuta recomendações operacionais (Cloud Firestore) com cache local
export function observarRecomendacoes(
  callback: (recomendacoes: RecomendacaoOperacional[]) => void
) {
  AsyncStorage.getItem(CACHE_KEYS.RECOMENDACOES).then((cached) => {
    if (cached) callback(JSON.parse(cached));
  });

  const recRef = collection(db, "plantas", PLANTA_ID, "recomendacoes");
  return onSnapshot(recRef, (snapshot) => {
    const lista: RecomendacaoOperacional[] = snapshot.docs.map((item) => ({
      id: item.id,
      ...(item.data() as Omit<RecomendacaoOperacional, "id">),
    }));
    callback(lista);
    AsyncStorage.setItem(CACHE_KEYS.RECOMENDACOES, JSON.stringify(lista));
  });
}

// Altera o status de um equipamento específico direto no Realtime Database
export async function atualizarStatusEquipamento(
  equipamentoId: string,
  novoStatus: EquipamentoETE["status"]
) {
  const equipRef = ref(
    rtdb,
    `plantas/${PLANTA_ID}/equipamentos/${equipamentoId}`
  );
  await update(equipRef, {
    status: novoStatus,
    atualizadoEm: new Date().toISOString(),
  });
}

// Simulador: preenche o Realtime Database e o Firestore com dados da ETE
export async function simularCenarioETE(cenario: "NORMAL" | "CRITICO") {
  const agora = new Date().toISOString();
  const critico = cenario === "CRITICO";

  // 1. Equipamentos da planta
  const equipamentos: Record<string, EquipamentoETE> = {
    "bomba-recalque": {
      id: "bomba-recalque",
      nome: "Bomba de Recalque",
      tipo: "BOMBA",
      status: "OPERANDO",
      atualizadoEm: agora,
    },
    "tanque-equalizacao": {
      id: "tanque-equalizacao",
      nome: "Tanque de Equalização",
      tipo: "TANQUE",
      status: critico ? "FALHA" : "OPERANDO",
      atualizadoEm: agora,
    },
    "tanque-aeracao": {
      id: "tanque-aeracao",
      nome: "Tanque de Aeração",
      tipo: "TANQUE",
      status: "OPERANDO",
      atualizadoEm: agora,
    },
    "soprador-01": {
      id: "soprador-01",
      nome: "Soprador 01",
      tipo: "SOPRADOR",
      status: critico ? "PARADO" : "OPERANDO",
      atualizadoEm: agora,
    },
    "tanque-decantador": {
      id: "tanque-decantador",
      nome: "Decantador Secundário",
      tipo: "TANQUE",
      status: "OPERANDO",
      atualizadoEm: agora,
    },
    "valvula-retorno": {
      id: "valvula-retorno",
      nome: "Válvula Retorno Lodo",
      tipo: "VALVULA",
      status: "OPERANDO",
      atualizadoEm: agora,
    },
  };

  // 2. Leituras em tempo real dos 7 parâmetros
  const telemetria: Record<ParametroEfluente, LeituraTempoReal> = {
    PH: {
      parametro: "PH",
      valor: critico ? 9.4 : 7.2,
      unidade: "pH",
      unidadeOperacional: "Tanque de Equalização",
      atualizadoEm: agora,
    },
    OD: {
      parametro: "OD",
      valor: critico ? 1.1 : 3.4,
      unidade: "mg/L",
      unidadeOperacional: "Tanque de Aeração",
      atualizadoEm: agora,
    },
    DBO: {
      parametro: "DBO",
      valor: critico ? 85 : 38,
      unidade: "mg/L",
      unidadeOperacional: "Saída Tratada",
      atualizadoEm: agora,
    },
    DQO: {
      parametro: "DQO",
      valor: critico ? 210 : 112,
      unidade: "mg/L",
      unidadeOperacional: "Saída Tratada",
      atualizadoEm: agora,
    },
    SOLIDOS: {
      parametro: "SOLIDOS",
      valor: critico ? 42 : 18,
      unidade: "mg/L",
      unidadeOperacional: "Decantador Secundário",
      atualizadoEm: agora,
    },
    NUTRIENTES: {
      parametro: "NUTRIENTES",
      valor: critico ? 19.5 : 8.2,
      unidade: "mg/L",
      unidadeOperacional: "Saída Tratada",
      atualizadoEm: agora,
    },
    RETORNO_LODO: {
      parametro: "RETORNO_LODO",
      valor: critico ? 48 : 65,
      unidade: "%",
      unidadeOperacional: "Linha de Retorno",
      atualizadoEm: agora,
    },
  };

  // 3. Recomendações nas 4 faixas de severidade
  const recomendacoes: RecomendacaoOperacional[] = [
    {
      id: "rec-critico-ph",
      severidade: "CRITICO",
      titulo: "pH Elevado na Equalização",
      descricao:
        "Leitura de pH em 9.4 está acima do limite operacional seguro (6.0 a 8.5), podendo prejudicar a biomassa.",
      acaoSugerida:
        "Acionar dosagem corretiva de ácido e inspecionar a entrada de efluente bruto imediatamente.",
      parametro: "PH",
      ativo: critico,
      atualizadoEm: agora,
    },
    {
      id: "rec-atencao-lodo",
      severidade: "ATENCAO",
      titulo: "Variação no Retorno de Lodo",
      descricao:
        "A taxa de retorno caiu abaixo da faixa ideal de 60%, indicando possível redução na recirculação.",
      acaoSugerida:
        "Verificar abertura da válvula de retorno e monitorar o nível da manta de lodo no decantador.",
      parametro: "RETORNO_LODO",
      ativo: true,
      atualizadoEm: agora,
    },
    {
      id: "rec-estavel-od",
      severidade: "ESTAVEL",
      titulo: "Oxigênio Dissolvido Estável",
      descricao:
        "Aeração mantendo concentração adequada para os microrganismos aeróbios no reator biológico.",
      acaoSugerida:
        "Manter a rotina padrão de acompanhamento sem necessidade de ajuste manual.",
      parametro: "OD",
      ativo: !critico,
      atualizadoEm: agora,
    },
    {
      id: "rec-dica-energia",
      severidade: "DICA",
      titulo: "Eficiência Energética dos Sopradores",
      descricao:
        "Nos horários de menor carga orgânica, a modulação do soprador reduz o consumo elétrico sem perda de eficiência.",
      acaoSugerida:
        "Avaliar redução de 10% na frequência do inversor do Soprador 01 durante a madrugada.",
      parametro: "OD",
      ativo: true,
      atualizadoEm: agora,
    },
  ];

  await Promise.all([
    set(ref(rtdb, `plantas/${PLANTA_ID}/equipamentos`), equipamentos),
    set(ref(rtdb, `plantas/${PLANTA_ID}/telemetria`), telemetria),
    ...recomendacoes.map((rec) =>
      setDoc(doc(db, "plantas", PLANTA_ID, "recomendacoes", rec.id), rec)
    ),
  ]);
}