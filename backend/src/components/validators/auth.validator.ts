import { z } from 'zod';

const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,128}$/;

export const strongPasswordSchema = z
  .string()
  .min(12, 'La contraseña debe tener al menos 12 caracteres.')
  .max(128, 'La contraseña excede el máximo permitido.')
  .regex(
    STRONG_PASSWORD_REGEX,
    'La contraseña debe incluir mayúsculas, minúsculas, números y símbolos.'
  );

const emailFieldSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Ingresa un correo electrónico válido.')
  .max(120);

export const loginSchema = z
  .object({
    email: emailFieldSchema,
    password: z
      .string()
      .min(1, 'Ingresa tu contraseña.')
      .max(128),
    rememberMe: z.boolean().optional(),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Ingresa tu contraseña actual.')
      .max(128),
    newPassword: strongPasswordSchema,
  })
  .strict()
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'La nueva contraseña debe ser diferente a la actual.',
    path: ['newPassword'],
  });

export const bootstrapAdminSchema = z
  .object({
    email: emailFieldSchema,
    password: strongPasswordSchema,
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: emailFieldSchema,
  })
  .strict();

export const verifyResetCodeSchema = z
  .object({
    email: emailFieldSchema,
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'El código de verificación debe tener 6 dígitos.'),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    email: emailFieldSchema,
    resetToken: z
      .string()
      .trim()
      .min(32, 'Token de recuperación inválido.')
      .max(1024),
    newPassword: strongPasswordSchema,
  })
  .strict();
