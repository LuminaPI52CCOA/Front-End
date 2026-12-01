import { z } from 'zod';

export function avaliarRegrasSenha(novaSenha = '', senhaAtual = '', confirmacaoSenha = '') {
  const senha = String(novaSenha || '');
  const atual = String(senhaAtual || '');
  const confirmacao = String(confirmacaoSenha || '');

  const regras = [
    {
      id: 'tamanho',
      rotulo: 'Mínimo de 8 caracteres',
      cumprida: senha.length >= 8,
    },
    {
      id: 'maiuscula',
      rotulo: 'Pelo menos uma letra maiúscula (A–Z)',
      cumprida: /[A-Z]/.test(senha),
    },
    {
      id: 'minuscula',
      rotulo: 'Pelo menos uma letra minúscula (a–z)',
      cumprida: /[a-z]/.test(senha),
    },
    {
      id: 'numero',
      rotulo: 'Pelo menos um número (0–9)',
      cumprida: /\d/.test(senha),
    },
    {
      id: 'especial',
      rotulo: 'Pelo menos um caractere especial (!@#$%...)',
      cumprida: /[^A-Za-z0-9\s]/.test(senha),
    },
    {
      id: 'diferente',
      rotulo: 'Diferente da senha provisória',
      cumprida: Boolean(senha) && (!atual || senha !== atual),
    },
    {
      id: 'confirmacao',
      rotulo: 'Confirmação igual à nova senha',
      cumprida: Boolean(senha) && senha === confirmacao,
    },
  ];

  const pontosBase = regras.slice(0, 5).filter((r) => r.cumprida).length;
  let nivel = 'vazio';
  let rotuloForca = 'Digite a nova senha';
  let percentual = 0;

  if (senha.length > 0) {
    percentual = Math.round((pontosBase / 5) * 100);
    if (pontosBase <= 2) {
      nivel = 'fraca';
      rotuloForca = 'Fraca';
    } else if (pontosBase <= 4) {
      nivel = 'media';
      rotuloForca = 'Média';
    } else if (senha.length >= 12) {
      nivel = 'excelente';
      rotuloForca = 'Forte';
    } else {
      nivel = 'forte';
      rotuloForca = 'Segura';
    }
  }

  return {
    regras,
    nivel,
    rotuloForca,
    percentual,
  };
}

export const redefinirSenhaSchema = z
  .object({
    senhaAtual: z
      .string()
      .min(1, 'Informe a senha provisória recebida por e-mail'),
    novaSenha: z
      .string()
      .min(8, 'A nova senha deve ter no mínimo 8 caracteres')
      .refine((v) => /[A-Z]/.test(v), 'Inclua pelo menos uma letra maiúscula')
      .refine((v) => /[a-z]/.test(v), 'Inclua pelo menos uma letra minúscula')
      .refine((v) => /\d/.test(v), 'Inclua pelo menos um número')
      .refine((v) => /[^A-Za-z0-9\s]/.test(v), 'Inclua pelo menos um caractere especial'),
    confirmacaoSenha: z
      .string()
      .min(1, 'Confirme a nova senha'),
  })
  .superRefine((dados, ctx) => {
    if (dados.novaSenha && dados.senhaAtual && dados.novaSenha === dados.senhaAtual) {
      ctx.addIssue({
        code: 'custom',
        path: ['novaSenha'],
        message: 'A nova senha deve ser diferente da senha provisória',
      });
    }

    if (dados.confirmacaoSenha && dados.novaSenha !== dados.confirmacaoSenha) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmacaoSenha'],
        message: 'As senhas informadas não coincidem',
      });
    }
  });
