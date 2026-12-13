export type SeveridadeRecomendacao = "CRITICO" | "ATENCAO" | "ESTAVEL" | "DICA";

export type ParametroEfluente =
  | "PH"
  | "DBO"
  | "DQO"
  | "SOLIDOS"
  | "NUTRIENTES"
  | "OD"
  | "RETORNO_LODO";

export interface EquipamentoETE {
  id: string;
  nome: string;
  tipo: "TANQUE" | "BOMBA" | "SOPRADOR" | "VALVULA";
  status: "OPERANDO" | "PARADO" | "FALHA";
  atualizadoEm: string;
}

export interface LeituraTempoReal {
  parametro: ParametroEfluente;
  valor: number;
  unidade: string;
  unidadeOperacional: string;
  atualizadoEm: string;
}

export interface RegistroAnalise {
  id: string;
  parametro: ParametroEfluente;
  valor: number;
  unidade: string;
  observacao?: string;
  fotoUrl?: string;
  fotoPublicId?: string;
  registradoPor: string;
  criadoEm: string;
}

export interface RecomendacaoOperacional {
  id: string;
  severidade: SeveridadeRecomendacao;
  titulo: string;
  descricao: string;
  acaoSugerida: string;
  parametro?: ParametroEfluente;
  ativo: boolean;
  atualizadoEm: string;
}