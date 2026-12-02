import sys
import traceback
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from webdriver_utils import BASE_URL, criar_driver, salvar_screenshot_erro

driver = criar_driver(1280, 900)
espera = WebDriverWait(driver, 10)
sucesso = False

try:
    print("Iniciando testes da página pública Confirmar Consulta...")

    # 1. Acesso sem token deve mostrar erro imediatamente
    driver.get(f"{BASE_URL}/confirmar-consulta")
    titulo = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//h1[contains(., 'Lumina Odontologia')]"))
    )
    assert titulo.is_displayed()

    erro_sem_token = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//h2[contains(., 'Não foi possível confirmar')]"))
    )
    assert erro_sem_token.is_displayed()
    assert "Token de confirmação não informado ou inválido." in driver.find_element(By.TAG_NAME, "body").text

    # 2. Acesso com token malformado (menor que 8 caracteres)
    driver.get(f"{BASE_URL}/confirmar-consulta?token=abc")
    espera.until(
        EC.visibility_of_element_located((By.XPATH, "//h2[contains(., 'Não foi possível confirmar')]"))
    )
    assert "Token de confirmação inválido ou malformado." in driver.find_element(By.TAG_NAME, "body").text

    # 3. Acesso com token em formato válido porém inexistente no backend
    driver.get(f"{BASE_URL}/confirmar-consulta?token=tokeninvalido12345")
    espera.until(
        EC.visibility_of_element_located((By.XPATH, "//h2[contains(., 'Não foi possível confirmar')]"))
    )
    corpo = driver.find_element(By.TAG_NAME, "body").text
    assert "WhatsApp da clínica" in corpo

    sucesso = True
    print("\r\n ✅ Testes da página Confirmar Consulta passaram com sucesso! 💯 \r\n")

except Exception as e:
    print(f"\r\n ❌ Ocorreu um erro nos testes da página Confirmar Consulta: {e}")
    if isinstance(e, TimeoutException):
        traceback.print_exc()
    salvar_screenshot_erro(driver, "teste_confirmar_consulta")

finally:
    driver.quit()
    if not sucesso:
        sys.exit(1)
