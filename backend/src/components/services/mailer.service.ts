import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { HttpError } from '../utils/httpError';

type MailInterceptor = (payload: {
  to: string;
  code: string;
}) => void | Promise<void>;

let testMailInterceptor: MailInterceptor | null = null;

export function setTestMailInterceptor(
  interceptor: MailInterceptor | null
): void {
  testMailInterceptor = interceptor;
}

function buildRecoveryHtml(code: string): string {
  return `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;background:#ffffff">
      <div style="background:#0F5C41;color:#ffffff;padding:14px 18px;border-radius:12px;font-weight:800;font-size:16px">
        Celendín Explore · Seguridad Administrativa
      </div>
      <p style="color:#111827;font-size:14px;line-height:1.5;margin-top:18px">
        Has solicitado recuperar la contraseña del <strong>Panel de Administrador</strong>.
        Introduce el siguiente código de verificación de 6 dígitos en la aplicación:
      </p>
      <div style="text-align:center;margin:22px 0">
        <span style="display:inline-block;background:#ECFDF5;border:2px solid #0F5C41;color:#0F5C41;font-size:28px;font-weight:900;letter-spacing:8px;padding:12px 24px;border-radius:12px">
          ${code}
        </span>
      </div>
      <p style="color:#6B7280;font-size:12.5px;line-height:1.5">
        Este código vence en <strong>10 minutos</strong> y solo permite hasta 5 intentos.
        Si no realizaste esta solicitud, ignora este mensaje; tu cuenta sigue protegida.
      </p>
    </div>
  `;
}

export async function sendAdminRecoveryCodeEmail(
  toEmail: string,
  code: string
): Promise<void> {
  if (testMailInterceptor) {
    await testMailInterceptor({ to: toEmail, code });
    return;
  }

  const subject = `Código de recuperación (${code}) · Celendín Explore`;
  const text = `Tu código de recuperación para Celendín Explore es: ${code}. Vence en 10 minutos.`;
  const html = buildRecoveryHtml(code);

  // 1. Brevo API HTTPS (compatible con Render Free Tier sin bloqueo de puertos SMTP)
  if (env.brevoApiKey) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': env.brevoApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'Celendín Explore', email: env.smtpFrom },
        to: [{ email: toEmail }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });
    if (!res.ok) {
      throw new HttpError(
        502,
        'No se pudo enviar el correo de recuperación mediante Brevo.'
      );
    }
    return;
  }

  // 2. Resend API HTTPS (compatible con Render Free Tier)
  if (env.resendApiKey) {
    const fromAddr = env.smtpFrom.includes('@gmail.com')
      ? 'Celendín Explore <onboarding@resend.dev>'
      : `Celendín Explore <${env.smtpFrom}>`;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddr,
        to: [toEmail],
        subject,
        html,
        text,
      }),
    });
    if (!res.ok) {
      throw new HttpError(
        502,
        'No se pudo enviar el correo de recuperación mediante Resend.'
      );
    }
    return;
  }

  // 3. Nodemailer SMTP (Gmail con Contraseña de Aplicación de Google)
  if (env.smtpUser && env.smtpPass) {
    const transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });

    await transporter.sendMail({
      from: `"Celendín Explore" <${env.smtpFrom}>`,
      to: toEmail,
      subject,
      text,
      html,
    });
    return;
  }

  if (!env.isProduction) {
    console.warn(
      `[DEV-RECOVERY] Configura SMTP_PASS (Gmail App Password) en backend/.env para envío real por correo. Código generado para ${toEmail}: ${code}`
    );
    return;
  }

  throw new HttpError(
    503,
    'El servicio de correo aún no está configurado en el servidor (configura SMTP_PASS, BREVO_API_KEY o RESEND_API_KEY).'
  );
}
