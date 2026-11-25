import { z } from 'zod';

export const dentistaEdicaoSchema = z.object({
  nomeCompleto: z
    .string()
    .trim()
    .min(1, 'Nome completo é obrigatório')
    .min(3, 'Nome completo deve ter pelo menos 3 caracteres'),
  email: z
    .string()
    .trim()
    .min(1, 'E-mail é obrigatório')
    .refine(
      (val) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val.trim()),
      'Formato de e-mail inválido',
    ),
  cro: z
    .string()
    .trim()
    .min(4, 'CRO é obrigatório para dentistas')
    .refine((val) => !/^n\/?a$/i.test(val.trim()), 'Informe um CRO válido'),
});
