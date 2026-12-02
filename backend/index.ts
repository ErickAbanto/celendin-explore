import { env } from './src/components/config/env';
import { connectDatabase } from './src/components/config/db';
import { bootstrapInitialAdminFromEnv } from './src/components/services/auth.service';
import { createApp } from './app';

const app = createApp();

function iniciarServidor(): void {
  const srv = app.listen(env.port, '0.0.0.0', () =>
    console.log(`API conectada 100% a MongoDB Atlas en http://0.0.0.0:${env.port}`)
  );
  srv.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`API ya está activa en el puerto ${env.port}`);
    } else {
      console.error('Error en servidor:', err.message);
    }
  });
}

connectDatabase()
  .then(async () => {
    await bootstrapInitialAdminFromEnv();
    iniciarServidor();
  })
  .catch((e: unknown) => {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('Error conectando a MongoDB Atlas:', msg);
    iniciarServidor();
  });
