# Di en Di — guía para agentes (Codex, Claude Code…)

Hoja de personaje interactiva de **D&D 2024 (SRD 5.2)** para Android, Windows y navegador, en español e inglés,
con partida compartida por WebSocket con el DM. Repositorio: https://github.com/morgmorguis/DEENEDE (rama `main`).

## Cómo conseguir contexto sin gastar tokens

Este archivo ya tiene lo necesario para empezar. **No leas el repositorio entero ni archivos enteros "por si acaso".**

1. **Para saber dónde tocar: `docs/MAPA.md`** (una línea por archivo: para qué sirve y qué exporta). Busca en él con
   `rg -n "palabra" docs/MAPA.md` antes de abrirlo entero.
2. **Después busca, no leas:** `rg -n "nombreFuncion" src/` y abre solo el trozo con su rango de líneas
   (`sed -n '120,200p' archivo`). Los archivos marcados ⚠️ en el mapa pasan de 40 KB: nunca los abras enteros.
3. **Nunca los abras** (busca dentro con `rg` si hace falta): `src/rules/spellsGen.ts` (generado, 316 KB),
   `data/*.json`, `package-lock.json`, `docs/guia/index.html` (67 KB), `public/`, `dist/`, `server/build/`,
   `android/app/build/`, `node_modules/`.
4. **`README.md` y `CHANGELOG.md` no se leen enteros.** Para la última versión: `head -40 CHANGELOG.md`. Para saber
   cuándo cambió algo: `rg -n "palabra" CHANGELOG.md`. Para la historia de un archivo: `git log --oneline -8 -- archivo`.
5. Para los tests de una zona, ejecuta solo ese archivo (`npx vitest run src/rules/__tests__/levelup.test.ts`) mientras
   trabajas, y la batería completa al final.

## Stack

- React 19 + TypeScript 5.8 + Vite 6. Estado con **zustand** (`src/store.ts`). Validación con zod.
- Android con **Capacitor 7** (`android/`, appId `com.grimorio.dndcompanion`, minSdk 23, compile/target 35,
  Gradle 8.11.1, AGP 8.7.2). Requisitos: **Node 22** y **JDK 21** (como en la CI).
- Tests con **vitest** (`src/**/__tests__/*.test.ts`). Lint con ESLint 9 (hay avisos antiguos; errores, ninguno).
- IA opcional con la API de Claude (`src/ai.ts`). Cada usuario pone su clave en Ajustes; lo básico funciona sin conexión.

## Comandos

```bash
npm ci                 # dependencias (la primera vez o si cambia package-lock.json)
npm test               # tests (vitest run): pásalos SIEMPRE antes de dar algo por terminado
npm run lint
npm run build          # tsc -b + vite build → dist/ (antes copia OCR y guía, y regenera docs/MAPA.md)
npm run dev            # app en el navegador para probar la interfaz
npm run apk            # build + cap sync + gradlew assembleDebug → android/app/build/outputs/apk/debug/
npm run server -- --port 3100   # servidor del DM (el 3000 del PC del usuario lo ocupa su IA local)
docker build --target apps --output salida-docker .   # APK + .exe de Windows sin Node/JDK/SDK (o --target apk / windows)
docker compose up -d   # servidor del DM en contenedor (puerto 3100, volumen «partida», IP_PC=… para la dirección)
```

En Windows, APK a mano: `npm run build`, `npx cap sync android`, `cd android; .\gradlew.bat assembleDebug`.
No uses `npx cap open android`: abre Android Studio y se queda esperando.

## Estructura (detalle por archivo en `docs/MAPA.md`)

| Dónde | Qué hay |
|---|---|
| `src/rules/` | **Motor de reglas puro** (sin React), todo con tests: hoja (`calc.ts`), daño/efectos/comandos (`engine.ts`), bonificadores, subida de nivel y progresión, multiclase, especies y orígenes, armas, objetos, conjuros (`spells*.ts`), avisos (`flags.ts`), explicaciones (`explain.ts`), intérprete de frases (`parser.ts`). |
| `src/components/` | Interfaz: `Sheet.tsx` (hoja), `Combat.tsx`, `CombatActions.tsx`, `Party.tsx`, `Dm*.tsx`, `LevelUp.tsx`, `Treasure.tsx`, `Settings.tsx`… |
| `src/party/` | Partida compartida: `protocol.ts` (tipos), `room.ts` (lógica pura del servidor), `client.ts`, monstruos, dificultad, `narrative.ts`. |
| `src/offline/` | Importar fichas sin conexión: PDF rellenable, texto, OCR con Tesseract. |
| `src/i18n.ts` | `T('texto es', 'text en')` para la interfaz y `L({es, en})` para datos. |
| `data/` + `scripts/build-spells.cjs` | Conjuros (SRD 5.2 + traducciones) que generan `src/rules/spellsGen.ts`. |
| `server/` | Servidor de partida (`index.ts`, Node + ws), app de Windows (`app.ts`), puente con la nube (`relay.ts`). La CI los empaqueta como `.exe`. |
| `docs/guia/index.html` | Manual ilustrado del usuario (se copia a `public/guia`). |
| `Dockerfile`, `docker-compose.yml` | Compilación en Docker y servidor del DM en contenedor. Si cambian los pasos de la CI, cámbialos también aquí. |
| `.github/workflows/android.yml` | Con cada push a `main`: tests, build, APK, `.exe` de Windows y, si la versión es nueva, release `vX.Y.Z`. |

## Normas del proyecto

- **Todo texto visible, en los dos idiomas** con `T()`/`L()`. Nunca dejes un texto solo en español o solo en inglés.
- **Reglas de 2024** (SRD 5.2 / Manual del Jugador 2024). Si una regla de 2014 es distinta, manda la de 2024.
  La lógica de reglas va en `src/rules/`, no en los componentes. Cada cambio de reglas lleva su test en `src/rules/__tests__/`.
- La lógica de la partida va en `src/party/room.ts` (pura, con tests); el servidor solo la aplica y la guarda.
- Español de España en textos, comentarios y commits.
- Cambios pequeños y completos: nada de TODOs a medias. Antes de terminar: `npm test`, `npm run lint` y `npm run build`.
- Archivo nuevo de código: empieza con un comentario de una línea que diga para qué sirve (lo usa `docs/MAPA.md`).
- **Al publicar una versión:**
  1. Sube la versión en `package.json` y en `versionName` de `android/app/build.gradle` (el `versionCode` lo pone la CI).
  2. Entrada arriba del todo en `CHANGELOG.md`: `## X.Y.Z · día mes año — Título` y viñetas para el jugador.
  3. `docs/guia/index.html`: la versión en «MANUAL DEL AVENTURERO · vX.Y.Z» y la sección que corresponda.
  4. Commit `X.Y.Z: resumen corto en minúsculas` y push a `main`. La CI genera el APK y los `.exe` y crea la release
     `vX.Y.Z` con las notas de esa entrada del CHANGELOG. Si la versión no cambia, no hay release.

## Estado y notas que no se ven en el código

- Versión **0.35.0** (11 dic 2026). Lo que hace cada versión está en `CHANGELOG.md` (lee solo la entrada que necesites).
- Turnos: el servidor solo acepta `act` en tu turno o como reacción (una por ronda); `nextTurn`, solo el DM o el dueño del turno.
- Fases del combate compartido (`Encounter.phase`): `prep` (el DM prepara a solas; `viewFor` se lo oculta a los demás y no se anotan
  las entradas en el registro), `setup` (lanzado con `launch`: aviso que el jugador acepta con `accept` y antesala con «Listo»; empieza
  cuando están listos todos los jugadores conectados, el DM no cuenta) y `running`. `start` (apps antiguas) = preparar + lanzar.
  Lo que llevan los enemigos (`Combatant.loot`, solo el DM) pasa a `room.loot` al terminar; el DM lo reparte con `give` y lo quita con `lootDone`.
  Los jugadores ven de un monstruo su nombre y su estado (`state` ileso/herido/ensangrentado/caído, 0.33) pero no su vida, salvo `showHp`.
- Sesión 6 (0.33): empates de iniciativa por Destreza (`initiativeOrder`/`dexScore` en room.ts: `dex` del PC viene en `PcSummary`,
  monstruos sin `dex` = 10 + 2·`initBonus`; en solitario `sortOrder(order, turn, selfDex)` e `InitEntry.dex`). Notas en el registro:
  comando `logNote` (dueño del PC de la acción —`LogEvent.ownerId`— o el DM, ≤300 letras, vacío = quitar). Kill count común en
  `Room.kills` (`KillRecord`, máx. 2000; lo apunta `act` cuando un PC o aliado deja a 0 a un monstruo; `undo` lo quita; a los jugadores
  no les llegan las de monstruos ocultos; partidas antiguas lo rellenan desde el registro en `normalizeRoom`); `killGroups` en `src/party/kills.ts`.
  Ficha del inicio del combate: el jugador la sube (`reconcileCombatSheet`, una vez por `begin`) y el DM la lee con
  `GET /api/sheet?dm=CLAVE&id=MIEMBRO` (también por la nube: el relay usa `dm` como token en esa ruta). Conjuros: `refreshSpell` al cargar
  la ficha, alias de nombres 2024 en `findSpell`, `spellDice`/`spellRolls` para dados y si piden ataque o salvación.
  Imágenes: biblioteca del DM en Campaña (`DmImageLibrary`, filtros en `src/party/imageLibrary.ts`); «Enseñar otra vez» = `imageShare`
  con los mismos destinatarios (nuevo `sharedAt`). El aviso del jugador (`ImageNotifier`) apunta lo visto como `id@sharedAt` en
  `di-en-di-imagenes-vistas` (antes, por código de partida) y usa `imagesToNotify`: lo que ya estaba en el diario sin cuenta previa no avisa.
  Ataques de los personajes preparados: una caja por ataque en `DmRoster`; se siguen guardando en `RosterEntry.attacks` (texto, uno por
  línea) con `splitAttacks`/`joinAttacks`/`attacksNote` de `src/party/rosterAttacks.ts` (las fichas antiguas separadas por «;» se leen igual).
- Combate del DM (0.34): explicación de estados con `TipChip`/`CondChip` (también Ileso/Herido/Ensangrentado/
  Derrotado en `StateBadge` y en la vista de la tele; un toque en la burbuja no llega a la fila de debajo). Ataques de enemigos y aliados:
  `Combatant.attacks` (`CombatAttack`, limpiados con `cleanAttacks`; los jugadores no los reciben); `combatAttacks` (src/party/combatAttacks.ts)
  junta esos, las líneas ⚔️ de las notas (cajas de ataque del roster) y el del bestiario; editor `AttacksEditor` y, al «Atacar», se elige
  uno y su tipo de daño va en `act.damageType` → `SheetOp damage.damageType` (la ficha aplica resistencias). Icono del combatiente →
  `CombatantSheetModal`: el DM gasta rasgos, conjuros (gastan espacio), objetos, recursos y espacios con `sheetUse` → `SheetOp use`,
  que la app del jugador aplica con `applyDmUse` (src/rules/dmUse.ts; `Feature.used` vuelve con el descanso según su recarga).
- Resumen del combate (📖 en el registro, `NarrativeModal`): primero pregunta lugar (sale del nombre del encuentro) y ambiente
  (`StoryScene`); la historia va SIN números: `localNarrative(events, scene)` y, para la IA, `storyTranscript` (la fuerza del golpe con
  `blowSize`: vida máxima del objetivo si viene en `after`, si no el daño; críticos destacados; «Goblin 2» → «el segundo Goblin» con `storyName`).
  IA del PC (gratis, 0.34): el DM manda `{t:'story'}` por el WebSocket de la partida y el servidor del PC lo escribe con Ollama
  (`server/story.ts`, modelo `ialocal-libre` de IA Local; DI_EN_DI_OLLAMA / DI_EN_DI_IA; de uno en uno; keep_alive 2m). Va por la
  conexión de la partida, así que sirve «En casa» y «En la nube» (el relé pasa los mensajes tal cual) sin tocar la nube. Al abrir
  el resumen se pregunta con `check`; si no contesta, solo salen Claude (si hay clave) y «sin IA». Instrucciones comunes en
  `src/party/storyPrompt.ts` (`storyPrompt`, `splitStory`). ~26 s con la gráfica libre.
- Emojis: todos los de la interfaz deben estar en la fuente «Di Emoji» (`src/emoji.css`, unicode-range). Si uno no está, usa
  otro parecido que sí esté (🎯→👤/💥/🎲, 🤫→🙈, 🏪→⛺, 🪙→💰…) o dibújalo con scripts/arte/emojis.py. Los símbolos (✓ ✕ ▶ ★) son texto.
- Crear la partida: `Room.open` (una partida nueva empieza cerrada; las guardadas antes se normalizan a abiertas). `openGame` = código nuevo
  y abierta (conserva un combate en `prep`; opcionalmente saca jugadores y borra el registro), `closeGame` = nadie entra y salen TODOS los
  jugadores (0.31.1; `removePlayers` se ignora). En el servidor (`closeGame()` en index.ts) es en dos pasos: primero `open:false` +
  `syncSheets` (cada app manda su ficha y recoge entregas/crónicas/imágenes), espera a que contesten los conectados (máx. 8 s, mín.
  1 s) y luego `finishClose` junta sus fichas en `di-en-di-fichas/partida cerrada AAAA-MM-DD HHhMM.json` (solo en el PC), borra las
  sueltas y aplica `closeGame` (quita miembros y sus PJ del combate; los sockets reciben `game-closed`). Con la partida cerrada `hello` con código da `game-closed` (`enterError`). Tras cualquier comando,
  el servidor cierra (`session-reset`) los sockets de miembros que ya no están.
- Dónde se juega (0.31): las partidas se crean SOLO en el servidor del PC del DM. `openGame` lleva `mode` (`Room.mode`):
  · `local` (🏠 en casa): el código es de 8 letras y lleva dentro la IP privada del PC y el puerto (`src/party/lanCode.ts`:
    192.168/16, 10/8, 172.16/12; puertos 3000-3031; el resto, al azar). El servidor lo pone tras `apply` (`localCode()`), elige la
    IP con `lanIp()` (descarta interfaces virtuales/VPN/Tailscale; `DI_EN_DI_IP` la fija) y si al arrancar la IP ha cambiado
    genera otro. Sin red de casa, `openGame` local da `no-lan`. La app (`findServer`) decodifica la dirección y prueba
    `/api/info?check=` allí; desde una página https que no es la app nativa da `lan-web` (contenido mixto).
  · `cloud` (🌍 en la nube, también partidas antiguas sin `mode`): código de 6 letras. El PC pide solo una entrada a la nube
    (`POST /api/new {purpose:'pc'}`, `autoLink`, reintenta cada 20 s) y la guarda en `di-en-di-nube.json`; si la nube la rechaza
    (`denied` → `bad-key`) la borra y pide otra. Ya no hay clave manual ni comando `cloudLink`.
  · El DM del PC ve `RoomView.net` (`{lan, cloud: off|connecting|on|unreachable}`). Sin Tailscale/ngrok (`publish.ts` borrado).
- Partida del PC por la nube (`server/relay.ts`): el servidor del PC abre un WebSocket a `/relay` de la nube (`RelayHost`) mientras
  la partida en la nube está abierta (y 10 min después de cerrarla si queda alguien). La nube (`RelayHub`) manda a ese PC a
  quien dice «hola» con su código, su token o su clave de DM (le envía `{code, open, keys}`), contesta `/api/info?check=` por él y le pide
  `/img/…` y `/api/sheet`. En el PC cada jugador de la nube es un `Peer` más (igual que un WebSocket).
  Prueba de punta a punta: PC en el 3010 contra la nube real (casa, nube y clave caducada que se renueva sola).
  **Reposo (0.34):** mientras el enlace está abierto Cloud Run cobra aunque no juegue nadie. Si nadie
  está conectado por la nube durante `DI_EN_DI_REPOSO_MIN` minutos (30), el PC lo suelta (`cloudAsleep`, `NetView.cloud`
  'asleep'); el DM lo despierta con «⚡ Despertar» (`ClientMessage {t:'wake'}`, `wakeCloud` en client.ts) o al crear partida,
  código o sesión nueva. El jugador que ya estaba dentro (con token, por https) y recibe `bad-code` no sale: reintenta cada
  minuto hasta 20 veces (`missingTries`, error `pc-asleep`), porque cada intento enciende la nube. Prueba: `scripts/prueba-reposo-nube.mjs`.
- Unirse solo con el código: `findServer` (client.ts): 8 letras → la dirección del código; 6 letras → la página actual y la nube.
- Compartido conmigo (jugador): `addSharedNotes` (client.ts) guarda en la carpeta `shared` del diario imágenes (`img:`), crónicas
  (`chr:`), entregas (`gift:`) e informes de combate (`cmb:`, `saveCombatReport` al terminar). La imagen completa va a IndexedDB
  (`src/sharedImages.ts`, `Note.imageKey`) y en la nota solo una miniatura: la ficha vive en localStorage (~5 MB) y no debe llenarse.
- Grimorio (diario, `Notes.tsx`): índice de capítulos (carpetas; «Compartido conmigo» primero y siempre presente: `normalizeCharacter`
  la añade y el store no la deja borrar ni renombrar) y páginas con las notas enteras; «grande» (`di-en-di-grimoire-big`) ocupa la pantalla
  y con ≥900 px se abre a dos páginas. Notas del DM a jugadores: `chronicleShare` con `to` ('all' o ids), `canSeeChronicle` en `viewFor`;
  en la nota del jugador `sharedTo` ('me'/'all'; sin él, `gift:` es 'me' y lo demás 'all'). Panel del DM: `DmNotes.tsx`.
- Exportar: `src/export/xlsx.ts` (escritor .xlsx propio, ZIP sin comprimir) y `src/export/dmExport.ts` (listas del DM y ficha en Excel/Markdown).
- Sesiones: `newCode` (código nuevo, los miembros siguen) y `newSession` (código nuevo, sin combate, opcionalmente sin jugadores
  y sin registro). Se entra con el código, la clave del DM o el token de un miembro (`canEnter`): así se reconecta quien ya
  estaba aunque cambie el código. A los sockets de miembros quitados el servidor les manda `session-reset` y los cierra.
- Enlaces: jugadores `/?join=CÓDIGO`, DM `/dm?dm=CLAVE` (la app detecta la ruta `/dm` y muestra `DmLogin`; el servidor redirige `/dm/` a `/dm`).
- Encuentros desde Excel/CSV: `src/party/encounterImport.ts` (lector de .xlsx propio con `DecompressionStream`, sin dependencias).
- Ficha en PDF: `src/export/sheetPdf.ts` escribe con pdf-lib encima de la hoja oficial de 2024 en español (603×774 pt, sin campos):
  posiciones en px a escala 2 medidas sobre la maqueta. **La hoja oficial (© WotC) no va en el repositorio** (es público y su licencia
  solo permite fotocopiarla): el jugador la elige una vez y se guarda en IndexedDB (`src/export/templateStore.ts`).
- Iconos: app = goblin (`iconos.py app`), DM = goblin tras la pantalla (`iconos.py dm` → `icon-dm-*.png`, `favicon-dm.png` y
  `build/icons/server.ico`). `scenes.ts` → `setDmIcon` pone el del DM en `/dm` y en modo DM.
- Puerto del servidor: busca uno libre desde el 3000 y comprueba con `/api/info?probe=` que responde él en 127.0.0.1
  (en el PC del DM una IA local escucha en 127.0.0.1:3000 y Windows no da error al compartir puerto). En Docker, `DI_EN_DI_IP`.
- Imágenes del DM: en disco junto a la partida (`di-en-di-imagenes/`). Copia de campaña: `/api/export` y `/api/import` con `?dm=`.
- Estilos visuales: Pixel (`classic`), Retro 16-bit (`retro`) y Pintado (`poster`); 8 paletas, cada una con su fondo vertical y
  horizontal en `public/fondos/<pixel|retro|pintado>`, y 15 fondos de combate (el servidor elige uno en `start`, `encounter.scene`).
  Todo se genera con la IA local: `scripts/arte/` (guía en `docs/arte/LEEME.md`). Los pósteres SVG de `public/posters` ya solo son el fondo del retrato.
- Iconos: barra inferior en `public/iconos` (32×32), icono de la app en `public/icon-*.png`, mipmaps de Android y `build/icons/*.ico`
  (todos con `scripts/arte/iconos_procesar.py`), aplicados a los `.exe` con resedit en la CI.
- Servidor en la nube (rama `nube`, en prueba): el mismo `server/index.ts` en Google Cloud Run (etapa `nube` del Dockerfile),
  con `/datos` montado desde un depósito de Cloud Storage. Despliegue con `server/nube/desplegar.ps1`; guía en `server/NUBE.txt`.
  En Cloud Run (`K_SERVICE`) la dirección pública sale de la petición (o de `DI_EN_DI_URL`) y no hay red local. Una sola instancia.
  Dirección corta `PROYECTO.web.app`: Firebase Hosting (`server/nube/hosting.mjs`, API REST con el token de gcloud) sirve `/servidor.json`
  con la URL real y un `index.html` que redirige; Hosting no pasa WebSocket, por eso la app lo resuelve (`resolveServer` en `client.ts`).
- Sincronizar fichas: el DM manda `syncSheets`; cada jugador sube su ficha completa (`sheetUpload`, archivo de copia) y el servidor
  la guarda en `di-en-di-fichas/<id>.json` junto a la partida. `/api/sheet?token=` (la tuya) y `/api/sheets?dm=` (todas).
- Lo que se recibe (`receiveGift` en client.ts, reglas en `src/rules/stash.ts`): munición y consumibles (por nombre, tipo `potion`
  o `ItemData.consumable` si viene de la lista de un compañero) van a `consumables`; armas, armaduras y escudos escritos a mano se
  reconocen por el nombre (gana el nombre más largo; «+1» suma) y el aviso trae «Equipar» (`setEquipped` en gear.ts, acciones del toast).
  Cobro del DM: `Gift.charge` en po (solo el DM; se paga con `payCoins`, que da cambio y avisa si no llega).
- Sacar a un jugador: comando `kick` (solo DM); el servidor le manda `kicked`. Cara en la lista de la party: `PcSummary.face`
  (miniatura 64 px que hace el cliente; el servidor descarta lo que no sea un data URL de imagen pequeño).
- El personaje de ejemplo de una app recién instalada es «Brakka Pielpétrea»: quien se une sin crear el suyo entra como Brakka.
- Varias partidas en la nube (`server/index.ts`, `MULTI` = nube o `--multi`): la principal (DATA_FILE) y las que piden los PC con
  `POST /api/new {purpose:'pc'}` (cualquier otra petición da `pc-only`: la app ya no crea partidas), cada una en
  `di-en-di-partidas/<id>/`. Se borran tras `DI_EN_DI_DIAS` (5) días sin uso (sin nadie dentro ni un PC enlazado con su clave).
  Límite: 10 nuevas por IP y día, 300 en total. `--nube URL` prueba el PC contra otra nube. `src/party/myGames.ts` (copias de las
  partidas creadas desde la app en 0.30) sigue para no perder las de quien ya las tenía.
- En una partida, el jugador no crea ni edita objetos de su ficha compartida (`useItemsByDm` en Treasure.tsx): los da el DM.
- Imágenes: categoría (`SharedImage.category`, comando `imageCategory`; nombres en `src/imageCategories.ts`), también en la nota
  del diario (`Note.category`). Garabatos propios con la pluma (`DoodleViewer.tsx`): negro, verde y azul, en IndexedDB
  (`garabato/<ref>`), solo los ve quien dibuja.
- Emojis propios (en pruebas): `scripts/arte/emojis.py` genera candidatos y `--procesar` deja `public/emoji/<código>.png` y una hoja
  de muestra. Las imágenes claras (pergamino, plumas blancas) pierden relleno al quitar el fondo blanco: mejor tonos medios.
- Retratos de enemigos (0.35.0): `Combatant.portrait` = id de la biblioteca (`public/retratos/<id>.webp` y
  `<id>-herido.webp`, 192 px, cara centrada; lista en `src/party/portraitIds.ts`, generada) o imagen propia del DM (data URL
  ≤24 KB; sin versión herida, se tiñe de rojo). Catálogo, nombres y sugerencias en `src/party/portraits.ts` (raza → papel con
  género h/m, o grupo → criatura); `givePortrait` en room.ts pone uno al crear enemigos/aliados (por `monster` o por el nombre,
  sin repetir). Con `bloodied`/`down` se ve el herido. Selector del DM en `src/components/Portrait.tsx` (sugeridos, biblioteca,
  míos en localStorage `di-en-di-retratos-propios`). Quitar = mandar `portrait: ''` (undefined no viaja en JSON).
  `RosterEntry.portrait` y `EncounterEntry.portrait` (elegidos de antemano) pasan al combate; si no hay, `givePortrait`.
  También se ven en la vista de la tele (`TvView`) y en los objetivos (`TargetChip`).
  Los retratos se hacen con `scripts/arte/retratos.py` (lista en `retratos_lista.py`) y se copian con `retratos_app.py`.
- Animaciones (0.36.0): `settings.fx` = 'full' | 'simple' | 'off' (`useFxLevel()` en CombatFx.tsx; «reducir movimiento» → simple;
  'off' también apaga TransitionFx). Efectos de las bolitas: `src/party/combatFx.ts` (puro: diff del registro y de los estados)
  + `src/components/CombatFx.tsx` (`CombatFxFeed` en App, `FxIcon` dentro del círculo, `FxFloat` para números y sellos).
  «VS» y victoria: `src/components/BattleScenes.tsx` (`BattleFeed` mira los eventos `begin` y `end` del registro; `end` lleva
  `loot` = cuántos dejan botín). **Sin PX por combate** (0.37.0, decisión del usuario: su campaña no los reparte; no los vuelvas a poner). Subida de nivel: `src/components/LevelUpFx.tsx`
  (color y símbolo por clase en `CLASS_LOOK`, fondos `public/fondos-clase/<clase>.webp` de `scripts/arte/fondos_clase.py`).
  El contador usa setInterval: requestAnimationFrame se para con la ventana en segundo plano.
  Sonidos (0.36.0): `src/sound.ts` (Web Audio; `playSound`, `playCombatSounds` desde CombatFxFeed, `presentationFor(id del
  evento begin)` y `downFor(id del evento down)`, `victoryFor(id del evento end)` = uno de 3 igual en todos los dispositivos; victoria en BattleFeed; `installAudioUnlock` en App porque el navegador no deja sonar
  hasta el primer toque). Ajustes `sound`, `combatSound`, `volume`. Archivos en `public/sonidos/` ELEGIDOS por el usuario
  escuchando muestras (scripts/sonido: sintetizar*.py, kenney.py, efectos_ia.py con Stable Audio 3, pagina.py → páginas
  salida/escuchar*.html). Quiere sonido realista de cine, nada de videojuego/cartoon y sin voces (salvo la victoria:
  ahí quiere algo de «videojuego», como al cumplir un objetivo). Nunca metas un sonido que no haya escuchado y aprobado.
  Victoria = 119/120/122, subir de nivel = 136 (suena desde useLevelUpFx.play; no es «de combate»). La derrota va SIN sonido (lo decidió el usuario).
- 🧪 Modo prueba (0.37.0): el jugador NO puede empezar combates (solo el DM). En la pestaña Combate, sin partida, «Modo prueba»
  monta una partida en el dispositivo: `src/party/practice.ts` (`PracticeSocket` hace de WebSocket y usa room.ts igual que
  el servidor; partida en localStorage `dnd.practice`, url `prueba:`; encuentro de ejemplo goblin + lobo lanzado al llegar el
  primer resumen) y `src/components/Practice.tsx` (barra Jugador/DM/Salir en el topbar; al salir se restaura la ficha guardada).
  Cambios de ficha para quien no está conectado: `routeEffects` los guarda en `room.pendingSheet` y `takePendingSheet` se los
  manda tras el `welcome` (servidor y modo prueba).
- Ideas o tareas pendientes: apúntalas aquí.
