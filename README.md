# GODS: Rise of Civilization — v0.2.0 (Pages deployment fix)

Prototipo HTML5 de simulación divina 3D. Phaser 3 administra la escena y la interfaz; Three.js representa el mundo 3D.

## Ejecutar localmente

Requisitos: Node.js 22 y npm.

```bash
npm install
npm test
npm run dev
```

## Publicar correctamente en GitHub Pages

**No publiques el código fuente directamente desde la raíz del repositorio ni desde `/src`.** Phaser y Three.js se importan como paquetes npm y Vite debe compilarlos antes de que el navegador pueda ejecutarlos.

Este proyecto incluye `.github/workflows/deploy.yml`, que automatiza la publicación:

1. Sube el contenido completo de esta carpeta a la rama `main` de tu repositorio GitHub (incluida la carpeta `.github`).
2. En GitHub abre **Settings → Pages**.
3. En **Build and deployment → Source**, selecciona **GitHub Actions**.
4. Haz un `push` a `main` o ejecuta manualmente el workflow **Deploy GODS to GitHub Pages** desde **Actions**.
5. Espera a que los trabajos `build` y `deploy` terminen correctamente. Abre la URL que entrega el workflow.

El workflow ejecuta `npm install`, `npm test`, `npm run build` y publica únicamente `dist/`. La configuración `base: './'` de Vite genera referencias relativas, compatibles con sitios de proyecto como `https://USUARIO.github.io/REPOSITORIO/`.

## Compilación manual

```bash
npm install
npm test
npm run build
```

Publica **el contenido de `dist/`**, no el `index.html` de la raíz del código fuente.

## Controles
- Arrastrar con un dedo: rotar cámara.
- Dos dedos: zoom.
- Rueda: zoom.
- WASD o flechas: desplazar cámara.
- Tocar/clicar un habitante: inspeccionarlo.
- Panel divino: Bendición, Crear alimentos o Lluvia divina.
- Velocidades: pausa, normal, rápida y muy rápida.

## Sistemas v0.2.0
- Parcelas agrícolas con crecimiento por etapas y cosecha automática.
- Profesiones: agricultor, recolector, constructor, pastora y exploradora.
- Descendientes, relaciones parentales, edad y etapas de vida.
- Domesticación de animales y corral visible.
- Guardado compatible con partidas anteriores.
- Pruebas automatizadas de simulación.

## Estado de verificación
Las 13 pruebas de simulación pasan con Node.js 22.16.0. La instalación de dependencias en el entorno de trabajo agotó el tiempo disponible; por tanto, el bundle de producción y el renderizado WebGL todavía no están verificados localmente. El workflow de GitHub ejecutará esas comprobaciones al publicarse.
