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