import sys
import traceback
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait
import os

from webdriver_utils import BASE_URL, criar_driver, salvar_screenshot_erro

driver = criar_driver(1280, 800)
espera = WebDriverWait(driver, 8)
sucesso = False

try:
    print("Iniciando testes da página de Login...")

    # 1. Navegar até a página de Login e limpar sessão anterior
    driver.get(f"{BASE_URL}/login")
    driver.execute_script("window.localStorage.clear();")
    driver.get(f"{BASE_URL}/login")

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

    # 8. Submissão contra o backend (real se credenciais estiverem definidas, ou validação de erro)
    email_real = os.environ.get("SELENIUM_LOGIN_EMAIL", "").strip()
    senha_real = os.environ.get("SELENIUM_LOGIN_SENHA", "")

    if email_real and senha_real:
        input_email.clear()
        input_email.send_keys(email_real)
        input_senha.clear()
        input_senha.send_keys(senha_real)
        botao_acessar.click()
        espera.until(lambda d: "/dashboard" in d.current_url or "/redefinir-senha" in d.current_url)
    else:
        botao_acessar.click()
        alerta_resposta = espera.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, "[role='alert']"))
        )
        assert len(alerta_resposta.text.strip()) > 0, (
            "Esperava feedback de erro ao tentar login sem backend/credenciais válidas."
        )

    sucesso = True
    print("\r\n ✅ Testes da página de Login passaram com sucesso! 💯 \r\n")

except Exception as e:
    print(f"\r\n ❌ Ocorreu um erro no teste da página de Login: {e}")
    if isinstance(e, TimeoutException):
        traceback.print_exc()
    salvar_screenshot_erro(driver, "teste_login")

finally:
    driver.quit()
    if not sucesso:
        sys.exit(1)
