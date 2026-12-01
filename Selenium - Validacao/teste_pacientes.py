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
    print("Iniciando testes das páginas de Pacientes (/pacientes, /pacientes/novo, /pacientes/:id)...")

    autenticar_sessao(driver, BASE_URL, espera, perfil="ADMIN")

    # 1. Listagem /pacientes
    driver.get(f"{BASE_URL}/pacientes")
    titulo = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//h1[contains(., 'Lista de Pacientes')]"))
    )
    assert titulo.is_displayed()

    campo_busca = driver.find_element(By.CSS_SELECTOR, "input[aria-label='Buscar paciente']")
    filtro_plano = driver.find_element(
        By.CSS_SELECTOR, "select[aria-label='Filtrar por plano ou convênio']"
    )
    filtro_faixa = driver.find_element(
        By.CSS_SELECTOR, "select[aria-label='Filtrar por faixa etária']"
    )
    filtro_ordem = driver.find_element(
        By.CSS_SELECTOR, "select[aria-label='Ordenar pacientes']"
    )

    assert campo_busca.is_displayed()
    assert filtro_plano.is_displayed()
    assert filtro_faixa.is_displayed()
    assert filtro_ordem.is_displayed()

    campo_busca.send_keys("Paciente Teste")
    Select(filtro_plano).select_by_visible_text("Particular")
    botao_limpar = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//button[contains(., 'Limpar filtros')]"))
    )
    botao_limpar.click()
    assert campo_busca.get_attribute("value") == ""

    # 2. Se houver pacientes listados pela API real, testar abertura do perfil /pacientes/:id
    botoes_prontuario = driver.find_elements(
        By.XPATH, "//button[contains(., 'Ver Prontuário')]"
    )
    if botoes_prontuario:
        botoes_prontuario[0].click()
        espera.until(lambda d: "/pacientes/" in d.current_url and "/novo" not in d.current_url)
        espera.until(
            EC.visibility_of_element_located((By.XPATH, "//button[contains(., 'Anamnese')]"))
        )

    # 3. Cadastro de paciente (/pacientes/novo)
    driver.get(f"{BASE_URL}/pacientes/novo")
    titulo_etapa = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//h2[contains(., 'Dados Pessoais')]"))
    )
    assert titulo_etapa.is_displayed()

    stepper = driver.find_element(By.CSS_SELECTOR, "nav[aria-label='Etapas do cadastro']")
    assert "Dados Pessoais" in stepper.text
    assert "Endereço" in stepper.text

    # Tentar avançar sem preencher campos obrigatórios
    botao_proximo = driver.find_element(By.XPATH, "//button[contains(., 'Próximo')]")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", botao_proximo)
    botao_proximo.click()

    espera.until(
        lambda d: "Nome completo é obrigatório" in d.find_element(By.TAG_NAME, "body").text
    )
    corpo = driver.find_element(By.TAG_NAME, "body").text
    assert "CPF é obrigatório" in corpo
    assert "Data de nascimento é obrigatória" in corpo

    # Testar máscara de CPF e exibição condicional da etapa Responsável Legal para menores
    input_cpf = driver.find_element(By.NAME, "cpf")
    input_cpf.send_keys("12345678901")
    assert input_cpf.get_attribute("value") == "123.456.789-01"

    input_nasc = driver.find_element(By.NAME, "dataNascimento")
    input_nasc.send_keys("01012015")
    assert input_nasc.get_attribute("value") == "01/01/2015"
    espera.until(lambda d: "Responsável" in stepper.text)

    sucesso = True
    print("\r\n ✅ Testes das páginas de Pacientes passaram com sucesso! 💯 \r\n")

except Exception as e:
    print(f"\r\n ❌ Ocorreu um erro nos testes das páginas de Pacientes: {e}")
    if isinstance(e, TimeoutException):
        traceback.print_exc()
    salvar_screenshot_erro(driver, "teste_pacientes")

finally:
    driver.quit()
    if not sucesso:
        sys.exit(1)
