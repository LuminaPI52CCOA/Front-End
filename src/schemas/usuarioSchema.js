import { z } from 'zod';
import { PERFIL_ID } from '../services/userService';

function cpfTemFormatoValido(valor) {
  const digitos = String(valor || '').replace(/\D/g, '');
  if (digitos.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digitos)) return false;
  return true;
}

function croValido(valor) {
  const texto = String(valor || '').trim();
  if (texto.length < 4) return false;
  if (/^n\/?a$/i.test(texto)) return false;
  return true;
}

export const OPCOES_PERFIL_CADASTRO = [
  { value: String(PERFIL_ID.RECEPCIONISTA), label: 'Recepcionista' },
  { value: String(PERFIL_ID.DENTISTA), label: 'Dentista' },
];

export const novoUsuarioSchema = z
  .object({
    fkPerfil: z
      .string()
      .min(1, 'Selecione o perfil do usuário'),
    nome: z
      .string()
      .trim()
      .min(3, 'Informe o nome completo (mínimo 3 caracteres)'),
    cpf: z
      .string()
      .min(1, 'O CPF é obrigatório')
      .refine(cpfTemFormatoValido, 'Informe um CPF válido com 11 dígitos'),
    email: z
      .string()
      .trim()
      .min(1, 'O e-mail é obrigatório')
      .refine(
        (valor) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor),
        'Formato de e-mail inválido',
      ),
    cro: z.string().optional(),
  })
  .superRefine((dados, ctx) => {
    if (Number(dados.fkPerfil) === PERFIL_ID.DENTISTA && !croValido(dados.cro)) {
      ctx.addIssue({
        code: 'custom',
        path: ['cro'],
        message: 'CRO é obrigatório para dentistas',
      });
    }
  });

export const editarUsuarioSchema = z
  .object({
    fkPerfil: z.union([z.string(), z.number()]),
    nome: z
      .string()
      .trim()
      .min(3, 'Informe o nome completo (mínimo 3 caracteres)'),
    email: z
      .string()
      .trim()
      .min(1, 'O e-mail é obrigatório')
      .refine(
        (valor) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor),
        'Formato de e-mail inválido',
      ),
    cro: z.string().optional(),
  })
  .superRefine((dados, ctx) => {
    if (Number(dados.fkPerfil) === PERFIL_ID.DENTISTA && !croValido(dados.cro)) {
      ctx.addIssue({
        code: 'custom',
        path: ['cro'],
        message: 'CRO é obrigatório para dentistas',
      });
    }
  });
