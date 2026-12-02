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
    print("Iniciando testes da página de Dashboard...")

    autenticar_sessao(driver, BASE_URL, espera, perfil="ADMIN")
    driver.get(f"{BASE_URL}/dashboard")

    # 1. Verificar título Dashboard
    titulo = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//h1[contains(., 'Dashboard')]"))
    )
    assert titulo.is_displayed()

    # 2. Garantir que somente a aba Agendamento existe (sem Grafana / Auto-Atendimento)
    aba_agendamento = driver.find_element(
        By.XPATH, "//button[contains(., 'Agendamento')]"
    )
    assert aba_agendamento.is_displayed()

    abas_auto = driver.find_elements(
        By.XPATH, "//button[contains(., 'Auto-Atendimento') or contains(., 'Grafana')]"
    )
    assert len(abas_auto) == 0, "Aba do Grafana/Auto-Atendimento não deveria existir no Dashboard."
    iframes = driver.find_elements(By.TAG_NAME, "iframe")
    assert len(iframes) == 0, "Não deve haver iframe do Grafana no Dashboard."

    # 3. Aguardar carregamento dos KPIs e validar títulos dos cards e gráficos
    espera.until(
        lambda d: "..." not in d.find_element(By.TAG_NAME, "body").text
        or len(d.find_elements(By.CSS_SELECTOR, "[role='alert']")) > 0
    )
    corpo = driver.find_element(By.TAG_NAME, "body").text
    corpo_lower = corpo.lower()
    for rotulo in [
        "Consultas Realizadas",
        "Novos Pacientes",
        "Taxa de Ocupação",
        "Volume de Atendimentos",
        "Taxa de Confirmação",
        "Atendimentos por Convênio",
        "Status das Consultas",
    ]:
        assert rotulo.lower() in corpo_lower, (
            f"Elemento '{rotulo}' não encontrado no Dashboard."
        )

    # 4. Testar troca de período no dropdown
    botao_periodo = driver.find_element(
        By.XPATH, "//button[contains(., 'Últimos 30 dias')]"
    )
    botao_periodo.click()

    opcao_7d = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//button[contains(., 'Últimos 7 dias')]"))
    )
    opcao_7d.click()

    espera.until(
        EC.visibility_of_element_located((By.XPATH, "//button[contains(., 'Últimos 7 dias')]"))
    )

    sucesso = True
    print("\r\n ✅ Testes da página de Dashboard passaram com sucesso! 💯 \r\n")

except Exception as e:
    print(f"\r\n ❌ Ocorreu um erro nos testes da página de Dashboard: {e}")
    if isinstance(e, TimeoutException):
        traceback.print_exc()
    salvar_screenshot_erro(driver, "teste_dashboard")

finally:
    driver.quit()
    if not sucesso:
        sys.exit(1)
