# ete-monitor-mobile
Sistema mobile de monitoramento e apoio operacional para Estações de Tratamento de Efluentes (ETE) desenvolvido com React Native, Firebase, Cloudinary e API Gemini.



# ETE Monitor Mobile — Guia de Desenvolvimento da Equipe (Entrega: 14/12)

> **Nota:** Este arquivo serve como guia operacional de implementação para a equipe de 3 pessoas até a entrega no **dia 14/12**. Após a conclusão do projeto, substitua este conteúdo pelo `README.md` final de apresentação.

Aplicativo mobile em **React Native (Expo + TypeScript)** para monitoramento operacional de Estações de Tratamento de Efluentes (ETE), com autenticação multi-usuário, formulário completo de análises, trilha de auditoria de criações e edições, filtros de histórico por dias e responsável, upload de imagens via **Cloudinary**, alertas críticos via **Expo Notifications** e recomendações operacionais assistidas pela **API Gemini**.

---

## 1. Visão Geral da Stack e Entregas

* **Mobile:** React Native, Expo, TypeScript, `expo-router`
* **Visualização:** `react-native-svg` (diagrama da ETE) e `react-native-gifted-charts` / `victory-native` (gráficos históricos)
* **Backend & Banco:** Firebase Authentication, Cloud Firestore, Realtime Database, Cloud Functions
* **IA Integrada:** API Gemini (geração estruturada de recomendações nas 4 severidades: `CRITICO`, `ATENCAO`, `ESTAVEL`, `DICA`)
* **Notificações Push:** `expo-notifications`
* **Anexos Fotográficos:** Cloudinary + `expo-image-picker` + `expo-image-manipulator`

---

## 2. Configuração do Ambiente

### 2.1. Instalação
bash
git clone <URL_DO_REPOSITORIO>
cd ete-monitor-mobile
npm install
npx expo start

2.2. Variáveis de Ambiente (.env)Crie o arquivo .env na raiz do projeto (não versionar no Git):Snippet de códigoEXPO_PUBLIC_FIREBASE_API_KEY=

EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_DATABASE_URL=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=

EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME=
EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET=

EXPO_PUBLIC_API_BASE_URL=
A chave da API Gemini (GEMINI_API_KEY) deve ficar exclusivamente no backend / Cloud Functions, nunca em variáveis EXPO_PUBLIC_*

3. Estrutura de Pastas
src/
├── app/                         # [Pessoa 1] Rotas (login, abas: visão geral, análises, ai, perfil)
├── contexts/                    # [Pessoa 1] AuthContext (sessão ativa e perfil OPERADOR/SUPERVISOR)
├── theme/                       # [Pessoa 1] Tokens visuais, cores de severidade e Dark/Light Mode
├── components/
│   ├── common/                  # [Pessoa 1] Header com usuário ativo, Banner Crítico, Badges
│   ├── diagram/                 # [Pessoa 2] SVG interativo da ETE e modal de equipamento
│   ├── charts/                  # [Pessoa 2] Gráficos históricos com faixas de referência
│   ├── analyses/                # [Pessoa 2] Formulário completo, filtros e diferenças de auditoria
│   └── ai/                      # [Pessoa 3] Cards de recomendações da API Gemini
├── services/
│   ├── firebase/                # [Pessoa 3] Config SDK, queries, auditService e Security Rules
│   ├── cloudinary/              # [Pessoa 2] Compressão de imagem e upload para Cloudinary
│   ├── notifications/           # [Pessoa 1] Permissões, token Expo e listeners de push
│   └── gemini/                  # [Pessoa 3] Integração segura com API Gemini + fallback
├── mocks/
│   └── eteMock.ts               # [Todos - 06–07/12] Dados simulados alinhados ao contrato TypeScript
└── types/
    └── ete.ts                   # [Todos - 06–07/12] Interfaces únicas compartilhadas pela equipe

4. Contrato Único de Dados (src/types/ete.ts)
export type PerfilUsuario = "OPERADOR" | "SUPERVISOR";
export type SeveridadeIA = "CRITICO" | "ATENCAO" | "ESTAVEL" | "DICA";
export type ParametroETE =
  | "pH"
  | "DBO"
  | "DQO"
  | "SOLIDOS"
  | "NUTRIENTES"
  | "OD"
  | "RETORNO_LODO";
export type TurnoETE = "MANHA" | "TARDE" | "NOITE";
export type TipoColeta = "LABORATORIO" | "CAMPO" | "OCORRENCIA";

export interface UsuarioETE {
  uid: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  pushToken?: string;
}

export interface AlteracaoCampo {
  campo: string;
  valorAnterior: string | number | null;
  valorNovo: string | number | null;
}

export interface EventoAuditoria {
  id: string;
  acao: "CRIADO" | "EDITADO";
  autor: Pick<UsuarioETE, "uid" | "nome" | "email" | "perfil">;
  dataHora: string; // ISO 8601
  alteracoes?: AlteracaoCampo[];
}

export interface EquipamentoETE {
  id: string;
  nome: string;
  tipo: "TANQUE" | "BOMBA" | "SOPRADOR" | "VALVULA";
  status: "OPERANDO" | "PARADO" | "FALHA";
  atualizadoPor: Pick<UsuarioETE, "uid" | "nome" | "perfil">;
  atualizadoEm: string;
}

export interface RegistroAnalise {
  id: string;
  parametro: ParametroETE;
  valor: number;
  unidade: string;
  pontoColeta: string;
  equipamentoId?: string;
  turno: TurnoETE;
  tipoColeta: TipoColeta;
  observacao?: string;
  fotoUrl?: string;
  fotoPublicId?: string;
  criadoPor: Pick<UsuarioETE, "uid" | "nome" | "email" | "perfil">;
  criadoEm: string;
  atualizadoPor?: Pick<UsuarioETE, "uid" | "nome" | "email" | "perfil">;
  atualizadoEm?: string;
  historicoAlteracoes: EventoAuditoria[];
}

export interface RecomendacaoIA {
  id: string;
  severidade: SeveridadeIA;
  titulo: string;
  descricao: string;
  acaoSugerida: string;
  parametro?: ParametroETE;
  fonte: "GEMINI" | "FALLBACK_REGRA";
  ativo: boolean;
  atualizadoEm: string;
}
6. TypeScriptexport type PerfilUsuario = "OPERADOR" | "SUPERVISOR";
export type SeveridadeIA = "CRITICO" | "ATENCAO" | "ESTAVEL" | "DICA";
export type ParametroETE = "pH" | "DBO" | "DQO" | "SOLIDOS" | "NUTRIENTES" | "OD" | "RETORNO_LODO";
export type TurnoETE = "MANHA" | "TARDE" | "NOITE";
export type TipoColeta = "LABORATORIO" | "CAMPO" | "OCORRENCIA";

export interface UsuarioETE {
  uid: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  pushToken?: string;
}

export interface AlteracaoCampo {
  campo: string;
  valorAnterior: string | number | null;
  valorNovo: string | number | null;
}

export interface EventoAuditoria {
  id: string;
  acao: "CRIADO" | "EDITADO";
  autor: Pick<UsuarioETE, "uid" | "nome" | "email" | "perfil">;
  dataHora: string; // ISO 8601
  alteracoes?: AlteracaoCampo[];
}

export interface EquipamentoETE {
  id: string;
  nome: string;
  tipo: "TANQUE" | "BOMBA" | "SOPRADOR" | "VALVULA";
  status: "OPERANDO" | "PARADO" | "FALHA";
  atualizadoPor: Pick<UsuarioETE, "uid" | "nome" | "perfil">;
  atualizadoEm: string;
}

export interface RegistroAnalise {
  id: string;
  parametro: ParametroETE;
  valor: number;
  unidade: string;
  pontoColeta: string;
  equipamentoId?: string;
  turno: TurnoETE;
  tipoColeta: TipoColeta;
  observacao?: string;
  fotoUrl?: string;
  fotoPublicId?: string;
  criadoPor: Pick<UsuarioETE, "uid" | "nome" | "email" | "perfil">;
  criadoEm: string;
  atualizadoPor?: Pick<UsuarioETE, "uid" | "nome" | "email" | "perfil">;
  atualizadoEm?: string;
  historicoAlteracoes: EventoAuditoria[];
}

export interface RecomendacaoIA {
  id: string;
  severidade: SeveridadeIA;
  titulo: string;
  descricao: string;
  acaoSugerida: string;
  parametro?: ParametroETE;
  fonte: "GEMINI" | "FALLBACK_REGRA";
  ativo: boolean;
  atualizadoEm: string;
}
5. Cronograma de Execução até o Dia 14/12

Período,Fase,Objetivo da Equipe
06–07/12,Base e Contratos,"Repositório, types/ete.ts, eteMock.ts, Firebase Auth (contas OPERADOR e SUPERVISOR), navegação e tema prontos."
08–10/12,Fluxo Core e Auditoria,"Diagrama da ETE + gráficos, formulário completo com trilha de auditoria (criadoPor / historicoAlteracoes) e integração inicial da API Gemini (4 severidades)."
11–12/12,"Cloudinary, Filtros e Push","Upload comprimido no Cloudinary, filtros do histórico por dias e autor, e Expo Notifications disparando em alerta crítico."
13–14/12,Testes e Entrega,"Teste completo multi-login + edição + filtros + foto + push + IA, correção de bugs e apresentação no dia 14."

6. Divisão de Tarefas por Integrante
Pessoa 1 — Autenticação Multi-Usuário, Core Mobile e Expo Notifications
06–07/12:

[ ] Inicializar projeto Expo com TypeScript, expo-router e configuração do .env.

[ ] Implementar AuthContext conectado ao Firebase Auth e à coleção usuarios/{uid} (OPERADOR e SUPERVISOR).

[ ] Criar tela de Login com suporte a contas distintas e troca rápida de operador/turno.

[ ] Definir tema (Dark/Light Mode) e paleta das 4 severidades (CRITICO, ATENCAO, ESTAVEL, DICA).

08–10/12:

[ ] Criar cabeçalho global exibindo o usuário ativo e banner fixo para alerta crítico.

[ ] Aplicar bloqueios visuais/de ação conforme perfil (OPERADOR vs SUPERVISOR).

11–12/12:

[ ] Integrar expo-notifications, solicitar permissões, salvar pushToken no Firestore e configurar navegação ao clicar na notificação.

13–14/12:

[ ] Validar troca de contas, restrições de perfil e notificações em dispositivo físico.

Pessoa 2 — Diagrama, Formulário Completo, Cloudinary e Histórico Filtrado
06–07/12:

[ ] Desenvolver componente SVG interativo do fluxo da ETE e estrutura das telas usando eteMock.ts.

08–10/12:

[ ] Criar formulário completo de inserção de análises (parâmetro, valor, unidade automática, ponto de coleta/equipamento, tipo LABORATORIO/CAMPO/OCORRENCIA, turno MANHA/TARDE/NOITE, observação).

[ ] Implementar gráficos históricos por parâmetro com faixas de limite.

11–12/12:

[ ] Integrar expo-image-picker + expo-image-manipulator (compressão) + upload para Cloudinary (fotoUrl e fotoPublicId), tratando falhas de rede sem perder os dados preenchidos.

[ ] Implementar histórico com filtros por intervalo de dias (Hoje, 7 dias, 30 dias e período personalizado) e autor (criadoPor.uid).

[ ] Implementar modal de edição e visualização expansível da trilha de alterações (campo, valorAnterior → valorNovo, autor e data/hora).

13–14/12:

[ ] Testar filtros combinados, upload em rede fraca e ajustes de layout.

Pessoa 3 — Firebase, Regras de Segurança, Auditoria e API Gemini
06–07/12:

[ ] Estruturar Cloud Firestore (usuarios, plantas/{id}/analises, plantas/{id}/recomendacoes, plantas/{id}/auditoria_geral) e Realtime Database (plantas/{id}/telemetria, plantas/{id}/equipamentos).

[ ] Configurar Security Rules exigindo autenticação, vinculação de criadoPor.uid e permissões por perfil.

[ ] Criar seed de contas/dados iniciais e auditService centralizado (criadoPor, atualizadoPor e historicoAlteracoes com diff de campos).

08–10/12:

[ ] Criar simulador de telemetria/cenários operacionais.

[ ] Integrar API Gemini (via Cloud Function/backend) retornando JSON estruturado nas 4 severidades (CRITICO, ATENCAO, ESTAVEL, DICA) com fallback determinístico.

11–12/12:

[ ] Conectar disparo automático de notificação push quando uma recomendação CRITICO for gerada.

13–14/12:

[ ] Validar cenários críticos/normais, estabilidade da API Gemini/Firebase e ensaiar a demonstração.


7. Fluxo de Trabalho e Roteiro de Validação (Dia 14)
ranches e PRs: Trabalhar em branches curtas a partir de develop (feat/auth-push, feat/form-cloudinary-history, feat/gemini-audit) e fazer merge frequente com revisão rápida entre a equipe.

Roteiro de Demonstração (Dia 14):

Logar como Operador, preencher o formulário completo e anexar foto via Cloudinary.

Trocar para Supervisor, editar o registro e mostrar o histórico de alterações com autor, data/hora e valores antes/depois.

Filtrar o histórico por dias e por quem adicionou.

Simular condição crítica, exibir o card gerado pela API Gemini e confirmar o alerta via Expo Notifications.
