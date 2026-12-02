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
    print("Iniciando testes da página de Dentistas (/dentistas e /dentistas/:id)...")

    autenticar_sessao(driver, BASE_URL, espera, perfil="ADMIN")
    driver.get(f"{BASE_URL}/dentistas")

    # 1. Verificar carregamento da listagem
    titulo = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//h1[contains(., 'Lista de Dentistas')]"))
    )
    assert titulo.is_displayed()

    campo_busca = driver.find_element(
        By.CSS_SELECTOR, "input[aria-label='Buscar dentista por nome ou CRO']"
    )
    filtro_esp = driver.find_element(
        By.CSS_SELECTOR, "select[aria-label='Filtrar por especialidade']"
    )
    filtro_status = driver.find_element(
        By.CSS_SELECTOR, "select[aria-label='Filtrar por status']"
    )
    filtro_hoje = driver.find_element(
        By.CSS_SELECTOR, "select[aria-label='Filtrar por pacientes hoje']"
    )
    filtro_ordem = driver.find_element(
        By.CSS_SELECTOR, "select[aria-label='Ordenar dentistas']"
    )
    botao_equipe = driver.find_element(
        By.XPATH, "//button[contains(., 'Gerenciar Equipe')]"
    )

    assert campo_busca.is_displayed()
    assert filtro_esp.is_displayed()
    assert filtro_status.is_displayed()
    assert filtro_hoje.is_displayed()
    assert filtro_ordem.is_displayed()
    assert botao_equipe.is_displayed()

    # 2. Testar busca e filtros + Limpar filtros
    campo_busca.send_keys("CRO")
    Select(filtro_status).select_by_visible_text("Ativo")
    botao_limpar = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//button[contains(., 'Limpar filtros')]"))
    )
    botao_limpar.click()
    assert campo_busca.get_attribute("value") == ""

    # 3. Se houver dentistas listados pela API real, testar abertura do perfil /dentistas/:id
    cards_dentista = driver.find_elements(By.CSS_SELECTOR, "a[href^='/dentistas/']")
    if cards_dentista:
        cards_dentista[0].click()
        espera.until(lambda d: "/dentistas/" in d.current_url)
        espera.until(
            EC.visibility_of_element_located((By.TAG_NAME, "h1"))
        )

    sucesso = True
    print("\r\n ✅ Testes da página de Dentistas passaram com sucesso! 💯 \r\n")

except Exception as e:
    print(f"\r\n ❌ Ocorreu um erro nos testes da página de Dentistas: {e}")
    if isinstance(e, TimeoutException):
        traceback.print_exc()
    salvar_screenshot_erro(driver, "teste_dentistas")

finally:
    driver.quit()
    if not sucesso:
        sys.exit(1)
