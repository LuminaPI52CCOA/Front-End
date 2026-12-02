import sys
import traceback
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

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
    print("Iniciando testes da página de Agenda...")

    autenticar_sessao(driver, BASE_URL, espera, perfil="ADMIN")
    driver.get(f"{BASE_URL}/agenda")

    # 1. Verificar carregamento da página de Agenda
    titulo = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//h1[contains(., 'Agenda')]"))
    )
    assert titulo.is_displayed(), "Título 'Agenda' não encontrado."

    # 2. Verificar barra lateral de filtros
    secao_filtros = espera.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "section[aria-label='Filtros da agenda']"))
    )
    assert secao_filtros.find_element(By.ID, "filtro-especialidade").is_displayed()
    assert secao_filtros.find_element(By.ID, "filtro-dentista").is_displayed()
    assert secao_filtros.find_element(By.ID, "filtro-paciente").is_displayed()

    # 3. Verificar mini calendário de seleção de datas e troca de mês
    mini_cal = driver.find_element(
        By.CSS_SELECTOR, "section[aria-label='Calendário de seleção de datas']"
    )
    assert mini_cal.is_displayed()
    botao_proximo_mes = mini_cal.find_element(By.CSS_SELECTOR, "button[aria-label='Próximo mês']")
    botao_mes_anterior = mini_cal.find_element(By.CSS_SELECTOR, "button[aria-label='Mês anterior']")
    botao_proximo_mes.click()
    botao_mes_anterior.click()

    # 4. Verificar grade semanal do FullCalendar
    grade_semanal = espera.until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "section[aria-label='Grade semanal de agendamentos']")
        )
    )
    fc_grid = grade_semanal.find_element(By.CSS_SELECTOR, ".fc-timegrid")
    assert fc_grid.is_displayed(), "Grade FullCalendar não renderizada."

    # 5. Verificar painel de Consultas do dia
    consultas_dia = driver.find_element(
        By.CSS_SELECTOR, "section[aria-label='Consultas do dia']"
    )
    assert "Consultas do dia" in consultas_dia.text

    # 6. Clicar em "+ Novo Agendamento" e verificar redirecionamento para /novo-agendamento
    botao_novo = secao_filtros.find_element(
        By.XPATH, ".//button[contains(., 'Novo Agendamento')]"
    )
    assert botao_novo.is_displayed() and botao_novo.is_enabled()
    botao_novo.click()

    espera.until(EC.url_contains("/novo-agendamento"))
    assert "/novo-agendamento" in driver.current_url

    sucesso = True
    print("\r\n ✅ Testes da página de Agenda passaram com sucesso! 💯 \r\n")

except Exception as e:
    print(f"\r\n ❌ Ocorreu um erro nos testes da página de Agenda: {e}")
    if isinstance(e, TimeoutException):
        traceback.print_exc()
    salvar_screenshot_erro(driver, "teste_agenda")

finally:
    driver.quit()
    if not sucesso:
        sys.exit(1)
