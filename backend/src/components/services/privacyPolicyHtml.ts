export function renderPrivacyPolicyHtml(): string {
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Política de Privacidad — Celendín Explore</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 760px; margin: 0 auto; padding: 28px 20px; color: #111827; line-height: 1.6; background: #F9FAFB; }
    h1 { color: #0F5C41; margin-bottom: 4px; }
    h2 { color: #0F5C41; font-size: 1.08rem; margin-top: 22px; }
    .meta { color: #4B5563; font-size: 0.92rem; margin-bottom: 20px; }
    footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #E5E7EB; color: #6B7280; font-size: 0.9rem; }
  </style>
</head>
<body>
  <h1>Política de Privacidad — Celendín Explore</h1>
  <p class="meta">Titular / Desarrollador: <strong>Erick Alexander Atalaya Abanto</strong> · Contacto: <a href="mailto:aeriatab@gmail.com">aeriatab@gmail.com</a></p>

  <h2>1. Datos que recopilamos y su uso</h2>
  <p>Celendín Explore es una guía turística informativa de la provincia de Celendín, Cajamarca, Perú. Para ofrecer funciones personalizadas por dispositivo:</p>
  <ul>
    <li><strong>Identificador técnico local (deviceId):</strong> se genera en el dispositivo para guardar tus lugares favoritos y preferencias sin requerir registro de cuenta.</li>
    <li><strong>Ubicación (GPS aproximada o precisa):</strong> se solicita únicamente con tu permiso explícito para mostrar el clima local en tiempo real, calcular distancias y orientarte en mapas.</li>
    <li><strong>Notificaciones:</strong> solo se envían avisos locales si activas el permiso en tu teléfono.</li>
    <li><strong>Reseñas voluntarias:</strong> si publicas un comentario o calificación sobre un lugar o comercio, el nombre ingresado es opcional y público dentro de la guía.</li>
  </ul>

  <h2>2. Sin venta ni compartición con terceros publicitarios</h2>
  <p>No vendemos datos personales, no mostramos publicidad de terceros y no realizamos seguimiento publicitario entre aplicaciones.</p>

  <h2>3. Imágenes de terceros y derechos de autor</h2>
  <p>El código fuente y el diseño de la aplicación pertenecen a Erick Alexander Atalaya Abanto. Las fotografías e imágenes referenciales de atractivos y comercios provienen de fuentes públicas de internet y pertenecen a sus respectivos autores, utilizándose con fines informativos de orientación turística. Para solicitudes de atribución o retiro inmediato, escríbenos a <a href="mailto:aeriatab@gmail.com">aeriatab@gmail.com</a>.</p>

  <h2>4. Control y eliminación</h2>
  <p>Puedes revocar los permisos de ubicación y notificaciones desde la configuración de tu dispositivo en cualquier momento, o solicitar la eliminación de reseñas escribiendo a <a href="mailto:aeriatab@gmail.com">aeriatab@gmail.com</a>.</p>

  <footer>© ${year} Erick Alexander Atalaya Abanto · Todos los derechos reservados (código y diseño de la aplicación).</footer>
</body>
</html>`;
}
