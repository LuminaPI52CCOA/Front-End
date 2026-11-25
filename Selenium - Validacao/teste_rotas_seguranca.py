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
import json
import os
import sys

servico = Service(ChromeDriverManager().install())

opcoes_adicionais = ChromeOptions()
# opcoes_adicionais.add_argument('--headless=new')

driver = webdriver.Chrome(service=servico, options=opcoes_adicionais)
driver.set_window_size(1280, 900)

url_base = "http://localhost:5173"
espera = WebDriverWait(driver, 5)

os.makedirs("./telas_erros", exist_ok=True)
sucesso = False

try:
    print("Iniciando testes de remoção do cadastro público, guards e primeiro acesso...")

    # 1. Rota /cadastro removida deve redirecionar para /login
    driver.get(f"{url_base}/cadastro")
    espera.until(EC.url_contains("/login"))
    assert "/login" in driver.current_url, "Rota /cadastro deveria redirecionar para /login."

    # 2. Rotas protegidas sem sessão devem redirecionar para /login
    for rota in ["/dashboard", "/equipe", "/redefinir-senha"]:
        driver.get(f"{url_base}{rota}")
        espera.until(EC.url_contains("/login"))
        assert "/login" in driver.current_url, f"Acesso anônimo a {rota} deveria ir para /login."

    # 3. Usuário autenticado com primeiroAcesso=true fica bloqueado em /redefinir-senha (RN11)
    sessao_provisoria = json.dumps({
        "userId": 99,
        "nome": "Dra. Teste Primeiro Acesso",
        "email": "teste@lumina.com",
        "perfil": "DENTISTA",
        "fkPerfil": 2,
        "primeiroAcesso": True,
    })
    driver.execute_script(f"window.localStorage.setItem('user', '{sessao_provisoria}');")

    driver.get(f"{url_base}/dashboard")
    espera.until(EC.url_contains("/redefinir-senha"))
    assert "/redefinir-senha" in driver.current_url, (
        "Usuário com primeiroAcesso=true deveria ser redirecionado para /redefinir-senha."
    )

    titulo = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//h1[contains(., 'Defina sua nova senha')]"))
    )
    assert titulo.is_displayed()

    # 4. Validar campos e regras RN12 na tela de redefinição de senha
    campo_atual = driver.find_element(By.ID, "senhaAtual")
    campo_nova = driver.find_element(By.ID, "novaSenha")
    campo_conf = driver.find_element(By.ID, "confirmacaoSenha")

    assert campo_atual.is_displayed() and campo_nova.is_displayed() and campo_conf.is_displayed()

    campo_atual.send_keys("Temp@12345")
    campo_nova.send_keys("NovaSenha@2026")
    campo_conf.send_keys("NovaSenha@2026")

    corpo = driver.find_element(By.TAG_NAME, "body").text
    assert "Mínimo de 8 caracteres" in corpo
    assert "Diferente da senha provisória" in corpo

    driver.execute_script("window.localStorage.clear();")
    sucesso = True
    print("\r\n ✅ Testes de segurança de rotas e primeiro acesso passaram com sucesso! 💯 \r\n")

except Exception as e:
    print(f"\r\n ❌ Ocorreu um erro nos testes de segurança de rotas: {e}")
    if isinstance(e, TimeoutException):
        traceback.print_exc()
    driver.save_screenshot("./telas_erros/teste_rotas_seguranca.png")
    print("📸 Captura de tela do erro salva em ./telas_erros/teste_rotas_seguranca.png")

finally:
    driver.quit()
    if not sucesso:
        sys.exit(1)
