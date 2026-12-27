# Celendín Explore

Aplicación móvil turística de la provincia de Celendín (Cajamarca, Perú) desarrollada con **Expo / React Native** (frontend), **Node.js / Express / TypeScript / MongoDB Atlas** (backend) y tipos compartidos en `shared/`.

- **Titular y desarrollador (código y diseño):** Erick Alexander Atalaya Abanto  
- **Contacto y soporte:** `aeriatab@gmail.com`

> **Nota sobre contenido visual:** El código fuente y el diseño de la interfaz pertenecen a Erick Alexander Atalaya Abanto. Las fotografías referenciales de lugares y comercios provienen de fuentes públicas de internet y pertenecen a sus respectivos autores.

---

## Estructura del repositorio

```text
EXPLORE -CELENDIN/
├── frontend/          # App móvil Expo / React Native (Android, iOS, Web)
├── backend/           # API REST Express + MongoDB Atlas + Seguridad Admin
├── shared/            # Tipos e interfaces DTO compartidas (@shared/types)
├── docs/              # Documentación técnica interna
├── start-all.js       # Arranque conjunto de backend y frontend en desarrollo
├── render.yaml        # Configuración de despliegue en Render
└── package.json       # Scripts del monorepo
```

## Documentación interna

- [Arquitectura y Módulos](docs/ARQUITECTURA.md): estructura de carpetas, flujo de APIs, clima por GPS, mapas `<iframe>` y favoritos por dispositivo.
- [Seguridad y Publicación en Play Store](docs/SEGURIDAD_Y_PLAY_STORE.md): capas de seguridad del panel administrador, recuperación por correo, política de privacidad pública y lista de verificación para Google Play Console.

## Comandos principales

### Desarrollo local
```powershell
# Backend (puerto 3000)
cd backend
npm run dev

# Frontend (Expo)
cd frontend
npx expo start
```

### Verificación antes de subir cambios
```powershell
# Frontend (TypeScript)
cd frontend
npx tsc --noEmit

# Backend (compilación + pruebas de seguridad)
cd backend
npm run build
npm run test:security
```

### Compilación para Google Play Store (`.aab`)
```powershell
cd frontend
$env:NODE_OPTIONS="--dns-result-order=ipv4first"
npx eas-cli@latest build -p android --profile production
```
