import AsyncStorage from "@react-native-async-storage/async-storage";
import { ref, set, update } from "firebase/database";
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import {
  ParametroEfluente,
  RecomendacaoOperacional,
  RegistroAnalise,
  SeveridadeRecomendacao,
} from "../types/ete";
import { PLANTA_ID } from "./eteService";
import { db, rtdb } from "./firebase";

const CACHE_ANALISES_KEY = "@ete_cache_analises";

export interface ParametroMeta {
  nome: string;
  unidade: string;
  unidadeOperacional: string;
  faixaIdeal: string;
}

export const PARAMETROS_INFO: Record<ParametroEfluente, ParametroMeta> = {
  PH: {
    nome: "pH",
    unidade: "pH",
    unidadeOperacional: "Tanque de Equalização",
    faixaIdeal: "6.5 a 8.5",
  },
  OD: {
    nome: "Oxigênio Dissolvido (OD)",
    unidade: "mg/L",
    unidadeOperacional: "Tanque de Aeração",
    faixaIdeal: "2.0 a 5.0 mg/L",
  },
  DBO: {
    nome: "DBO",
    unidade: "mg/L",
    unidadeOperacional: "Saída Tratada",
    faixaIdeal: "até 60 mg/L",
  },
  DQO: {
    nome: "DQO",
    unidade: "mg/L",
    unidadeOperacional: "Saída Tratada",
    faixaIdeal: "até 150 mg/L",
  },
  SOLIDOS: {
    nome: "Sólidos Suspensos",
    unidade: "mg/L",
    unidadeOperacional: "Decantador Secundário",
    faixaIdeal: "até 30 mg/L",
  },
  NUTRIENTES: {
    nome: "Nutrientes (N/P)",
    unidade: "mg/L",
    unidadeOperacional: "Saída Tratada",
    faixaIdeal: "até 15 mg/L",
  },
  RETORNO_LODO: {
    nome: "Retorno de Lodo",
    unidade: "%",
    unidadeOperacional: "Linha de Retorno",
    faixaIdeal: "55% a 80%",
  },
};

// Motor de avaliação de limites operacionais
export function avaliarParametro(
  parametro: ParametroEfluente,
  valor: number
): Omit<RecomendacaoOperacional, "id" | "ativo" | "atualizadoEm"> {
  switch (parametro) {
    case "PH":
      if (valor < 6.0 || valor > 8.5) {
        return {
          severidade: "CRITICO",
          parametro,
          titulo: `pH fora da faixa crítica (${valor})`,
          descricao: `O pH medido em ${valor} está fora dos limites seguros (6.0 a 8.5), colocando em risco a biomassa do reator.`,
          acaoSugerida:
            valor > 8.5
              ? "Acionar dosagem corretiva de ácido e verificar descarte alcalino na entrada."
              : "Acionar dosagem de alcalinizante e inspecionar efluente bruto imediatamente.",
        };
      }
      if (valor < 6.5 || valor > 8.0) {
        return {
          severidade: "ATENCAO",
          parametro,
          titulo: `Tendência de desvio no pH (${valor})`,
          descricao: `O pH está próximo ao limite operacional aceitável.`,
          acaoSugerida:
            "Realizar nova coleta em 2 horas e conferir nível do tanque de produtos químicos.",
        };
      }
      return {
        severidade: "ESTAVEL",
        parametro,
        titulo: `pH dentro da normalidade (${valor})`,
        descricao: "Condição favorável para estabilidade biológica do sistema.",
        acaoSugerida: "Manter rotina padrão de monitoramento.",
      };

    case "OD":
      if (valor < 1.5) {
        return {
          severidade: "CRITICO",
          parametro,
          titulo: `Oxigênio Dissolvido crítico (${valor} mg/L)`,
          descricao:
            "Concentração abaixo de 1.5 mg/L pode gerar condições anóxicas e perda de eficiência biológica.",
          acaoSugerida:
            "Verificar operação dos sopradores, pressão da linha de ar e aumentar aeração imediatamente.",
        };
      }
      if (valor < 2.0 || valor > 5.5) {
        return {
          severidade: "ATENCAO",
          parametro,
          titulo: `Oxigênio Dissolvido em atenção (${valor} mg/L)`,
          descricao:
            valor < 2.0
              ? "OD próximo ao limite mínimo recomendado para aeração."
              : "OD elevado indica possível excesso de aeração e gasto energético desnecessário.",
          acaoSugerida:
            valor < 2.0
              ? "Aumentar frequência do inversor do soprador e monitorar carga orgânica."
              : "Avaliar redução gradual da rotação dos sopradores.",
        };
      }
      return {
        severidade: "ESTAVEL",
        parametro,
        titulo: `Oxigênio Dissolvido estável (${valor} mg/L)`,
        descricao: "Nível adequado de oxigenação no tanque de aeração.",
        acaoSugerida: "Seguir operação normal.",
      };

    case "DBO":
      if (valor > 60) {
        return {
          severidade: "CRITICO",
          parametro,
          titulo: `DBO acima do limite de lançamento (${valor} mg/L)`,
          descricao:
            "Carga orgânica elevada detectada acima do padrão de 60 mg/L.",
          acaoSugerida:
            "Checar tempo de detenção hidráulica, oxigenação do reator e recirculação de lodo.",
        };
      }
      if (valor > 45) {
        return {
          severidade: "ATENCAO",
          parametro,
          titulo: `DBO em elevação (${valor} mg/L)`,
          descricao: "Aproximação do limite operacional de DBO na saída.",
          acaoSugerida: "Acompanhar próxima coleta e revisar carga de entrada.",
        };
      }
      return {
        severidade: "ESTAVEL",
        parametro,
        titulo: `DBO controlada (${valor} mg/L)`,
        descricao: "Remoção de matéria orgânica dentro da meta.",
        acaoSugerida: "Manter parâmetros atuais.",
      };

    case "DQO":
      if (valor > 180) {
        return {
          severidade: "CRITICO",
          parametro,
          titulo: `DQO crítica na saída (${valor} mg/L)`,
          descricao:
            "Demanda Química de Oxigênio muito acima da faixa esperada.",
          acaoSugerida:
            "Investigar entrada de carga industrial atípica e intensificar monitoramento.",
        };
      }
      if (valor > 140) {
        return {
          severidade: "ATENCAO",
          parametro,
          titulo: `DQO em atenção (${valor} mg/L)`,
          descricao: "Tendência de aumento na demanda química.",
          acaoSugerida: "Verificar eficiência da equalização e clarificação.",
        };
      }
      return {
        severidade: "ESTAVEL",
        parametro,
        titulo: `DQO estável (${valor} mg/L)`,
        descricao: "Parâmetro dentro da faixa segura de tratamento.",
        acaoSugerida: "Manter rotina atual.",
      };

    case "SOLIDOS":
      if (valor > 40) {
        return {
          severidade: "CRITICO",
          parametro,
          titulo: `Arraste crítico de sólidos (${valor} mg/L)`,
          descricao:
            "Alto teor de sólidos suspensos indica perda de sedimentação no decantador.",
          acaoSugerida:
            "Inspecionar manta de lodo, ajustar descarte de excesso e verificar vazão de pico.",
        };
      }
      if (valor > 25) {
        return {
          severidade: "ATENCAO",
          parametro,
          titulo: `Sólidos em elevação (${valor} mg/L)`,
          descricao: "Turbidez acima do habitual no decantador secundário.",
          acaoSugerida: "Realizar teste de sedimentação (cone Imhoff).",
        };
      }
      return {
        severidade: "ESTAVEL",
        parametro,
        titulo: `Sólidos dentro do padrão (${valor} mg/L)`,
        descricao: "Boa clarificação no decantador secundário.",
        acaoSugerida: "Manter rotina de descarte programado.",
      };

    case "NUTRIENTES":
      if (valor > 20) {
        return {
          severidade: "CRITICO",
          parametro,
          titulo: `Nutrientes elevados (${valor} mg/L)`,
          descricao:
            "Concentração acima do limite pode comprometer o corpo receptor.",
          acaoSugerida:
            "Revisar zonas anóxicas/aeróbias e dosagem de coagulante se aplicável.",
        };
      }
      if (valor > 14) {
        return {
          severidade: "ATENCAO",
          parametro,
          titulo: `Nutrientes em atenção (${valor} mg/L)`,
          descricao: "Elevação moderada de nitrogênio/fósforo na saída.",
          acaoSugerida: "Acompanhar próxima análise laboratorial.",
        };
      }
      return {
        severidade: "ESTAVEL",
        parametro,
        titulo: `Nutrientes estáveis (${valor} mg/L)`,
        descricao: "Remoção de nutrientes operando adequadamente.",
        acaoSugerida: "Manter operação padrão.",
      };

    case "RETORNO_LODO":
      if (valor < 40 || valor > 95) {
        return {
          severidade: "CRITICO",
          parametro,
          titulo: `Falha crítica no retorno de lodo (${valor}%)`,
          descricao:
            "Taxa de recirculação fora da faixa operacional compromete a concentração de biomassa.",
          acaoSugerida:
            "Inspecionar bomba/válvula de retorno de lodo quanto a entupimento ou falha elétrica.",
        };
      }
      if (valor < 55 || valor > 85) {
        return {
          severidade: "ATENCAO",
          parametro,
          titulo: `Variação no retorno de lodo (${valor}%)`,
          descricao: "Taxa de retorno desviando da faixa ideal (55% a 80%).",
          acaoSugerida:
            "Ajustar abertura da válvula de retorno e observar nível no decantador.",
        };
      }
      return {
        severidade: "ESTAVEL",
        parametro,
        titulo: `Retorno de lodo estável (${valor}%)`,
        descricao: "Recirculação mantendo equilíbrio da biomassa.",
        acaoSugerida: "Manter configuração atual.",
      };
  }
}

// Escuta todas as análises do Cloud Firestore com cache local
export function observarAnalises(
  callback: (analises: RegistroAnalise[]) => void
) {
  AsyncStorage.getItem(CACHE_ANALISES_KEY).then((cached) => {
    if (cached) callback(JSON.parse(cached));
  });

  const analisesRef = collection(db, "plantas", PLANTA_ID, "analises");
  const q = query(analisesRef, orderBy("criadoEm", "desc"));

  return onSnapshot(q, (snapshot) => {
    const lista: RegistroAnalise[] = snapshot.docs.map((item) => ({
      id: item.id,
      ...(item.data() as Omit<RegistroAnalise, "id">),
    }));
    callback(lista);
    AsyncStorage.setItem(CACHE_ANALISES_KEY, JSON.stringify(lista));
  });
}

// Salva nova análise, atualiza telemetria e dispara o motor de recomendações
export async function registrarAnalise(dados: {
  parametro: ParametroEfluente;
  valor: number;
  observacao?: string;
  fotoUrl?: string;
  fotoPublicId?: string;
  registradoPor: string;
}): Promise<{ severidade: SeveridadeRecomendacao; titulo: string }> {
  const agora = new Date().toISOString();
  const meta = PARAMETROS_INFO[dados.parametro];

  const payloadAnalise: Record<string, any> = {
    parametro: dados.parametro,
    valor: dados.valor,
    unidade: meta.unidade,
    registradoPor: dados.registradoPor,
    criadoEm: agora,
  };

  if (dados.observacao?.trim()) {
    payloadAnalise.observacao = dados.observacao.trim();
  }
  if (dados.fotoUrl) {
    payloadAnalise.fotoUrl = dados.fotoUrl;
  }
  if (dados.fotoPublicId) {
    payloadAnalise.fotoPublicId = dados.fotoPublicId;
  }

  // 1. Persiste no histórico do Cloud Firestore
  await addDoc(
    collection(db, "plantas", PLANTA_ID, "analises"),
    payloadAnalise
  );

  // 2. Atualiza o indicador instantâneo no Realtime Database
  await set(ref(rtdb, `plantas/${PLANTA_ID}/telemetria/${dados.parametro}`), {
    parametro: dados.parametro,
    valor: dados.valor,
    unidade: meta.unidade,
    unidadeOperacional: meta.unidadeOperacional,
    atualizadoEm: agora,
  });

  // 3. Executa o motor de classificação e salva recomendação no Firestore
  const diagnostico = avaliarParametro(dados.parametro, dados.valor);
  const recomendacao: RecomendacaoOperacional = {
    id: `auto-${dados.parametro.toLowerCase()}`,
    ...diagnostico,
    ativo: true,
    atualizadoEm: agora,
  };

  await setDoc(
    doc(db, "plantas", PLANTA_ID, "recomendacoes", recomendacao.id),
    recomendacao
  );

  return {
    severidade: diagnostico.severidade,
    titulo: diagnostico.titulo,
  };
}

// Gera leituras históricas distribuídas nos últimos dias para popular os gráficos
export async function gerarHistoricoExemplo(registradoPor: string) {
  const agora = Date.now();
  const hora = 60 * 60 * 1000;
  const dia = 24 * hora;

  const exemplos: Array<{
    parametro: ParametroEfluente;
    valor: number;
    offsetMs: number;
    observacao: string;
  }> = [
    { parametro: "PH", valor: 7.1, offsetMs: 10 * dia, observacao: "Coleta rotina manhã" },
    { parametro: "PH", valor: 7.4, offsetMs: 5 * dia, observacao: "Operação normal" },
    { parametro: "PH", valor: 7.8, offsetMs: 2 * dia, observacao: "Leve elevação após pico industrial" },
    { parametro: "PH", valor: 8.2, offsetMs: 12 * hora, observacao: "Monitoramento preventivo" },
    { parametro: "PH", valor: 7.3, offsetMs: 2 * hora, observacao: "Estabilizado após ajuste" },
    { parametro: "OD", valor: 3.1, offsetMs: 6 * dia, observacao: "Aeração estável" },
    { parametro: "OD", valor: 2.6, offsetMs: 3 * dia, observacao: "Carga elevada à tarde" },
    { parametro: "OD", valor: 1.9, offsetMs: 18 * hora, observacao: "Ajustado inversor do soprador" },
    { parametro: "OD", valor: 3.4, offsetMs: 3 * hora, observacao: "Recuperado dentro da meta" },
    { parametro: "DBO", valor: 44, offsetMs: 8 * dia, observacao: "Análise laboratorial semanal" },
    { parametro: "DBO", valor: 39, offsetMs: 3 * dia, observacao: "Saída clarificada" },
    { parametro: "DBO", valor: 35, offsetMs: 6 * hora, observacao: "Dentro do padrão" },
  ];

  const colRef = collection(db, "plantas", PLANTA_ID, "analises");

  await Promise.all(
    exemplos.map((ex) =>
      addDoc(colRef, {
        parametro: ex.parametro,
        valor: ex.valor,
        unidade: PARAMETROS_INFO[ex.parametro].unidade,
        observacao: ex.observacao,
        registradoPor,
        criadoEm: new Date(agora - ex.offsetMs).toISOString(),
      })
    )
  );
}
export interface ItemAnaliseLote {
  parametro: ParametroEfluente;
  valor: number;
  alterado: boolean;
}

export interface ResultadoLoteAnalise {
  totalSalvos: number;
  alterados: number;
  mantidos: number;
  criticos: string[];
}

export async function registrarAnalisesEmLote(dados: {
  itens: ItemAnaliseLote[];
  observacao?: string;
  fotoUrl?: string;
  fotoPublicId?: string;
  registradoPor: string;
}): Promise<ResultadoLoteAnalise> {
  if (dados.itens.length === 0) {
    throw new Error("Selecione pelo menos um parâmetro para registrar.");
  }

  const agora = new Date().toISOString();
  const batch = writeBatch(db);
  const updatesRtdb: Record<string, any> = {};
  const criticos: string[] = [];

  let alterados = 0;
  let mantidos = 0;

  for (const item of dados.itens) {
    const meta = PARAMETROS_INFO[item.parametro];

    if (item.alterado) {
      alterados++;
    } else {
      mantidos++;
    }

    const payloadAnalise: Record<string, any> = {
      parametro: item.parametro,
      valor: item.valor,
      unidade: meta.unidade,
      registradoPor: dados.registradoPor,
      criadoEm: agora,
    };

    const obsLimpa = dados.observacao?.trim();
    if (obsLimpa) {
      payloadAnalise.observacao = item.alterado
        ? obsLimpa
        : `${obsLimpa} (valor mantido da leitura anterior)`;
    } else if (!item.alterado) {
      payloadAnalise.observacao = "Valor mantido da leitura anterior";
    }

    if (dados.fotoUrl) {
      payloadAnalise.fotoUrl = dados.fotoUrl;
    }
    if (dados.fotoPublicId) {
      payloadAnalise.fotoPublicId = dados.fotoPublicId;
    }

    // 1. Adiciona registro ao histórico do Cloud Firestore
    const novoDocRef = doc(collection(db, "plantas", PLANTA_ID, "analises"));
    batch.set(novoDocRef, payloadAnalise);

    // 2. Prepara atualização da leitura instantânea no Realtime Database
    updatesRtdb[`plantas/${PLANTA_ID}/telemetria/${item.parametro}`] = {
      parametro: item.parametro,
      valor: item.valor,
      unidade: meta.unidade,
      unidadeOperacional: meta.unidadeOperacional,
      atualizadoEm: agora,
    };

    // 3. Reavalia limites operacionais e atualiza a recomendação
    const diagnostico = avaliarParametro(item.parametro, item.valor);
    const recomendacao: RecomendacaoOperacional = {
      id: `auto-${item.parametro.toLowerCase()}`,
      ...diagnostico,
      ativo: true,
      atualizadoEm: agora,
    };

    const recRef = doc(
      db,
      "plantas",
      PLANTA_ID,
      "recomendacoes",
      recomendacao.id
    );
    batch.set(recRef, recomendacao);

    if (diagnostico.severidade === "CRITICO") {
      criticos.push(diagnostico.titulo);
    }
  }

  await Promise.all([batch.commit(), update(ref(rtdb), updatesRtdb)]);

  return {
    totalSalvos: dados.itens.length,
    alterados,
    mantidos,
    criticos,
  };
}