# Suíte de Validação Selenium — Front-end LUMINA

## Mudança de Arquitetura (Cadastro de Usuários)

A rota pública `/cadastro` foi **removida** e agora redireciona automaticamente para `/login`.
O cadastro e gestão de usuários (dentistas, recepcionistas e administradores) fica em **`/equipe`** (componente `EquipePage` + `ModalUsuarioForm`), coberto por `teste_equipe_cadastro.py` (substituindo o antigo `teste_cadastro.py`).

## Arquivos da Suíte

- `webdriver_utils.py`: helper compartilhado com suporte a `--headless=new`, resolução automática de ChromeDriver local/cache, captura de screenshots em `telas_erros/` e helper de autenticação (`autenticar_sessao`).
- `executar_todos_testes.py`: executor principal que roda todas as 9 suítes e retorna código `0` apenas se 100% passarem.
- `teste_login.py`: valida `/login`, ausência do link público `Cadastrar-se`, campos obrigatórios, alternância de senha, orientação de recuperação junto à recepção e submissão.
- `teste_rotas_seguranca.py`: valida redirecionamento de `/cadastro` para `/login`, bloqueio de rotas autenticadas para anônimos, bloqueio de primeiro acesso em `/redefinir-senha` (RN11/RN12) e bloqueio de `/equipe` para perfil `DENTISTA`.
- `teste_equipe_cadastro.py`: valida `/equipe`, busca, filtros, abertura do modal `Novo Usuário`, validações obrigatórias, exigência de CRO para `Dentista` e máscara de CPF.
- `teste_agenda.py`: valida `/agenda`, filtros laterais, mini calendário, grade semanal FullCalendar, painel de consultas do dia e navegação para `/novo-agendamento`.
- `teste_novo_agendamento.py`: valida `/novo-agendamento`, campos obrigatórios, seleção de duração e interações do odontograma.
- `teste_pacientes.py`: valida `/pacientes`, filtros, abertura de prontuário (`/pacientes/:id` quando há registros) e `/pacientes/novo` (stepper, validações, máscara de CPF e etapa condicional para menores).
- `teste_dentistas.py`: valida `/dentistas`, busca, filtros e abertura de perfil (`/dentistas/:id` quando há registros).
- `teste_dashboard.py`: valida `/dashboard` (garantindo ausência de abas/iframes do Grafana/Auto-Atendimento), KPIs, gráficos e troca de período.
- `teste_confirmar_consulta.py`: valida a rota pública `/confirmar-consulta` sem token, com token malformado e com token inválido.

## Como Executar

Pré-requisitos:

```bash
pip install selenium webdriver-manager
```

Com o servidor Vite rodando em `http://localhost:5173`:

```bash
python "Selenium - Validacao/executar_todos_testes.py"
```

### Variáveis de Ambiente Opcionais

- `SELENIUM_HEADLESS`: `1` (padrão, sem janela) ou `0` (exibe o navegador).
- `SELENIUM_BASE_URL` / `BASE_URL`: URL do front-end (padrão `http://localhost:5173`).
- `SELENIUM_LOGIN_EMAIL` e `SELENIUM_LOGIN_SENHA`: credenciais reais para autenticar via UI contra o back-end nas telas protegidas.
- `SELENIUM_CHROMEDRIVER_PATH`: caminho explícito para o binário `chromedriver` (opcional).
