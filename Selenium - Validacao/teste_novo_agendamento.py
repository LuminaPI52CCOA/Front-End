import sys
import traceback
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

from webdriver_utils import (
    BASE_URL,
    autenticar_sessao,
    criar_driver,
    salvar_screenshot_erro,
)

driver = criar_driver(1280, 900)
espera = WebDriverWait(driver, 10)
sucesso = False

try:
    print("Iniciando testes da página de Novo Agendamento...")

    autenticar_sessao(driver, BASE_URL, espera, perfil="ADMIN")
    driver.get(f"{BASE_URL}/novo-agendamento")

    # 1. Verificar carregamento da página e cabeçalhos
    titulo = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//h1[contains(., 'Agendamento de Consulta')]"))
    )
    assert titulo.is_displayed()
    subtitulo = driver.find_element(By.XPATH, "//h2[contains(., 'Novo Agendamento')]")
    assert subtitulo.is_displayed()

    # 2. Verificar presença dos campos do formulário
    busca_paciente = driver.find_element(By.ID, "busca-paciente")
    busca_dentista = driver.find_element(By.ID, "busca-dentista")
    select_especialidade = driver.find_element(By.ID, "select-especialidade")
    area_observacoes = driver.find_element(By.ID, "area-observacoes")
    botao_novo_paciente = driver.find_element(
        By.CSS_SELECTOR, "button[aria-label='Cadastrar novo paciente']"
    )
    botao_confirmar = driver.find_element(
        By.XPATH, "//button[contains(., 'Confirmar Agendamento')]"
    )

    assert busca_paciente.is_displayed() and busca_paciente.is_enabled()
    assert busca_dentista.is_displayed() and busca_dentista.is_enabled()
    assert select_especialidade.is_displayed() and select_especialidade.is_enabled()
    assert area_observacoes.is_displayed() and area_observacoes.is_enabled()
    assert botao_novo_paciente.is_displayed()
    assert botao_confirmar.is_displayed() and botao_confirmar.is_enabled()

    # 3. Validar aviso ao confirmar sem selecionar campos obrigatórios
    botao_confirmar.click()
    aviso = espera.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "[role='alert']")))
    assert "Selecione:" in aviso.text, f"Mensagem de validação inesperada: {aviso.text}"
    assert "paciente" in aviso.text and "dentista" in aviso.text

    # 4. Validar seleção de duração em Horários Disponíveis
    secao_horarios = driver.find_element(
        By.CSS_SELECTOR, "section[aria-label='Seleção de horário disponível']"
    )
    select_duracao = Select(secao_horarios.find_element(By.TAG_NAME, "select"))
    select_duracao.select_by_value("45")
    assert select_duracao.first_selected_option.get_attribute("value") == "45"

    # 5. Validar interações do Odontograma
    secao_odontograma = driver.find_element(
        By.CSS_SELECTOR, "section[aria-label='Odontograma interativo de tratamentos']"
    )
    assert "nenhum dente selecionado" in secao_odontograma.text.lower(), (
        f"Texto inicial do odontograma inesperado: {secao_odontograma.text}"
    )

    botao_dente_11 = secao_odontograma.find_element(By.XPATH, ".//button[normalize-space()='11']")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", botao_dente_11)
    botao_dente_11.click()
    assert "dentes selecionados: 11" in secao_odontograma.text.lower(), (
        f"Dente 11 não apareceu no resumo do odontograma: {secao_odontograma.text}"
    )

    checkbox_pular = secao_odontograma.find_element(By.CSS_SELECTOR, "input[type='checkbox']")
    checkbox_pular.click()
    assert "odontograma pulado" in secao_odontograma.text.lower(), (
        f"Estado 'Odontograma pulado' não apareceu: {secao_odontograma.text}"
    )

    sucesso = True
    print("\r\n ✅ Testes da página de Novo Agendamento passaram com sucesso! 💯 \r\n")

except Exception as e:
    print(f"\r\n ❌ Ocorreu um erro nos testes da página de Novo Agendamento: {e}")
    if isinstance(e, TimeoutException):
        traceback.print_exc()
    salvar_screenshot_erro(driver, "teste_novo_agendamento")

finally:
    driver.quit()
    if not sucesso:
        sys.exit(1)
