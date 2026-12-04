# Documentação do Código — Lumina Front-End

Este arquivo explica as partes mais importantes do código. Ele descreve a arquitetura real do projeto. Leia este documento antes de alterar fluxos de autenticação, agenda, cadastro de paciente ou integração com a Alexa.

## 1. Visão geral

O projeto é uma SPA (Single Page Application) feita com React 19 e Vite 8. O código usa JavaScript e JSX, sem TypeScript.

O Front-End consome uma API RESTful em Spring Boot. A autenticação usa JWT. A API também pode usar cookies HttpOnly. O `README.md` ainda fala de dados mock. O código atual usa a API real em quase todos os fluxos. A pasta `src/data/` permanece apenas como apoio visual da agenda.

Principais bibliotecas:

- `react-router-dom` para rotas.
- `react-hook-form` e `zod` para formulários e validação.
- `react-imask` para máscaras.
- `@fullcalendar/*` para a grade semanal da Agenda.
- `recharts` para os gráficos do Dashboard.
- `lucide-react` para ícones.
- CSS Modules para estilização.

## 2. Mapa de pastas

```
src/
├── api/          Configuração da API e catálogo de endpoints
├── assets/       Imagens e ícones importados como módulos
├── components/   Componentes reutilizáveis e subcomponentes de agenda/agendamento
├── context/      Estado global (consultas e bloqueios de agenda)
├── data/         Apoio visual (cores e procedimentos)
├── hooks/        Hooks de dados e de tela
├── pages/        Páginas ligadas às rotas
├── routes/       Registro das páginas com lazy loading
├── schemas/      Schemas de edição de paciente e dentista
├── services/     Comunicação com a API e regras de domínio
└── utils/        Datas, formatação, filtros e sessão
```

## 3. Inicialização e composição

O ponto de entrada é `src/main.jsx:6-10`. Ele monta o componente `App` dentro de `StrictMode`.

O componente raiz é `src/App.jsx:24-56`. A ordem dos provedores importa:

1. `ConsultasProvider` fornece o estado das consultas.
2. `BloqueiosProvider` fornece os bloqueios de agenda.
3. `BrowserRouter` habilita as rotas.
4. `ChunkErrorBoundary` trata falhas de carregamento de chunks.
5. `Suspense` mostra `RouteFallback` enquanto uma página lazy carrega.
6. `Routes` define as rotas.

As rotas públicas são `/cadastro`, `/login` e `/confirmar-consulta`. A rota `/` redireciona para `/login` (`src/App.jsx:32`). A rota `*` também redireciona para `/login` (`src/App.jsx:49`).

As rotas internas usam o componente `Layout` (`src/App.jsx:38-47`). O `Layout` tem a Sidebar e um `Outlet` dentro de outro `Suspense` (`src/components/Layout/index.jsx:45-48`). O estado de recolhimento da Sidebar fica em `localStorage` (`src/components/Layout/index.jsx:9-20`).

## 4. Rotas e carregamento sob demanda

`src/routes/paginasLazy.js:3-15` registra as páginas com `React.lazy`. Cada página vira um chunk separado. Isso reduz o tamanho do bundle inicial.

`prefetchRotasAutenticadas` (`src/routes/paginasLazy.js:34-37`) pré-carrega Dashboard e Agenda depois do login. O login chama essa função antes de navegar (`src/pages/Login/Login.jsx:32-38`).

`ChunkErrorBoundary` detecta erros de import dinâmico (`src/components/ChunkErrorBoundary/index.jsx:6-54`). Quando o erro é de chunk, ele mostra um botão para recarregar a página. Outros erros sobem para o React.

## 5. Configuração da API e camada HTTP

### 5.1 Endereço da API

`src/api/config.js:1` define `API_BASE_URL` assim:

- Usa `VITE_API_BASE_URL`, se existir.
- Em produção, usa `/api`.
- Em desenvolvimento, usa `http://localhost:8080`.

`src/api/config.js:3-30` concentra todos os caminhos de endpoint. Prefira usar `API_ENDPOINTS` em vez de escrever URLs soltas.

### 5.2 Cliente HTTP

`src/services/apiClient.js` é a camada central de requisições.

- `ApiError` guarda `status`, `message` e `campos` (`src/services/apiClient.js:4-10`).
- `requisitar` adiciona os headers de autenticação e `credentials: 'include'` (`src/services/apiClient.js:14-20`).
- Em erro 401, o cliente limpa o token e tenta a requisição uma vez de novo (`src/services/apiClient.js:30-38`).
- Se o 401 continuar, ele limpa a sessão e redireciona para `/login` (`src/services/apiClient.js:40-47`).
- `extrairErro` monta uma mensagem legível e anexa os erros de campo (`src/services/apiClient.js:52-69`).
- `apiGet`, `apiPost`, `apiPut`, `apiPatch` e `apiDelete` tratam `204` e erros (`src/services/apiClient.js:71-163`).
- `apiUpload` envia `FormData` sem `Content-Type` manual (`src/services/apiClient.js:83-110`).

Consequência prática: a proteção de rotas não fica em um guard do React Router. A sessão é validada pela API. Uma resposta 401 força o retorno ao login.

### 5.3 Autenticação

`src/services/authService.js` cuida do login e do token.

- `login` faz `POST` no endpoint de login, extrai o token e grava em `localStorage` (`src/services/authService.js:52-85`).
- `extrairToken` procura o token no corpo e em headers conhecidos (`src/services/authService.js:41-50`).
- `buscarTokenNoObjeto` varre o JSON com limite de profundidade (`src/services/authService.js:6-39`).
- `getAuthHeaders` monta `Authorization: Bearer` e o header `X-XSRF-TOKEN` a partir do cookie (`src/services/authService.js:111-127`).
- `clearSession` remove token e usuário (`src/services/authService.js:98-105`).
- `logout` chama o endpoint de logout e limpa a sessão local (`src/services/authService.js:87-96`).

## 6. Serviços de domínio

### 6.1 Consultas

`src/services/consultaService.js` concentra o domínio de agenda.

- Os mapas de status traduzem `AGENDADA`, `CONFIRMADA`, `CANCELADA` e `CONCLUIDA` para os rótulos da interface (`src/services/consultaService.js:5-17`).
- `normalizarConsulta` transforma a resposta da API no formato usado pela UI (`src/services/consultaService.js:27-52`). Ele achata dados do paciente, dentista e especialidade.
- `listConsultas` monta o período e usa o endpoint do dentista quando o usuário logado é dentista (`src/services/consultaService.js:54-79`). Se a API responder 403, ele tenta o endpoint do próprio dentista.
- `criarConsulta`, `reagendarConsulta`, `alterarStatusConsulta` e `cancelarConsulta` convertem horários e normalizam o retorno (`src/services/consultaService.js:86-128`).
- `listarHorariosDisponiveis` chama o endpoint de horários e devolve apenas início e fim (`src/services/consultaService.js:130-154`).
- `obterDashboardAgendamento` busca os dados do Dashboard por período (`src/services/consultaService.js:156-159`).

### 6.2 Pacientes

`src/services/patientService.js` adapta o formulário ao contrato do backend.

- `formatPatientPayload` limpa CPF, CEP e telefone e monta o endereço (`src/services/patientService.js:69-111`). Ele também converte estado civil e sexo.
- `createPatient` envia o paciente e devolve `{ success, data }` ou `{ success, error }` (`src/services/patientService.js:120-151`). Esse serviço não lança erro de API. Ele devolve falha no objeto.
- `listPatientsPaginated` aceita lista simples ou objeto paginado do Spring (`src/services/patientService.js:164-209`). Ele sempre devolve `content` e `pageInfo`.
- `getPatient` monta o paciente com contato e endereço padronizados (`src/services/patientService.js:239-268`).
- `updatePatient` envia o payload de edição (`src/services/patientService.js:274-277`).

### 6.3 Dentistas

`src/services/doctorService.js` usa o perfil `2` para dentista (`src/services/doctorService.js:4`).

- `normalizarDentista` padroniza o usuário como dentista (`src/services/doctorService.js:6-23`).
- `listDoctorsPaginated` consulta `/usuarios` com `fkPerfil=2` (`src/services/doctorService.js:25-107`). Em 403, ele extrai dentistas das consultas existentes. Esse fallback permite uso por perfis sem permissão de admin.
- `listDentistasOpcoes` alimenta os autocompletes (`src/services/doctorService.js:114-148`).
- `createDoctor`, `updateDoctor` e `deactivateDoctor` mantêm o contrato de usuário (`src/services/doctorService.js:165-200`).

### 6.4 Alexa

`src/services/alexaService.js` tem três operações:

- `obterStatus` consulta o vínculo do dispositivo (`src/services/alexaService.js:19-39`).
- `gerarPin` cria um PIN temporário (`src/services/alexaService.js:46-66`).
- `desconectar` remove o vínculo (`src/services/alexaService.js:73-93`).

Todas usam os headers de autenticação e `credentials: 'include'`.

## 7. Estado global e hooks

### 7.1 Consultas

`src/context/ConsultasContexto.jsx` é o estado global da agenda.

- O estado inicial cobre a semana atual, de segunda a domingo (`src/context/ConsultasContexto.jsx:17-22`).
- Um `useEffect` busca as consultas quando o período ou a tentativa mudam (`src/context/ConsultasContexto.jsx:24-48`). A flag `cancelado` evita atualizar o estado depois do unmount.
- `carregarPeriodo` evita recarregar o mesmo intervalo (`src/context/ConsultasContexto.jsx:50-58`).
- `criar`, `reagendar`, `mudarStatus` e `cancelar` chamam a API e atualizam a lista local (`src/context/ConsultasContexto.jsx:65-97`).
- O valor do contexto expõe aliases antigos, como `adicionarConsulta` e `removerConsulta` (`src/context/ConsultasContexto.jsx:99-125`). Isso mantém compatibilidade com componentes existentes.

Uso: `const { consultas, carregando, criar } = useConsultas();`

### 7.2 Bloqueios de agenda

`src/context/BloqueiosContexto.jsx` guarda bloqueios por dentista.

- A lista vem do `localStorage` (`src/context/BloqueiosContexto.jsx:5-19`).
- `adicionarBloqueio` gera um id e salva (`src/context/BloqueiosContexto.jsx:24-30`).
- `isDataBloqueada` verifica data, turno e `dia_todo` (`src/context/BloqueiosContexto.jsx:44-58`).
- `obterMotivoBloqueio` devolve o motivo do bloqueio (`src/context/BloqueiosContexto.jsx:60-76`).

Esses dados não vão para o backend. Eles ficam somente no navegador.

### 7.3 Hook base de dados remotos

`src/hooks/useRemoteData.js:3-29` é o padrão de busca do projeto. Ele recebe uma função `loader` e devolve `{ data, error, loading, reload }`.

Regras importantes:

- O `loader` precisa ser estável. Use `useCallback` no chamador.
- A flag `cancelado` evita atualizar o estado depois do unmount.
- `reload` incrementa `tentativa` e refaz a busca.

Hooks derivados:

- `usePatients` busca a lista paginada (`src/hooks/usePatients.js:15-37`).
- `useDoctors` busca dentistas e consultas em paralelo (`src/hooks/useDoctors.js:16-41`).
- `usePatient` busca o paciente e separa a última e a próxima consulta (`src/hooks/usePatient.js:6-45`).
- `useHorariosDisponiveis` combina a API de horários com os bloqueios locais (`src/hooks/useHorariosDisponiveis.js:6-49`). Ele remove o dia inteiro ou o turno bloqueado.

## 8. Sessão e permissões

`src/utils/sessao.js` lê o usuário do `localStorage`.

- `getUsuarioSessao` faz o parse seguro do JSON (`src/utils/sessao.js:1-8`).
- `getPerfil` normaliza o perfil para maiúsculas (`src/utils/sessao.js:10-14`).
- `isDentista` compara com `DENTISTA` (`src/utils/sessao.js:16-18`).
- `getDentistaLogado` tolera variações do payload e usa `fkPerfil === 2` (`src/utils/sessao.js:20-50`).
- `podeCriarAgendamento` libera `ADMIN` e `RECEPCIONISTA` (`src/utils/sessao.js:52-55`). Sem perfil definido, ele também libera.

Limites atuais:

- Não existe guard global de rota. A API decide a autorização.
- O token fica em `localStorage`. Isso é simples, mas exposto a XSS. O cookie HttpOnly reduz parte do risco, mas não elimina o risco do token acessível por JavaScript.

## 9. Fluxos-chave

### 9.1 Login

`src/pages/Login/Login.jsx:20-44`:

1. Valida e-mail e senha no cliente.
2. Chama `authService.login`.
3. Mostra `SuccessOverlay`.
4. Pré-carrega Dashboard e Agenda.
5. Navega para `/dashboard` depois de 2 segundos.

### 9.2 Agenda

`src/pages/Agenda/index.jsx`:

- Mantém filtros de especialidade, dentista e paciente (`src/pages/Agenda/index.jsx:24-28`).
- Mantém a data selecionada.
- Carrega a semana da data selecionada no contexto (`src/pages/Agenda/index.jsx:33-37`).
- Filtra e ordena as consultas do dia com `aplicarFiltros` (`src/pages/Agenda/index.jsx:42-48`).
- Mostra uma visão mobile e uma visão desktop. A visão mobile usa cards e modal (`src/pages/Agenda/index.jsx:60-137`).
- A visão desktop usa `FiltrosSidebar`, `CalendarioSelecao`, `CalendarioGradePrincipal`, `PainelMensagensWhatsapp` e `ListaConsultasDia` (`src/pages/Agenda/index.jsx:139-171`).

`ModalDetalhesConsulta` centraliza a edição de status e a finalização (`src/components/agenda/ModalDetalhesConsulta/index.jsx:52-89`). Ao finalizar, ele pode abrir um novo agendamento com os dados da consulta (`src/components/agenda/ModalDetalhesConsulta/index.jsx:73-83`).

### 9.3 Novo agendamento

`src/pages/NovoAgendamento/index.jsx`:

- Bloqueia a página para perfis sem permissão (`src/pages/NovoAgendamento/index.jsx:25-29`).
- Aceita dados iniciais via `location.state` (`src/pages/NovoAgendamento/index.jsx:31-39`).
- Resolve o dentista por id ou por nome (`src/pages/NovoAgendamento/index.jsx:41-50`).
- Busca horários com duração, data e bloqueios (`src/pages/NovoAgendamento/index.jsx:62-68`).
- Limpa o horário quando a duração, a data ou o dentista mudam (`src/pages/NovoAgendamento/index.jsx:78-132`).
- Na confirmação, valida os campos obrigatórios e o horário ainda disponível (`src/pages/NovoAgendamento/index.jsx:134-151`).
- Cria a consulta e navega para `/agenda` (`src/pages/NovoAgendamento/index.jsx:153-179`).
- Em conflito 409, limpa o horário e recarrega a lista (`src/pages/NovoAgendamento/index.jsx:171-176`).

O odontograma trabalha com grupos de dentes. `MAPA_TIPO_DENTES` define os grupos. A opção "pular odontograma" remove os dentes do payload.

### 9.4 Dashboard

`src/pages/Dashboard/Dashboard.jsx`:

- Traduz o período escolhido para o código da API (`src/pages/Dashboard/Dashboard.jsx:19-24`).
- Busca os dados quando o período muda (`src/pages/Dashboard/Dashboard.jsx:75-98`).
- Calcula a escala do gráfico de volume (`src/pages/Dashboard/Dashboard.jsx:28-46`).
- Calcula a escala do gráfico de confirmação (`src/pages/Dashboard/Dashboard.jsx:48-55`).
- Monta os cards e os quatro gráficos (`src/pages/Dashboard/Dashboard.jsx:100-139`).

### 9.5 Cadastro de paciente em etapas

`src/components/PatientRegistration/PatientRegistration.jsx`:

- Usa `useForm` com `zodResolver` (`src/components/PatientRegistration/PatientRegistration.jsx:19-45`).
- Divide os campos em três etapas (`src/components/PatientRegistration/patientSchema.js:147-151`).
- Avança somente após validar a etapa atual (`src/components/PatientRegistration/PatientRegistration.jsx:60-70`).
- Permite voltar sem validar (`src/components/PatientRegistration/PatientRegistration.jsx:72-78`).
- Permite clicar no Stepper e valida as etapas intermediárias (`src/components/PatientRegistration/PatientRegistration.jsx:80-103`).
- Ativa a etapa de responsável legal quando o paciente é menor (`src/components/PatientRegistration/PatientRegistration.jsx:49-58`).
- Envia os dados com `createPatient` e trata sucesso ou erro (`src/components/PatientRegistration/PatientRegistration.jsx:114-144`).

O schema (`src/components/PatientRegistration/patientSchema.js:58-145`) valida CPF, RG, data de nascimento, CEP, telefone e e-mail. Um `superRefine` exige os dados do responsável quando o paciente é menor (`src/components/PatientRegistration/patientSchema.js:114-145`).

### 9.6 Anamnese

`src/components/AnamneseForm/index.jsx` gera o formulário a partir de `PERGUNTAS_ANAMNESE`.

- O schema base é criado em tempo de execução (`src/components/AnamneseForm/index.jsx:10-18`).
- O `superRefine` exige resposta Sim/Não e exige o detalhe quando a resposta ativa a pergunta (`src/components/AnamneseForm/index.jsx:20-40`).
- O formulário tem duas páginas. A página só avança após validar os campos dela (`src/components/AnamneseForm/index.jsx:107-110`).
- Ao responder, o detalhe é limpo quando a resposta deixa de ser a ativa (`src/components/AnamneseForm/index.jsx:90-100`).

## 10. Integração com Alexa

O fluxo principal está em `src/components/ModalConectarAlexa/index.jsx`.

1. Ao abrir o modal, ele gera um PIN (`src/components/ModalConectarAlexa/index.jsx:67-101`).
2. O PIN tem validade padrão de 10 minutos (`src/components/ModalConectarAlexa/index.jsx:78-84`).
3. Um contador regressivo atualiza a cada segundo (`src/components/ModalConectarAlexa/index.jsx:103-120`).
4. Um polling consulta `/alexa/status` a cada 3 segundos (`src/components/ModalConectarAlexa/index.jsx:122-154`).
5. Quando o status retorna `conectado`, ele limpa os timers, mostra a celebração e avisa o pai (`src/components/ModalConectarAlexa/index.jsx:131-139`).
6. O PIN expirado pode ser regenerado (`src/components/ModalConectarAlexa/index.jsx:283-291`).
7. A tecla Escape fecha o modal (`src/components/ModalConectarAlexa/index.jsx:156-164`).

`AlexaIntegrationCard` mostra o estado do dispositivo e inicia a conexão ou desconexão (`src/components/AlexaIntegrationCard/index.jsx:38-89`). Se o status falhar, ele assume "não conectado" (`src/components/AlexaIntegrationCard/index.jsx:48-54`).

## 11. Utilitários

### 11.1 Datas

`src/utils/datas.js`:

- `paraISO` e `deISO` convertem datas sem fuso (`src/utils/datas.js:1-6`).
- `hojeISO` devolve a data atual em ISO (`src/utils/datas.js:8`).
- `adicionarDias` soma dias (`src/utils/datas.js:10-14`).
- `inicioDaSemanaISO` considera segunda-feira como primeiro dia (`src/utils/datas.js:16-21`).
- `calcularIdade` considera se o aniversário já passou (`src/utils/datas.js:26-36`).

### 11.2 Filtros

`src/utils/filtragem.js:1-28` filtra consultas por especialidade, dentista ou paciente. O filtro aceita nome ou id. Isso permite compatibilidade com dados da API e dados locais.

### 11.3 Formatação

`src/utils/formatar.js`:

- `formatarTelefone` formata fixo e celular (`src/utils/formatar.js:1-9`).
- `formatarCpf` formata CPF com 11 dígitos (`src/utils/formatar.js:11-15`).

### 11.4 Próxima consulta

`src/utils/proximaConsulta.js`:

- `obterProximaConsulta` ignora canceladas e escolhe a primeira data futura (`src/utils/proximaConsulta.js:3-21`).
- `formatarDataBR` converte ISO para `dd/mm/aaaa` (`src/utils/proximaConsulta.js:23-29`).
- `ordenarPorProximaConsulta` ordena por data e depois por nome (`src/utils/proximaConsulta.js:31-41`).

## 12. Estilização e acessibilidade

O projeto usa CSS Modules. Cada componente tem seu `styles.module.css`.

Os tokens globais ficam em `src/index.css:3-43`:

- Cores de superfície, dourado, texto e estados.
- Raios, sombras, espaçamento e foco.
- Fonte Poppins.

Padrões de acessibilidade usados no código:

- `aria-invalid` e `role="alert"` nos erros.
- `aria-pressed` em botões de alternância.
- `aria-modal`, `role="dialog"` e foco inicial nos modais.
- Fechamento por Escape.
- `aria-label` em botões somente com ícone.
- `:focus-visible` com o token `--foco`.

## 13. Build e deploy

`vite.config.js` fixa a porta 5173 e o host local (`vite.config.js:7-11`). O build separa dois chunks estáveis (`vite.config.js:12-31`):

- `vendor-react`: React, React DOM, React Router e Scheduler.
- `vendor-recharts`: Recharts e dependências de gráficos.

FullCalendar e bibliotecas de formulário não entram nesses grupos. O agrupamento manual faria o Vite pré-carregar esses chunks no `index.html` e anularia o lazy loading.

O CI está em `.github/workflows/frontend-ci.yml:23-45`. Ele executa:

```bash
npm ci
npm run lint
npm run build
```

O `Dockerfile` usa `nginx:alpine`, copia `dist` e `nginx.conf` e expõe a porta 80 (`Dockerfile:1-8`). O arquivo `nginx.conf` existe na raiz do projeto atual.

Para validar mudanças localmente, rode os comandos separadamente:

```bash
npm run lint
npm run build
```

## 14. Pontos de atenção e dívidas técnicas

- O `README.md` e o `AGENTS.md` têm informações desatualizadas. O README fala de dados mock, mas o código usa API. O AGENTS fala que `nginx.conf` não existe, mas ele existe.
- O `AGENTS.md` cita styled-components. O projeto atual usa CSS Modules. As props `$`-prefixadas não se aplicam a este código.
- A rota raiz redireciona para `/login`, não para `/cadastro`.
- `ErrorBoundary` existe, mas não envolve a aplicação inteira. Ele é usado em pontos específicos, como o perfil do dentista.
- O token fica em `localStorage`. Revise esse ponto se o projeto exigir proteção maior contra XSS.
- Existem componentes parecidos com papéis sobrepostos: `AnamneseForm` e `AnamnesePanel`, `ModalDetalhesConsulta` e `ModalDetalhesConsultaMobile`. Verifique qual é o oficial antes de alterar.
- Os bloqueios de agenda ficam só no navegador. Eles não sincronizam entre dispositivos.
- `createPatient` devolve erro no objeto de retorno. Outros serviços lançam `ApiError`. Mantenha essa diferença ao tratar erros.
- Alguns serviços usam fallback em 403. O objetivo é permitir uso por perfis sem permissão de admin. Não remova o fallback sem testar esses perfis.

## 15. Por onde começar

Ordem sugerida de leitura para um novo desenvolvedor:

1. `src/main.jsx` e `src/App.jsx` para entender a montagem e as rotas.
2. `src/api/config.js` e `src/services/apiClient.js` para entender a comunicação.
3. `src/services/authService.js` e `src/utils/sessao.js` para entender a sessão.
4. `src/context/ConsultasContexto.jsx` e `src/hooks/useRemoteData.js` para entender os dados.
5. `src/pages/Agenda/index.jsx` e `src/pages/NovoAgendamento/index.jsx` para entender o fluxo principal.
6. `src/components/PatientRegistration/` para entender formulários com Zod.
7. `src/components/ModalConectarAlexa/index.jsx` para entender a integração com a Alexa.
