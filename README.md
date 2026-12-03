# PROJECT 75 — Instalación en iPhone

Strength · Discipline · Performance

La app es una PWA: una aplicación web que se instala en la pantalla de inicio, se abre como app independiente, funciona sin internet y guarda todo en tu teléfono (IndexedDB). No usa servidor, cuenta, suscripción ni IA.

## Archivos (todos en la misma carpeta, sin subcarpetas)

| Archivo | Función |
|---|---|
| `index.html` | Página principal |
| `styles.css` | Diseño |
| `data.js` | Rutina, tipos de semana, hábitos, frases (incluye estoicas), preguntas, metas, marcas históricas y sesión del 1 de diciembre |
| `db.js` | Almacenamiento persistente (IndexedDB) |
| `logic.js` | Calendario, ciclos, progresión, porcentajes, récords |
| `charts.js` | Gráficas (SVG, sin librerías) |
| `app.js` | Interfaz, temporizadores, respaldos |
| `sw.js` | Service worker (funcionamiento offline) |
| `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | Instalación e ícono |

## Por qué se necesita HTTPS (solo una vez)

iOS solo activa el service worker (el modo sin conexión) si la app se abre desde una dirección **HTTPS**. Hay que publicar la carpeta en un alojamiento estático gratuito **una sola vez** para instalarla. Después, la app funciona sin internet y tus datos **nunca** salen del teléfono: el alojamiento solo entrega los archivos de la app, no tus registros.

## Opción A — GitHub Pages (gratis, se puede hacer desde el iPhone)

1. Descomprime `project75.zip` en la app **Archivos** (toca el zip).
2. En Safari, crea una cuenta en github.com (si no tienes).
3. Toca **+ → New repository**. Nombre: `project70`. Público. **Create repository**.
4. Toca **uploading an existing file** (o *Add file → Upload files*), selecciona **todos** los archivos de la carpeta descomprimida y toca **Commit changes**.
5. Ve a **Settings → Pages**. En *Branch* elige `main` y carpeta `/ (root)`. **Save**.
6. Espera 1-2 minutos. Tu dirección será: `https://TU-USUARIO.github.io/project70/`

> El repositorio público solo contiene el código de la app, no tus datos.

## Opción B — Netlify Drop (desde una computadora)

1. Abre https://app.netlify.com/drop
2. Arrastra la carpeta descomprimida.
3. Copia la dirección `https://….netlify.app` que te da.

(Cloudflare Pages o cualquier hosting estático con HTTPS también funciona.)

## Instalar en el iPhone

1. Abre la dirección HTTPS en **Safari**.
2. Espera a que cargue por completo (unos segundos, para que se guarde en caché).
3. Toca **Compartir** (cuadro con flecha) → **Agregar a pantalla de inicio** → **Agregar**.
4. Abre **PROJECT 75 desde el ícono**. Usa siempre el ícono, no Safari.
5. Prueba el modo sin conexión: activa el modo avión y abre la app. Debe funcionar igual.
6. Ve a **Ajustes (engrane) → Exportar respaldo** y guarda el primer respaldo en Archivos/iCloud.

## Limitaciones de iOS (y cómo las resuelve la app)

- **Los datos de la app instalada están separados de Safari.** Lo que registres en Safari no aparece en el ícono, y viceversa. Usa solo el ícono.
- **Borrar el ícono de la pantalla de inicio borra todos los datos.** Exporta un respaldo antes.
- **Almacenamiento:** Safari puede borrar datos de sitios que no visitas en 7 días, pero las apps agregadas a la pantalla de inicio quedan fuera de esa regla mientras las sigas usando. La app pide almacenamiento persistente (iOS puede concederlo o no; verlo en Ajustes → Almacenamiento). Aun así, **exporta un respaldo JSON cada semana**: el inicio te avisa si pasan más de 7 días.
- **Temporizadores en segundo plano:** iOS suspende la app si cambias de app o bloqueas la pantalla. Los temporizadores usan marcas de tiempo: al volver, muestran el tiempo correcto. El sonido solo suena con la app abierta; iOS no permite vibración ni notificaciones locales sin servidor. Si tu iOS lo permite, la pantalla se mantiene encendida durante el entrenamiento.
- **Sonido:** depende del interruptor de silencio del iPhone y se activa después del primer toque en la app.
- **Exportar:** en iPhone se abre la hoja de Compartir. Elige **Guardar en Archivos**. El CSV se abre en Excel o Numbers.

## Actualizar la app en el futuro

Sube los archivos nuevos al mismo sitio (y cambia la versión en `sw.js`). Abre la app con conexión, ciérrala y vuelve a abrirla. Tus datos se conservan porque viven en el teléfono, no en los archivos.

## Ciclos y tipos de semana

- Ciclo 1 (retorno): Readaptación → Recuperación → Hipertrofia → Consolidación.
- Ciclos siguientes (por defecto): Hipertrofia → Consolidación → Fuerza → Descarga. Se cambia en Ajustes → Ciclos.
- Fuerza: básicos a 5-8 repeticiones con descansos de 150-180 s; aislamientos sin cambios.
- Descarga: la mitad de las series, cargas 10-20% más ligeras, RIR 4.
- Al abrir cada entrenamiento aparece el **objetivo de la sesión**.

## Uso rápido

El manual completo está dentro de la app: menú ☰ → Manual de usuario.


- **Inicio:** fecha, semana del programa, entrenamiento del día, peso, progreso a 70 kg, cumplimiento, creatina (toca para marcar), energía, sueño, racha y próximo entrenamiento.
- **Entrenar:** objetivo de la sesión, versión **en casa**, registro por serie (peso, reps y RIR), resultados anteriores al lado, **Copiar cargas**, sugerencias de incremento (nunca cambia tus pesos sola), descanso automático, cronómetro, cardio con temporizador de rounds o de Air Bike, sustituir u omitir ejercicios, **Modo enfoque**.
- **Calendario:** estado de cada día; toca una fecha para ver o editar sus registros y marcarla como completada.
- **Hábitos:** checklist con ✓ y N/A, notas de comidas (✎) y comidas extra, preentreno, energía, sueño, dolor, peso y notas. Puedes moverte entre días para editar fechas anteriores.
- **Progreso:** resumen semanal y mensual, metas, gráficas, historial por ejercicio y récords (separados de las marcas históricas).
- **Ajustes:** unidades, peso de barra (pendiente: confírmalo aquí), descansos, hábitos, rutina por versiones, ciclos, metas y respaldos.
