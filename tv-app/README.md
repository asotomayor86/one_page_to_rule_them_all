# GameHub para Fire TV y Android TV

Una app mínima que abre `https://gamehub.family/tv/` a pantalla completa. Los
cambios de la web llegan solos; la app solo se recompila si cambia esta carpeta.

- GitHub Actions (`.github/workflows/tv-app.yml`) la compila y la publica como
  *release*. Descarga corta: `gamehub.family/apk`.
- Cada compilación se firma con una clave nueva: para actualizar, desinstala antes
  la versión anterior.

Instalar en Fire TV (con Fire OS): Downloader → `gamehub.family/apk`.
