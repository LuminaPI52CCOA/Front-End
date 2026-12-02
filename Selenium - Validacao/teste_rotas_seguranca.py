import json
import sys
import traceback
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from webdriver_utils import (
    BASE_URL,
    criar_driver,
    instalar_fallback_401,
    salvar_screenshot_erro,
)

driver = criar_driver(1280, 900)
espera = WebDriverWait(driver, 8)
sucesso = False

try:
    print("Iniciando testes de remoção do cadastro público, guards e primeiro acesso...")

    # 1. Rota /cadastro removida deve redirecionar para /login
    driver.get(f"{BASE_URL}/cadastro")
    espera.until(EC.url_contains("/login"))
    assert "/login" in driver.current_url, "Rota /cadastro deveria redirecionar para /login."

    # 2. Rotas protegidas sem sessão devem redirecionar para /login
    driver.execute_script("window.localStorage.clear();")
    for rota in [
        "/dashboard",
        "/equipe",
        "/agenda",
        "/novo-agendamento",
        "/pacientes",
        "/dentistas",
        "/redefinir-senha",
    ]:
        driver.get(f"{BASE_URL}{rota}")
        espera.until(EC.url_contains("/login"))
        assert "/login" in driver.current_url, f"Acesso anônimo a {rota} deveria ir para /login."

    # 3. Usuário autenticado com primeiroAcesso=true fica bloqueado em /redefinir-senha (RN11)
    sessao_provisoria = json.dumps(
        {
            "userId": 99,
            "nome": "Dra. Teste Primeiro Acesso",
            "email": "teste@lumina.com",
            "perfil": "DENTISTA",
            "fkPerfil": 2,
            "primeiroAcesso": True,
        }
    )
    driver.execute_script(
        "window.localStorage.setItem('user', arguments[0]);", sessao_provisoria
    )

    driver.get(f"{BASE_URL}/dashboard")
    espera.until(EC.url_contains("/redefinir-senha"))
    assert "/redefinir-senha" in driver.current_url, (
        "Usuário com primeiroAcesso=true deveria ser redirecionado para /redefinir-senha."
    )

    titulo = espera.until(
        EC.visibility_of_element_located(
            (By.XPATH, "//h1[contains(., 'Defina sua nova senha')]")
        )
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
    assert "Pelo menos uma letra maiúscula" in corpo
    assert "Pelo menos uma letra minúscula" in corpo
    assert "Pelo menos um número" in corpo
    assert "Pelo menos um caractere especial" in corpo
    assert "Diferente da senha provisória" in corpo
    assert "Confirmação igual à nova senha" in corpo

    # 5. Usuário DENTISTA sem primeiroAcesso não deve acessar /equipe (RequireManageUsers -> /dashboard)
    instalar_fallback_401(driver)
    driver.get(f"{BASE_URL}/login")
    driver.execute_script("window.localStorage.clear();")
    driver.get(f"{BASE_URL}/login")
    sessao_dentista = json.dumps(
        {
            "userId": 100,
            "nome": "Dr. Dentista Sem Gestao",
            "email": "dentista@lumina.com",
            "perfil": "DENTISTA",
            "fkPerfil": 2,
            "primeiroAcesso": False,
        }
    )
    driver.execute_script(
        "window.localStorage.setItem('user', arguments[0]);", sessao_dentista
    )
    driver.get(f"{BASE_URL}/equipe")
    espera.until(EC.url_contains("/dashboard"))
    assert "/dashboard" in driver.current_url, (
        "Perfil DENTISTA deveria ser redirecionado de /equipe para /dashboard."
    )

    driver.execute_script("window.localStorage.clear();")
    sucesso = True
    print("\r\n ✅ Testes de segurança de rotas e primeiro acesso passaram com sucesso! 💯 \r\n")

except Exception as e:
    print(f"\r\n ❌ Ocorreu um erro nos testes de segurança de rotas: {e}")
    if isinstance(e, TimeoutException):
        traceback.print_exc()
    salvar_screenshot_erro(driver, "teste_rotas_seguranca")

finally:
    driver.quit()
    if not sucesso:
        sys.exit(1)
