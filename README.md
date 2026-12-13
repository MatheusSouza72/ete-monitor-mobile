<<<<<<< HEAD
💧 ETE Monitor

Aplicativo mobile desenvolvido em React Native (Expo + TypeScript) para operadores e supervisores de Estações de Tratamento de Efluentes (ETE). O sistema centraliza o monitoramento de parâmetros operacionais em tempo real, o diagrama esquemático interativo da planta, o registro fotográfico de campo, o diagnóstico automático por severidade e um copiloto de apoio à decisão integrado ao Google Gemini.

📱 Principais Funcionalidades

1. Autenticação e Segurança

Login restrito a operadores e supervisores via Firebase Authentication (E-mail e senha).

Proteção automática de rotas com expo-router.

Regras de segurança no Realtime Database e Cloud Firestore exigindo usuário autenticado (auth != null).

Validação de tipos e imutabilidade do histórico de análises no Firestore (impede alteração ou exclusão de medições já gravadas).

2. Visão Geral (index.tsx)

Banner de Alerta Crítico: exibido automaticamente no topo quando há alguma ocorrência vermelha (CRITICO) ativa, redirecionando para a aba de Recomendações ao toque.

Aviso de Modo Offline (OfflineBanner): monitora a conexão em tempo real (.info/connected) e informa quando o app está exibindo os últimos dados salvos em cache local.

Diagrama Esquemático Interativo (SVG): representa o fluxo da estação (Bomba de Recalque → Equalização → Aeração + Soprador → Decantador Secundário → Retorno de Lodo), com cores dinâmicas de status (OPERANDO, PARADO, FALHA), chips de acesso rápido e modal para atualização ao vivo.

Indicadores em Tempo Real: acompanhamento contínuo dos 7 parâmetros principais: pH, OD (Oxigênio Dissolvido), DBO, DQO, Sólidos, Nutrientes e Retorno de Lodo.

Simulador de Sensores: botões Simular Normal e Simular Crítico para popular o banco de dados rapidamente em testes e apresentações.

3. Análises e Histórico (analises.tsx)

Gráfico de Evolução Temporal (SVG): visualização da série histórica por parâmetro com faixa ideal de referência.

Filtros: seleção por parâmetro e por período (24h, 7 dias, 30 dias e Todos).

Ronda Operacional Completa (Lançamento em Lote):

Permite registrar todos os 7 parâmetros de uma única vez usando gravação em lote (writeBatch no Firestore e update único no Realtime Database).

Carrega automaticamente as leituras atuais marcadas como Mantido; ao editar qualquer campo, o selo muda para Alterado.

Atalhos para Repetir atuais ou Limpar tudo, além de caixas de seleção individuais.

Registro Fotográfico (Cloudinary): captura via câmera ou galeria, redimensionamento e compressão em Base64 (expo-image-manipulator), envio único por ronda e visualização ampliada no histórico.

Tolerância a Falhas de Rede: caso o envio da foto falhe por instabilidade de sinal, o formulário preserva os dados digitados e oferece a opção de salvar sem a imagem.

4. Recomendações Operacionais (recomendacoes.tsx)

Motor automático de avaliação de limites operacionais que classifica os desvios em 4 níveis de severidade:

🔴 Ação Necessária (CRITICO): condições fora da faixa aceitável que exigem intervenção imediata.

🟡 Atenção (ATENCAO): desvios iniciais ou tendências preventivas.

🟢 Não Requer Atenção (ESTAVEL): parâmetros dentro da normalidade operacional.

🔵 Dicas de Operação (DICA): sugestões focadas em estabilidade e eficiência energética.

Filtros horizontais por severidade, exibição do parâmetro associado, descrição objetiva e ação sugerida.

5. Assistente IA — Copiloto Operacional (assistente.tsx)

Chat integrado à API REST do Google Gemini (gemini-4-hydrogen).

A cada pergunta, envia automaticamente um snapshot atualizado com os dados de telemetria, status dos equipamentos, recomendações ativas e últimas análises manuais.

Inclui sugestões de perguntas rápidas para diagnósticos imediatos em campo.

6. Notificações, Tema e Experiência de Uso

Alertas Críticos (expo-notifications): disparo automático de notificação local de alta prioridade sempre que uma nova recomendação crítica é registrada/atualizada no Firestore, levando o operador direto para a aba Recomendações.

Modo Claro / Escuro: alternância rápida salva localmente no dispositivo via AsyncStorage.

Cache Local: persistência das últimas leituras de telemetria, equipamentos, análises e recomendações para consulta em áreas com sinal instável.

Feedback Não Bloqueante (FeedbackToast): avisos visuais discretos (flutuantes e inline) que substituem popups nativos (Alert.alert) e desaparecem automaticamente.

🛠️ Stack Tecnológica

Mobile: React Native, Expo, TypeScript, Expo Router

Visualização e UI: react-native-svg, @expo/vector-icons

Mídia: expo-image-picker, expo-image-manipulator

Notificações: expo-notifications

Armazenamento Local: @react-native-async-storage/async-storage

Backend / Banco de Dados: Firebase Authentication, Firebase Realtime Database, Cloud Firestore

Hospedagem de Imagens: Cloudinary (API REST com Unsigned Upload Preset)

Inteligência Artificial: Google Gemini API (gemini-4-hydrogen)

📂 Estrutura de Pastas

ete-monitor/
├── .env                          # Variáveis de ambiente reais (ignorado pelo Git)
├── .env.example                  # Modelo de variáveis de ambiente
├── app.json                      # Configurações do projeto Expo
├── package.json                  # Dependências e scripts
└── src/
    ├── app/                      # Rotas gerenciadas pelo expo-router
    │   ├── (auth)/
    │   │   ├── _layout.tsx       # Layout do fluxo não autenticado
    │   │   └── login.tsx         # Tela de login
    │   ├── (tabs)/
    │   │   ├── _layout.tsx       # Navegação por abas (4 abas)
    │   │   ├── index.tsx         # Visão Geral (Diagrama + Alertas + Indicadores)
    │   │   ├── analises.tsx      # Gráficos, Histórico e Ronda Completa
    │   │   ├── recomendacoes.tsx # Cards classificados por severidade
    │   │   └── assistente.tsx    # Copiloto operacional com Gemini
    │   └── _layout.tsx           # Layout raiz (Auth, Tema e gatilho de notificações)
    ├── components/
    │   ├── CriticalAlertBanner.tsx
    │   ├── EteDiagram.tsx
    │   ├── FeedbackToast.tsx
    │   ├── OfflineBanner.tsx
    │   └── ParameterChart.tsx
    ├── contexts/
    │   ├── AuthContext.tsx
    │   └── ThemeContext.tsx
    ├── services/
    │   ├── analiseService.ts     # Histórico, gravação em lote e motor de regras
    │   ├── cloudinaryService.ts  # Compressão Base64 e upload de imagens
    │   ├── eteService.ts         # Telemetria, equipamentos, cache e simulador
    │   ├── firebase.ts           # Inicialização dos serviços Firebase
    │   ├── geminiService.ts      # Comunicação com a API do Google Gemini
    │   └── notificationService.ts# Permissões e disparo de alertas locais
    ├── theme/
    │   └── colors.ts             # Paleta claro/escuro e tokens de severidade
    └── types/
        └── ete.ts                # Interfaces e tipos TypeScript


⚙️ Como Configurar e Executar o Projeto

Pré-requisitos

Node.js (LTS) instalado

Aplicativo Expo Go instalado no celular (Android/iOS) ou Development Build

Contas gratuitas no Firebase, Cloudinary e Google AI Studio

1. Instalar dependências

git clone <url-do-repositorio>
cd ete-monitor
npm install


2. Configurar as variáveis de ambiente

Copie o arquivo .env.example para um novo arquivo chamado .env na raiz da pasta ete-monitor e preencha com suas credenciais:

EXPO_PUBLIC_FIREBASE_API_KEY=sua_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=seu_auth_domain
EXPO_PUBLIC_FIREBASE_DATABASE_URL=https://seu-projeto-default-rtdb.firebaseio.com/
EXPO_PUBLIC_FIREBASE_PROJECT_ID=seu_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=seu_storage_bucket
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=seu_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=seu_app_id

EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME=seu_cloud_name
EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET=seu_preset_unsigned

EXPO_PUBLIC_GEMINI_API_KEY=sua_chave_gemini


3. Configurar o Firebase

Ative Authentication com o provedor E-mail/senha e cadastre ao menos um usuário operador.

Crie o Realtime Database e publique as regras de segurança:

{
  "rules": {
    ".read": "auth != null",
    ".write": "auth != null"
  }
}


Crie o Cloud Firestore e publique as regras de segurança:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /plantas/{plantaId}/analises/{analiseId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null
        && request.resource.data.parametro is string
        && request.resource.data.valor is number
        && request.resource.data.unidade is string
        && request.resource.data.registradoPor is string
        && request.resource.data.criadoEm is string;
      allow update, delete: if false;
    }

    match /plantas/{plantaId}/recomendacoes/{recId} {
      allow read: if request.auth != null;
      allow create, update: if request.auth != null
        && request.resource.data.severidade in ['CRITICO', 'ATENCAO', 'ESTAVEL', 'DICA']
        && request.resource.data.ativo is bool;
      allow delete: if false;
    }
  }
}


4. Configurar o Cloudinary

Em Dashboard, copie o Cloud Name.

Em Settings → Upload → Upload presets, crie um preset com Signing Mode definido como Unsigned e informe o nome no .env.

5. Executar o aplicativo

Conecte o computador e o celular na mesma rede Wi-Fi e inicie o servidor limpando o cache (obrigatório após alterar o .env):

npx expo start -c


Escaneie o QR Code exibido no terminal utilizando o aplicativo Expo Go.

🔒 Considerações de Segurança para Produção

O uso de .env com o prefixo EXPO_PUBLIC_ impede que as credenciais sejam enviadas ao repositório Git/GitHub (desde que .env permaneça no .gitignore). Entretanto, durante o build do aplicativo, o Expo incorpora essas variáveis no pacote JavaScript do cliente.

Caso o projeto evolua de protótipo acadêmico para ambiente de produção real, recomenda-se:

API do Gemini: mover as chamadas de IA para um backend seguro (ex.: Firebase Cloud Functions) validando o token do Firebase Authentication, evitando expor a chave no APK.

Cloudinary: restringir no preset os formatos permitidos (jpg, jpeg, png, webp), tamanho máximo de arquivo e pasta fixa; em produção corporativa, migrar para upload assinado (Signed Upload) via servidor.

Notificações Push Remotas: gerar um Development Build / build nativo via EAS e configurar disparo via Cloud Functions para entrega mesmo com o aplicativo fechado.

Rotação de Chaves: caso alguma credencial tenha sido versionada em commits anteriores antes da criação do .env, revogue e gere novas chaves nos respectivos painéis.

✅ Roteiro de Testes e Demonstração

Autenticação: validar bloqueio com senha inválida e acesso com operador cadastrado.

Monitoramento e Diagrama: alterar o status de um equipamento pelo diagrama SVG e confirmar a atualização instantânea da cor e do Realtime Database.

Classificação de Recomendações: simular cenários Normal e Crítico e filtrar os cards nas 4 faixas de severidade.

Ronda Completa e Cloudinary: registrar uma ronda alterando um parâmetro e mantendo os demais, anexando foto da câmera/galeria e ampliando a imagem no histórico.

Notificações Críticas: disparar um valor fora da faixa (via simulador ou ronda) e tocar na notificação recebida para ir direto à aba Recomendações.

Assistente IA: abrir a aba IA e solicitar um diagnóstico geral baseado no cenário atual da estação.

Modo Offline e Tema Escuro: alternar o tema e desconectar temporariamente a internet para validar o OfflineBanner e a leitura em cache local.
=======
# ete-monitor-mobile

Sistema mobile de monitoramento e apoio operacional para Estações de Tratamento de Efluentes (ETE) desenvolvido com React Native, Firebase, Cloudinary e API Gemini.

---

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

```bash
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
Segurança: A chave da API Gemini (GEMINI_API_KEY) deve ficar exclusivamente no backend / Cloud Functions, nunca em variáveis EXPO_PUBLIC_*.3. Estrutura de PastasPlaintextsrc/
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
4. Contrato Único de Dados (src/types/ete.ts)TypeScriptexport type PerfilUsuario = "OPERADOR" | "SUPERVISOR";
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

5. Estrutura no Firebase e Regras de Segurança

Cloud Firestore: usuarios/{uid}, plantas/{plantaId}/analises/{analiseId}, plantas/{plantaId}/recomendacoes/{recomendacaoId} e plantas/{plantaId}/auditoria_geral/{logId}.

Realtime Database: plantas/{plantaId}/telemetria/{parametro} e plantas/{plantaId}/equipamentos/{equipamentoId}.

Regras de Segurança: Exigir usuário autenticado (request.auth != null), validar criadoPor.uid na criação e restringir edição/alteração de registros conforme o perfil (OPERADOR vs SUPERVISOR).

6. Cronograma de Execução até o Dia 14/12
Período,Fase,Objetivo da Equipe
06–07/12,Base e Contratos,"Repositório, types/ete.ts, eteMock.ts, Firebase Auth (contas OPERADOR e SUPERVISOR), navegação e tema prontos."
08–10/12,Fluxo Core e Auditoria,"Diagrama da ETE + gráficos, formulário completo com trilha de auditoria (criadoPor / historicoAlteracoes) e integração inicial da API Gemini (4 severidades)."
11–12/12,"Cloudinary, Filtros e Push","Upload comprimido no Cloudinary, filtros do histórico por dias e autor, e Expo Notifications disparando em alerta crítico."
13–14/12,Testes e Entrega,"Teste completo multi-login + edição + filtros + foto + push + IA, correção de bugs e apresentação no dia 14."

7. Divisão de Tarefas por Integrante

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

[ ] Conectar disparo automático de notificação push quando uma recomendação CRITICO for gravada.

13–14/12:

[ ] Validar cenários críticos/normais, estabilidade da API Gemini/Firebase e ensaiar a demonstração.

8. Fluxo de Trabalho e Roteiro de Validação (Dia 14)
Branches e PRs: Trabalhar em branches curtas a partir de develop (feat/auth-push, feat/form-cloudinary-history, feat/gemini-audit) e fazer merge frequente com revisão rápida entre a equipe.

Roteiro de Demonstração (Dia 14):

Logar como Operador, preencher o formulário completo e anexar foto via Cloudinary.

Trocar para Supervisor, editar o registro e mostrar o histórico de alterações com autor, data/hora e valores antes/depois.

Filtrar o histórico por dias e por quem adicionou.

Simular condição crítica, exibir o card gerado pela API Gemini e confirmar o alerta via Expo Notifications.


>>>>>>> ac545edd95dc82b09ccc889fd4560f8de36d3472
