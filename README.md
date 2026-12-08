# GODS: Rise of Civilization

Simulador de civilización 3D HTML5 desarrollado con Phaser 3, Three.js y Vite.

## Desarrollo

```bash
npm install
npm run dev
```

## Pruebas y compilación

```bash
npm test
npm run build
```

## Publicación

El proyecto utiliza rutas relativas (`base: './'`) para poder publicarse en GitHub Pages desde un repositorio alojado bajo una subruta. El workflow de `.github/workflows/deploy.yml` ejecuta pruebas, compilación y despliegue.

## Versión 0.3.0 — Fundación procedural

- Se incorpora un generador pseudoaleatorio determinista (PRNG) compartido como utilidad.
- La simulación acepta una semilla explícita; si no se proporciona, crea una semilla nueva para la partida.
- Los habitantes iniciales, sus atributos, posiciones, decisiones de movimiento, nacimientos y eventos aleatorios usan el generador de la simulación.
- La semilla y el estado interno del generador se guardan en la partida, por lo que cargar una partida continúa la misma secuencia aleatoria.
- El mundo 3D recibe la semilla de la simulación y usa su propio flujo determinista para terreno elevado, vegetación, rocas, flores y fauna.
- Los guardados antiguos siguen siendo compatibles: si no contienen semilla, se inicializan con una semilla de migración.

Esta versión establece la base para añadir biomas y generación por sectores sin que el terreno cambie arbitrariamente entre sesiones. Todavía no implementa biomas ni chunks.

## v0.4.0 — mundo por sectores y biomas iniciales

- El terreno se divide en una cuadrícula determinista de 3×3 sectores de 24 unidades.
- Cada sector recibe un bioma estable a partir de la semilla de la partida: pradera, bosque, ribera o terreno rocoso.
- Se incorpora un curso de agua como referencia visual para la zona de ribera.
- En dispositivos móviles/táctiles se limita el pixel ratio a 1 y se desactivan las sombras dinámicas para reducir el coste de GPU; escritorio conserva la configuración de calidad anterior.
- Los sectores se describen mediante `src/world/WorldChunks.js`, con pruebas de cobertura y determinismo.

Esta versión implementa sectores estáticos para el área inicial. No es todavía un sistema de streaming infinito ni de carga/descarga dinámica de chunks.


## v0.4.1 — corrección de actualización del río

- Se corrige la animación del agua para utilizar el nuevo objeto `river` del terreno por sectores.
- Se evita acceder al antiguo objeto `water`, que ya no se crea en v0.4.0 y provocaba un error durante la actualización del mundo.
- Se conservan las 18 pruebas automatizadas; el renderizado WebGL y el bundle de producción quedan pendientes de validación en un entorno con dependencias instaladas.


## v0.4.2 — estabilidad de selección y ciclo de vida 3D

- Se eliminan de la lista de selección por raycasting las mallas de habitantes que ya no pertenecen a la población.
- Se guardan las referencias de los listeners de entrada y se retiran al destruir el mundo 3D, evitando acumular eventos al reiniciar la escena.
- La limpieza del canvas ahora comprueba que siga siendo hijo del contenedor antes de retirarlo.
- Esta versión mantiene el alcance de mundo estático 3×3; no incorpora streaming de sectores.


## v0.5.0 — expansión procedural y streaming de sectores

- El terreno ahora se administra mediante sectores identificados por coordenadas globales; el área activa se desplaza con la cámara.
- Escritorio mantiene una ventana activa de 5×5 sectores y dispositivos móviles una ventana de 3×3 para limitar el coste gráfico.
- Los sectores que salen del área activa se retiran de la escena y liberan su geometría y material; los nuevos se generan de forma determinista a partir de la semilla y sus coordenadas.
- La altura del terreno sigue calculándose en coordenadas globales, manteniendo continuidad geométrica entre los bordes de sectores vecinos.
- Se añadieron pruebas para coordenadas negativas, desplazamiento de ventanas y repetibilidad del manifiesto.
- La vegetación y los elementos de la aldea siguen concentrados en el área inicial; su distribución procedural por bioma queda para la siguiente iteración.
