import {
  EquipamentoETE,
  LeituraTempoReal,
  RecomendacaoOperacional,
  RegistroAnalise,
} from "../types/ete";

// Alternativa mais leve caso precise economizar cota: "gemini-3.5-flash-lite"
const GEMINI_MODEL = "gemini-4-hydrogen";

export interface ContextoPlantaETE {
  telemetria: LeituraTempoReal[];
  equipamentos: EquipamentoETE[];
  recomendacoes: RecomendacaoOperacional[];
  ultimasAnalises: RegistroAnalise[];
}

export interface MensagemChat {
  id: string;
  autor: "operador" | "gemini";
  texto: string;
  horario: string;
}

const SYSTEM_PROMPT = `Você é o assistente técnico de apoio à decisão do aplicativo ETE Monitor, especializado em Estações de Tratamento de Efluentes (ETE).
Regras de resposta:
- Responda sempre em português do Brasil, de forma objetiva, prática e segura para leitura rápida no celular em campo.
- Baseie seu diagnóstico exclusivamente nos dados reais enviados no snapshot da estação. Se algum dado estiver ausente, informe claramente em vez de inventar valores.
- Organize por prioridade: 1) Ações críticas imediatas, 2) Verificações preventivas, 3) Otimização e eficiência.
- Use texto limpo com marcadores simples (•) e títulos em MAIÚSCULAS. Não use tabelas nem símbolos de Markdown como ** ou ##.
- Lembre brevemente, quando sugerir intervenção física ou química crítica, que a equipe deve validar conforme o procedimento operacional padrão (POP) e EPIs da estação.`;

function montarSnapshotTexto(ctx: ContextoPlantaETE): string {
  const equipamentosTxt =
    ctx.equipamentos.length > 0
      ? ctx.equipamentos
          .map((e) => `- ${e.nome} (${e.tipo}): ${e.status}`)
          .join("\n")
      : "- Nenhum equipamento carregado.";

  const telemetriaTxt =
    ctx.telemetria.length > 0
      ? ctx.telemetria
          .map(
            (t) =>
              `- ${t.parametro}: ${t.valor} ${t.unidade} (${t.unidadeOperacional})`
          )
          .join("\n")
      : "- Nenhuma leitura em tempo real carregada.";

  const ativas = ctx.recomendacoes.filter((r) => r.ativo);
  const recTxt =
    ativas.length > 0
      ? ativas
          .map(
            (r) =>
              `- [${r.severidade}] ${r.titulo}: ${r.descricao} | Ação: ${r.acaoSugerida}`
          )
          .join("\n")
      : "- Nenhuma recomendação ativa.";

  const analisesComObs = ctx.ultimasAnalises.slice(0, 5);
  const analisesTxt =
    analisesComObs.length > 0
      ? analisesComObs
          .map(
            (a) =>
              `- ${a.parametro} = ${a.valor} ${a.unidade}${
                a.observacao ? ` | Obs: ${a.observacao}` : ""
              }${a.fotoUrl ? " [com foto anexada]" : ""}`
          )
          .join("\n")
      : "- Nenhuma análise manual recente.";

  return [
    "=== ESTADO ATUAL DA ETE ===",
    "Equipamentos:",
    equipamentosTxt,
    "",
    "Telemetria em tempo real:",
    telemetriaTxt,
    "",
    "Recomendações ativas:",
    recTxt,
    "",
    "Últimos registros manuais:",
    analisesTxt,
    "===========================",
  ].join("\n");
}

export async function consultarAssistenteETE(
  pergunta: string,
  contexto: ContextoPlantaETE,
  historico: MensagemChat[]
): Promise<string> {
  const apiKey = (process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? "").trim();

  if (!apiKey || apiKey === "cole_sua_chave_do_gemini_aqui") {
    throw new Error(
      "Configure EXPO_PUBLIC_GEMINI_API_KEY no arquivo .env e reinicie o Expo com npx expo start -c."
    );
  }

  const snapshot = montarSnapshotTexto(contexto);

  // Envia até as últimas 6 mensagens anteriores para manter continuidade na conversa
  const turnosAnteriores = historico.slice(-6).map((msg) => ({
    role: msg.autor === "operador" ? "user" : "model",
    parts: [{ text: msg.texto }],
  }));

  const turnoAtual = {
    role: "user",
    parts: [
      {
        text: `${snapshot}\n\nPergunta do operador: ${pergunta.trim()}`,
      },
    ],
  };

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents: [...turnosAnteriores, turnoAtual],
        generationConfig: {
          maxOutputTokens: 2048,
          thinkingConfig: {
            thinkingLevel: "LOW",
          },
        },
      }),
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error(
        "Chave da API do Gemini inválida ou sem permissão. Confira o .env."
      );
    }
    if (response.status === 429) {
      throw new Error(
        "Limite temporário de requisições da conta gratuita atingido. Aguarde alguns segundos e tente novamente."
      );
    }
    throw new Error(
      data?.error?.message || `Erro ao consultar o Gemini (HTTP ${response.status}).`
    );
  }

  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const respostaTexto = parts
    .filter((p: any) => !p.thought && typeof p.text === "string")
    .map((p: any) => p.text)
    .join("\n")
    .trim();

  if (!respostaTexto) {
    throw new Error("O Gemini retornou uma resposta vazia. Tente reformular.");
  }

  return respostaTexto;
}