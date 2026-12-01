# pip install selenium webdriver-manager

from selenium import webdriver
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager
from selenium.webdriver.chrome.options import Options as ChromeOptions
from selenium.webdriver.common.by import By
import traceback
import os
import sys

servico = Service(ChromeDriverManager().install())

opcoes_adicionais = ChromeOptions()
# opcoes_adicionais.add_argument('--headless=new')

driver = webdriver.Chrome(service=servico, options=opcoes_adicionais)
driver.set_window_size(1280, 800)

url_base = "http://localhost:5173"
espera = WebDriverWait(driver, 5)

os.makedirs("./telas_erros", exist_ok=True)
sucesso = False

try:
    print("Iniciando testes da página de Login...")

    # 1. Navegar até a página de Login
    driver.get(f"{url_base}/login")

    # 2. Verificar carregamento do título e subtítulo unificado do portal
    titulo_login = espera.until(EC.visibility_of_element_located((By.TAG_NAME, "h1")))
    assert "Login" in titulo_login.text, "O título 'Login' não foi encontrado na página."

    corpo_inicial = driver.find_element(By.TAG_NAME, "body").text
    assert "Portal Clínico Lumina" in corpo_inicial, "O subtítulo do portal não foi encontrado."

    # 3. Garantir que o auto-cadastro público foi removido
    links_cadastro = driver.find_elements(By.LINK_TEXT, "Cadastrar-se")
    assert len(links_cadastro) == 0, "O link público 'Cadastrar-se' não deveria existir no Login."

    # 4. Localizar campos e controles
    input_email = driver.find_element(By.ID, "email")
    input_senha = driver.find_element(By.ID, "senha")
    botao_acessar = driver.find_element(By.CSS_SELECTOR, "button[type='submit']")
    botao_esqueceu = driver.find_element(
        By.XPATH, "//button[contains(., 'Esqueceu a sua senha?')]"
    )

    assert input_email.is_displayed() and input_email.is_enabled(), "Campo de email indisponível."
    assert input_senha.is_displayed() and input_senha.is_enabled(), "Campo de senha indisponível."
    assert botao_acessar.is_displayed() and botao_acessar.is_enabled(), "Botão Acessar indisponível."
    assert botao_esqueceu.is_displayed(), "Botão 'Esqueceu a sua senha?' não está visível."

    # 5. Validar campos obrigatórios em branco
    botao_acessar.click()
    mensagem_erro = espera.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[role='alert']"))
    )
    assert "Por favor, preencha todos os campos" in mensagem_erro.text, (
        "Mensagem de campos obrigatórios não exibida corretamente."
    )

    # 6. Preenchimento de credenciais e alternância de visibilidade da senha
    input_email.clear()
    input_email.send_keys("recepcao@lumina.com")
    assert input_email.get_attribute("value") == "recepcao@lumina.com"

    input_senha.clear()
    input_senha.send_keys("SenhaForte@123")
    assert input_senha.get_attribute("value") == "SenhaForte@123"
    assert input_senha.get_attribute("type") == "password"

    botao_olho = driver.find_element(By.CSS_SELECTOR, "button[aria-label*='senha']")
    botao_olho.click()
    assert input_senha.get_attribute("type") == "text", "Senha deveria ficar visível."

    botao_olho.click()
    assert input_senha.get_attribute("type") == "password", "Senha deveria voltar a ficar oculta."

    # 7. Validar orientação de recuperação junto à recepção
    botao_esqueceu.click()
    orientacao = espera.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[role='status']"))
    )
    assert "recepção" in orientacao.text.lower(), (
        "Orientação para procurar a recepção não foi exibida."
    )

    sucesso = True
    print("\r\n ✅ Testes da página de Login passaram com sucesso! 💯 \r\n")

except Exception as e:
    print(f"\r\n ❌ Ocorreu um erro no teste da página de Login: {e}")
    if isinstance(e, TimeoutException):
        traceback.print_exc()
    driver.save_screenshot("./telas_erros/teste_login.png")
    print("📸 Captura de tela do erro salva em ./telas_erros/teste_login.png")

finally:
    driver.quit()
    if not sucesso:
        sys.exit(1)
