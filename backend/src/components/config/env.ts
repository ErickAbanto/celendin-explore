import path from 'path';
import dns from 'dns';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dns.setServers(['8.8.8.8', '1.1.1.1']);

export type CookieSameSite = 'strict' | 'lax' | 'none';

const AUTHORIZED_OWNER_EMAIL = 'aeriatab@gmail.com';

export interface EnvConfig {
  readonly nodeEnv: string;
  readonly isProduction: boolean;
  readonly port: number;
  readonly mongodbUri: string;
  readonly jsonBodyLimit: string;
  readonly corsOrigins: readonly string[];
  readonly adminCookieName: string;
  readonly sessionTtlMs: number;
  readonly cookieSameSite: CookieSameSite;
  readonly sessionSecret: string;
  readonly adminBootstrapEmail: string;
  readonly adminBootstrapPassword: string;
  readonly adminRecoveryEmail: string;
  readonly smtpHost: string;
  readonly smtpPort: number;
  readonly smtpUser: string;
  readonly smtpPass: string;
  readonly smtpFrom: string;
  readonly resendApiKey: string;
  readonly brevoApiKey: string;
}

const rawPort = Number(process.env.PORT);
const nodeEnv = (process.env.NODE_ENV ?? 'development').trim().toLowerCase();
const isProduction = nodeEnv === 'production';

const rawTtlMinutes = Number(process.env.ADMIN_SESSION_TTL_MINUTES);
const sessionTtlMinutes =
  Number.isFinite(rawTtlMinutes) && rawTtlMinutes >= 5 && rawTtlMinutes <= 1440
    ? rawTtlMinutes
    : 60;

const rawOrigins = (process.env.CORS_ORIGINS ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const defaultDevOrigins = [
  'http://localhost:8081',
  'http://localhost:19006',
  'http://localhost:3000',
  'http://127.0.0.1:8081',
  'http://127.0.0.1:19006',
];
const defaultProdOrigins = ['https://celendin-explore.onrender.com'];

const rawSameSite = (process.env.COOKIE_SAMESITE ?? '').trim().toLowerCase();
const cookieSameSite: CookieSameSite =
  rawSameSite === 'strict' || rawSameSite === 'lax' || rawSameSite === 'none'
    ? rawSameSite
    : isProduction
    ? 'none'
    : 'lax';

const rawSmtpPort = Number(process.env.SMTP_PORT);
const smtpUser = (process.env.SMTP_USER ?? AUTHORIZED_OWNER_EMAIL).trim();

export const env: EnvConfig = {
  nodeEnv,
  isProduction,
  port: Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 3000,
  mongodbUri: process.env.MONGODB_URI ?? '',
  jsonBodyLimit: '5mb',
  corsOrigins:
    rawOrigins.length > 0
      ? rawOrigins
      : isProduction
      ? defaultProdOrigins
      : defaultDevOrigins,
  adminCookieName: 'admin_session',
  sessionTtlMs: sessionTtlMinutes * 60 * 1000,
  cookieSameSite,
  sessionSecret:
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    crypto.randomBytes(32).toString('hex'),
  adminBootstrapEmail: (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase(),
  adminBootstrapPassword: process.env.ADMIN_PASSWORD ?? '',
  adminRecoveryEmail: AUTHORIZED_OWNER_EMAIL,
  smtpHost: (process.env.SMTP_HOST ?? 'smtp.gmail.com').trim(),
  smtpPort: Number.isFinite(rawSmtpPort) && rawSmtpPort > 0 ? rawSmtpPort : 465,
  smtpUser,
  smtpPass: (process.env.SMTP_PASS ?? '').replace(/\s+/g, ''),
  smtpFrom: (process.env.SMTP_FROM ?? smtpUser).trim(),
  resendApiKey: (process.env.RESEND_API_KEY ?? '').trim(),
  brevoApiKey: (process.env.BREVO_API_KEY ?? '').trim(),
};
