import mongoose from 'mongoose';
import { connectDatabase } from '../config/db';
import * as authRepo from '../repositories/auth.repository';
import { hashPassword } from '../utils/password';
import { bootstrapAdminSchema } from '../validators/auth.validator';

async function main(): Promise<void> {
  const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? '';

  const parsed = bootstrapAdminSchema.safeParse({ email, password });
  if (!parsed.success) {
    console.error(
      'Uso: define ADMIN_EMAIL y ADMIN_PASSWORD (mín. 12 caracteres con mayúscula, minúscula, número y símbolo).'
    );
    for (const issue of parsed.error.issues) {
      console.error(`- ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }

  await connectDatabase();

  const existing = await authRepo.findAdminByEmailWithSecret(parsed.data.email);
  const passwordHash = await hashPassword(parsed.data.password);

  if (existing) {
    await authRepo.updateAdminPasswordAndBumpVersion(existing._id, passwordHash);
    await authRepo.revokeAllSessionsForAdmin(existing._id);
    console.log(`Contraseña administrativa actualizada para ${parsed.data.email}.`);
  } else {
    await authRepo.createAdminUser({
      email: parsed.data.email,
      passwordHash,
    });
    console.log(`Cuenta administrativa creada para ${parsed.data.email}.`);
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Error al crear/actualizar administrador:', err);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
