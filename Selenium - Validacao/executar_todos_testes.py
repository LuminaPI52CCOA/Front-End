import os
import subprocess
import sys
import time

PASTA_SUITES = os.path.dirname(os.path.abspath(__file__))

TESTES = [
    "teste_login.py",
    "teste_rotas_seguranca.py",
    "teste_equipe_cadastro.py",
    "teste_agenda.py",
    "teste_novo_agendamento.py",
    "teste_pacientes.py",
    "teste_dentistas.py",
    "teste_dashboard.py",
    "teste_confirmar_consulta.py",
]


def rodar_teste(nome_arquivo):
    caminho = os.path.join(PASTA_SUITES, nome_arquivo)
    print("=" * 60)
    print(f"Executando {nome_arquivo}...")
    print("=" * 60)
    inicio = time.time()
    resultado = subprocess.run([sys.executable, "-u", caminho])
    duracao = time.time() - inicio
    return resultado.returncode == 0, duracao


if __name__ == "__main__":
    resultados = []

    for teste in TESTES:
        passou, duracao = rodar_teste(teste)
        resultados.append((teste, passou, duracao))
        print()

    sucessos = sum(1 for _, passou, _ in resultados if passou)

    print("=" * 60)
    print("Resumo por suíte:")
    for nome, passou, duracao in resultados:
        status = "✅ PASSOU" if passou else "❌ FALHOU"
        print(f"  {status}  {nome} ({duracao:.2f}s)")
    print("-" * 60)
    print(f"Resultado final: {sucessos}/{len(TESTES)} suítes de teste passaram!")
    print("=" * 60)
    sys.exit(0 if sucessos == len(TESTES) else 1)
