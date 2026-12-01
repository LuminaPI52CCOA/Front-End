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
espera = WebDriverWait(driver, 8)
sucesso = False

try:
    print("Iniciando testes da página de Equipe (novo local do Cadastro de Usuários)...")

    autenticar_sessao(driver, BASE_URL, espera, perfil="ADMIN")
    driver.get(f"{BASE_URL}/equipe")

    # 1. Verificar carregamento da página Gestão de Usuários
    titulo = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//h1[contains(., 'Gestão de Usuários')]"))
    )
    assert titulo.is_displayed(), "Título 'Gestão de Usuários' não encontrado em /equipe."

    campo_busca = driver.find_element(
        By.CSS_SELECTOR, "input[aria-label='Buscar usuário por nome, e-mail ou CPF']"
    )
    filtro_perfil = driver.find_element(
        By.CSS_SELECTOR, "select[aria-label='Filtrar por perfil']"
    )
    filtro_status = driver.find_element(
        By.CSS_SELECTOR, "select[aria-label='Filtrar por status']"
    )
    filtro_ordenacao = driver.find_element(
        By.CSS_SELECTOR, "select[aria-label='Ordenar usuários']"
    )
    botao_novo = driver.find_element(
        By.XPATH, "//button[contains(., 'Novo usuário')]"
    )

    assert campo_busca.is_displayed()
    assert filtro_perfil.is_displayed()
    assert filtro_status.is_displayed()
    assert filtro_ordenacao.is_displayed()
    assert botao_novo.is_displayed() and botao_novo.is_enabled()

    # 2. Testar filtros rápidos e botão Limpar filtros
    campo_busca.send_keys("Beatriz")
    Select(filtro_perfil).select_by_visible_text("Dentista")
    botao_limpar = espera.until(
        EC.visibility_of_element_located((By.XPATH, "//button[contains(., 'Limpar filtros')]"))
    )
    botao_limpar.click()
    assert campo_busca.get_attribute("value") == ""

    # 3. Abrir ModalUsuarioForm para cadastro de usuário
    botao_novo.click()
    modal = espera.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "[role='dialog']")))
    titulo_modal = modal.find_element(By.ID, "titulo-modal-usuario")
    assert "Novo Usuário" in titulo_modal.text, "Título do modal deveria ser 'Novo Usuário'."

    assert "senha provisória" in modal.text.lower(), (
        "Aviso de senha provisória por e-mail não exibido no modal."
    )

    # 4. Submeter formulário em branco e validar mensagens obrigatórias
    botao_salvar = modal.find_element(By.CSS_SELECTOR, "button[type='submit']")
    botao_salvar.click()

    espera.until(
        lambda d: "Informe o nome completo" in d.find_element(By.CSS_SELECTOR, "[role='dialog']").text
    )
    texto_modal = modal.text
    assert "Informe o nome completo" in texto_modal
    assert "O CPF é obrigatório" in texto_modal
    assert "O e-mail é obrigatório" in texto_modal

    # 5. Selecionar perfil Dentista e validar exigência de CRO
    select_perfil_modal = Select(modal.find_element(By.ID, "perfil-usuario"))
    select_perfil_modal.select_by_visible_text("Dentista")

    input_cro = espera.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[role='dialog'] input[name='cro']"))
    )
    assert input_cro.is_displayed(), "Campo CRO deveria aparecer ao selecionar Dentista."

    botao_salvar.click()
    espera.until(
        lambda d: "CRO é obrigatório para dentistas"
        in d.find_element(By.CSS_SELECTOR, "[role='dialog']").text
    )

    # 6. Validar máscara de CPF e preenchimento dos campos
    input_nome = modal.find_element(By.NAME, "nome")
    input_cpf = modal.find_element(By.NAME, "cpf")
    input_email = modal.find_element(By.NAME, "email")

    input_nome.send_keys("Dra. Beatriz Santos")
    assert input_nome.get_attribute("value") == "Dra. Beatriz Santos"

    input_cpf.send_keys("12345678901")
    cpf_formatado = input_cpf.get_attribute("value")
    assert cpf_formatado == "123.456.789-01", (
        f"Máscara de CPF incorreta. Esperado '123.456.789-01', obtido '{cpf_formatado}'."
    )

    input_email.send_keys("beatriz.santos@lumina.com")
    assert input_email.get_attribute("value") == "beatriz.santos@lumina.com"

    input_cro.send_keys("SP-CD-12345")
    assert input_cro.get_attribute("value") == "SP-CD-12345"

    # 7. Fechar modal via botão Cancelar
    botao_cancelar = modal.find_element(By.XPATH, ".//button[contains(., 'Cancelar')]")
    botao_cancelar.click()
    espera.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, "[role='dialog']")) == 0)

    sucesso = True
    print("\r\n ✅ Testes da página de Equipe (novo cadastro) passaram com sucesso! 💯 \r\n")

except Exception as e:
    print(f"\r\n ❌ Ocorreu um erro nos testes da página de Equipe: {e}")
    if isinstance(e, TimeoutException):
        traceback.print_exc()
    salvar_screenshot_erro(driver, "teste_equipe_cadastro")

finally:
    driver.quit()
    if not sucesso:
        sys.exit(1)
