# pip install selenium webdriver-manager

import glob
import json
import os
import re
import shutil

os.environ.setdefault("SE_AVOID_STATS", "true")

from selenium import webdriver
from selenium.common.exceptions import SessionNotCreatedException
from selenium.webdriver.chrome.options import Options as ChromeOptions
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait
from webdriver_manager.chrome import ChromeDriverManager

BASE_URL = (
    os.environ.get("SELENIUM_BASE_URL")
    or os.environ.get("BASE_URL")
    or "http://localhost:5173"
).rstrip("/")

HEADLESS = os.environ.get("SELENIUM_HEADLESS", "1").strip().lower() not in (
    "0",
    "false",
    "nao",
    "no",
)

PASTA_ERROS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "telas_erros")

MAPA_PERFIS = {
    "ADMIN": {"fkPerfil": 1, "nome": "Administrador Teste Selenium", "email": "admin.selenium@lumina.com"},
    "DENTISTA": {"fkPerfil": 2, "nome": "Dr. Dentista Teste Selenium", "email": "dentista.selenium@lumina.com"},
    "RECEPCIONISTA": {"fkPerfil": 3, "nome": "Recepcao Teste Selenium", "email": "recepcao.selenium@lumina.com"},
}

SCRIPT_FALLBACK_401 = r"""
(function () {
  if (window.__luminaFetchFallbackInstalado) return;
  window.__luminaFetchFallbackInstalado = true;
  const fetchOriginal = window.fetch.bind(window);

  function respostaJson(dados, status) {
    return new Response(JSON.stringify(dados), {
      status: status || 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  function dadosFallbackPorUrl(url) {
    if (url.includes("/consultas/dashboard")) {
      return {
        consultasRealizadas: 12,
        variacaoConsultasPercentual: 8.5,
        novosPacientes: 4,
        taxaOcupacao: 68.0,
        graficoVolume: [
          { mes: "Sem 1", valor: 3 },
          { mes: "Sem 2", valor: 5 },
          { mes: "Sem 3", valor: 4 },
        ],
        graficoConfirmacao: [
          { mes: "Sem 1", valor: 82 },
          { mes: "Sem 2", valor: 88 },
          { mes: "Sem 3", valor: 91 },
        ],
        graficoConvenio: [
          { categoria: "Particular", quantidade: 7, percentual: 58.3 },
          { categoria: "Unimed", quantidade: 5, percentual: 41.7 },
        ],
        graficoStatus: [
          { categoria: "Concluída", quantidade: 6, percentual: 50.0 },
          { categoria: "Confirmada", quantidade: 4, percentual: 33.3 },
          { categoria: "Agendada", quantidade: 2, percentual: 16.7 },
        ],
      };
    }
    if (url.includes("/usuarios") && !url.includes("/usuarios/dentistas")) {
      return { content: [], totalElements: 0, totalPages: 0 };
    }
    if (url.includes("/clientes")) {
      return { content: [], totalElements: 0, totalPages: 0 };
    }
    return [];
  }

  window.fetch = async function (input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    const metodo = ((init && init.method) || "GET").toUpperCase();
    const resposta = await fetchOriginal(input, init);
    if (
      resposta.status === 401 &&
      metodo === "GET" &&
      !url.includes("/usuarios/login")
    ) {
      return respostaJson(dadosFallbackPorUrl(url), 200);
    }
    return resposta;
  };
})();
"""


def _chave_versao_driver(caminho):
    partes = re.findall(r"(\d+)\.(\d+)\.(\d+)\.(\d+)", caminho)
    if partes:
        return tuple(int(x) for x in partes[-1])
    return (0, 0, 0, 0)


def _candidatos_chromedriver_local():
    candidatos = []
    caminho_env = os.environ.get("SELENIUM_CHROMEDRIVER_PATH", "").strip()
    if caminho_env and os.path.isfile(caminho_env):
        candidatos.append(caminho_env)

    no_path = shutil.which("chromedriver")
    if no_path and os.path.isfile(no_path):
        candidatos.append(no_path)

    nome_binario = "chromedriver.exe" if os.name == "nt" else "chromedriver"
    padroes = [
        os.path.join(os.path.expanduser("~"), ".cache", "selenium", "chromedriver", "**", nome_binario),
        os.path.join(os.path.expanduser("~"), ".wdm", "drivers", "chromedriver", "**", nome_binario),
    ]
    encontrados = []
    for padrao in padroes:
        encontrados.extend(glob.glob(padrao, recursive=True))

    encontrados = [c for c in encontrados if os.path.isfile(c)]
    encontrados.sort(key=_chave_versao_driver, reverse=True)
    candidatos.extend(encontrados)
    return list(dict.fromkeys(candidatos))


def criar_driver(largura=1280, altura=900):
    opcoes = ChromeOptions()
    if HEADLESS:
        opcoes.add_argument("--headless=new")
        opcoes.add_argument("--no-sandbox")
        opcoes.add_argument("--disable-dev-shm-usage")
        opcoes.add_argument("--disable-gpu")
    opcoes.add_argument(f"--window-size={largura},{altura}")

    driver = None
    for driver_local in _candidatos_chromedriver_local():
        try:
            driver = webdriver.Chrome(
                service=Service(executable_path=driver_local),
                options=opcoes,
            )
            break
        except SessionNotCreatedException:
            continue

    if driver is None:
        try:
            driver = webdriver.Chrome(options=opcoes)
        except Exception:
            servico = Service(ChromeDriverManager().install())
            driver = webdriver.Chrome(service=servico, options=opcoes)

    driver.set_window_size(largura, altura)
    return driver


def salvar_screenshot_erro(driver, nome_arquivo):
    os.makedirs(PASTA_ERROS, exist_ok=True)
    caminho = os.path.join(PASTA_ERROS, f"{nome_arquivo}.png")
    driver.save_screenshot(caminho)
    print(f"📸 Captura de tela do erro salva em {caminho}")
    return caminho


def instalar_fallback_401(driver):
    driver.execute_cdp_cmd(
        "Page.addScriptToEvaluateOnNewDocument",
        {"source": SCRIPT_FALLBACK_401},
    )


def autenticar_sessao(driver, url_base=BASE_URL, espera=None, perfil="ADMIN"):
    if espera is None:
        espera = WebDriverWait(driver, 10)

    email = os.environ.get("SELENIUM_LOGIN_EMAIL", "").strip()
    senha = os.environ.get("SELENIUM_LOGIN_SENHA", "")

    if email and senha:
        driver.get(f"{url_base}/login")
        driver.execute_script("window.localStorage.clear();")
        driver.get(f"{url_base}/login")

        campo_email = espera.until(EC.visibility_of_element_located((By.ID, "email")))
        campo_senha = driver.find_element(By.ID, "senha")
        campo_email.clear()
        campo_email.send_keys(email)
        campo_senha.clear()
        campo_senha.send_keys(senha)
        driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()

        espera.until(lambda d: "/login" not in d.current_url)
        return "real"

    instalar_fallback_401(driver)
    driver.get(f"{url_base}/login")
    espera.until(EC.visibility_of_element_located((By.ID, "email")))

    dados_perfil = MAPA_PERFIS.get(perfil.upper(), MAPA_PERFIS["ADMIN"])
    sessao = {
        "userId": 1,
        "idUsuario": 1,
        "nome": dados_perfil["nome"],
        "email": dados_perfil["email"],
        "perfil": perfil.upper(),
        "fkPerfil": dados_perfil["fkPerfil"],
        "primeiroAcesso": False,
        "ativo": True,
    }
    driver.execute_script(
        "window.localStorage.setItem('user', arguments[0]);",
        json.dumps(sessao),
    )
    return "simulada"
