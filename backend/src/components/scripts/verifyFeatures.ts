import assert from 'node:assert/strict';
import {
  sanitizeDirectoryUpdate,
  validateAndSanitizeDirectoryCreate,
} from '../validators/directory.validator';
import { renderPrivacyPolicyHtml } from '../services/privacyPolicyHtml';
import { verifyAdminSessionDetailed } from '../services/adminSession.service';
import { requestPasswordRecoveryCode } from '../services/passwordRecovery.service';

async function main(): Promise<void> {
  // 1. Validar campos de monetización en Directorio (esDestacado + etiquetaPromo)
  const created = validateAndSanitizeDirectoryCreate({
    nombre: 'Hotel Celendín Plaza',
    categoria: 'Hoteles',
    especialidad: 'Hospedaje céntrico con desayuno',
    direccion: 'Jr. Dos de Mayo 120',
    esDestacado: true,
    etiquetaPromo: 'Recomendado',
  });
  assert.equal(created.error, undefined);
  assert.equal(created.data?.esDestacado, true);
  assert.equal(created.data?.etiquetaPromo, 'Recomendado');

  const updated = sanitizeDirectoryUpdate({
    esDestacado: false,
    etiquetaPromo: '',
  });
  assert.equal(updated.esDestacado, false);
  assert.equal(updated.etiquetaPromo, '');

  // 2. Validar Política de Privacidad pública (/privacy)
  const html = renderPrivacyPolicyHtml();
  assert.ok(html.includes('Erick Alexander Atalaya Abanto'));
  assert.ok(html.includes('aeriatab@gmail.com'));
  assert.ok(html.includes(String(new Date().getFullYear())));
  assert.ok(html.includes('Imágenes de terceros'));

  // 3. Validar mensajes universales sin fuga de información
  const missingSession = await verifyAdminSessionDetailed(undefined);
  assert.equal(missingSession.ok, false);
  if (!missingSession.ok) {
    assert.equal(missingSession.error, 'Sesión no válida o expirada.');
  }

  let recoveryMsg = '';
  try {
    await requestPasswordRecoveryCode('intruso@ejemplo.com');
  } catch (err) {
    recoveryMsg = err instanceof Error ? err.message : String(err);
  }
  assert.equal(recoveryMsg, 'No se pudo procesar la solicitud.');

  console.log('ALL_FEATURE_TESTS_PASSED');
}

main().catch((err) => {
  console.error('FEATURE_TEST_FAILED:', err);
  process.exit(1);
});
