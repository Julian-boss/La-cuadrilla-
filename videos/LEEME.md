# Videos diarios

**Plan actual (desde el 26 de diciembre de 2026): solo La Cuadrilla Digital.** Seso Frito quedó en pausa porque la monetización por vistas tarda meses; sus guiones se guardan por si se retoma. Meta del dueño: juntar $5,000 vendiendo flyers, logos y redes. No mencionar los servicios de casa ni autos.

- Al día: 1 video y 1 publicación, con **Cubeto** como mascota. El calendario está en `DIAS` de `textos.js`.

## Hacer videos
`node videos/hacer.js CARPETA videos/guiones/02-seso-tema.json ...`

Los guiones van en `guiones/` como `DÍA-tema-asunto.json`. Tipos de escena: normal (`h`, `sub`, `emoji`, `boton`), `versus` (`a`, `b`) y con imagen (`img`, de la carpeta `fotos`).
Revisar siempre la hoja `.png` y el aviso "OJO, texto muy largo".

## Reglas
- Datos curiosos solo si son ciertos y comprobados. No repetir temas.
- No inventar clientes, reseñas, resultados ni precios. Los diseños de muestra se marcan como muestra.
- Música y personajes propios; nada copiado de otras cuentas.

## Voz
La voz elegida por el dueño es la 3: `"voz":"st1"` (Supertonic 3, mujer), `"vel":1.17`. La carpeta va en `VOZ_DIR` (no se guarda aquí porque pesa mucho):
- `pip install --target $VOZ_DIR/py1 "sherpa-onnx<1.13" numpy`
- Extraer ahí `https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2`

En cada escena: `voz` (lo que dice, números con letra) y `sv` (subtítulo, si se escribe distinto). `quiz` usa `op`, `ok` y `voz2` (la respuesta). Para que suene bien: "Míster Bist", "flaier".

## Estilo
- Hablar coloquial, como amigo contando un chisme. Nada de tono de noticiero.
- Los primeros 4 segundos son 2 o 3 escenas cortísimas: primero lo más raro, luego la pregunta. Nunca empezar con saludo ni presentación.
- `"rapido":true`; `emoji` puede ser lista para que cambie dentro de la escena; `num` pone un número gigante (máximo unas 12 letras).
- Fondos: `"navidad":true`, `"fondo":"doom"` (verde oscuro) o `"fondo":"noti"` (morado).
- Terminar con una pregunta fácil de contestar en comentarios.
- Películas: sin spoilers. No usar clips, logos ni voces de famosos.

## Estilo "¿Qué pasaría si...?" (el que más le gusta al dueño)
Una pregunta loca contada con escenas 3D, sin monito hablando. `VOZ_DIR=... node videos/cine.js SALIDA videos/guiones/02-que-pasaria-sol.json` (agrega `1` al final para sacar solo cuadros de prueba).
- Escenas en `cine/escenas.glsl`, elegidas con `esc`: 0 Sol que se apaga, 1 paisaje de día, 2 última luz, 3 apagón, 4 noche, 5 y 6 Tierra que se congela, 7 mar bajo el hielo, 8 refugio, 9 nieve, 10 órbita, 11 Tierra que sale volando. Para un tema nuevo se programan escenas nuevas con esas mismas piezas (`tierra`, `sol`, `paisaje`, `stars`).
- `num` es el número gigante (`de`, `a`, `suf`, `etq`, o `txt` fijo); `marcas` son letreros; `efectos` son sonidos (`golpe`, `apagar`, `subida`, `tic`, `viento`, `fuga`), con tiempos de 0 a 1 dentro de la escena.
- Voz del dueño para este estilo: `st5` (hombre), rápida y `"sin_pausas":true`.
- Imágenes de la Tierra y el cielo: NASA, tomadas del paquete `three-globe`.

## Estilo muñecos 3D (como los de teorías de TikTok)
`VOZ_DIR=... node videos/cine.js SALIDA videos/guiones/02-doomsday-cara.json` (agrega `1` o `2` al final para sacar solo cuadros de prueba).
- `m3d/motor.js` tiene las piezas: `mono({...})` arma un muñeco (piel, ropa, pelo, barba, capa, máscara) y `pose({...})` lo mueve; también hay tarima, rayos, letras 3D, letreros y brillos.
- Cada historia tiene su archivo de escenas (`m3d/doomsday.js`, `m3d/digital.js`), una escena por frase, en el mismo orden que el guion.
- En el guion: `titulos` son las letras grandes ([palabra con la que aparecen, texto]), `efectos` los sonidos, `actor` cambia la voz de una frase, `cola` alarga la escena, `musica:"alegre"` para los promocionales.
- Usa three.js (licencia MIT, en `m3d/three-LICENSE`).

## Público y reglas de Seso Frito
- Público: gente joven, adolescentes. Hablar como ellos (neta, la peli, a cuál le vas), contenido sano, y temas de pelis, juegos, memes, retos y "¿qué pasaría si...?".
- Durar más de 60 segundos: TikTok en México solo paga videos de 1 minuto o más.
- Plan diario: 2 videos de Seso Frito y 1 de La Cuadrilla Digital.

## Guiones rápidos en .txt (los que se usan ahora)
Un archivo `guiones/tNN-tema.txt` (tendencias) o `guiones/vNN-tema.txt` (curiosidades). Arriba van `titulo=`, `texto=`, `tags=` (máximo 5), `musica=` (`alegre`, `flow` u otra) y `tono=` (0 a 4). Luego, por escena:
- `- ` lo que dice. Los números y los nombres en inglés se convierten solos a cómo se pronuncian (lista `DIC` en `leer.js`); caso especial: `{lo que se ve|lo que se dice}`.
- `t:` letrero grande: `palabra=Texto`; `<b>` amarillo, `<i>` rojo, `<u>` verde. `0=` sale desde el inicio.
- `n:` número gigante que corre: `0>500;pre=$;suf= M;en=palabra;dur=1.2`.
- `c:` lo que se ve: `tipo:dato@x,y,z*tamaño/pose>entra<sale!animación~movimiento`. Piezas, personajes y poses en `m3d/libre.js`.
- `e:` sonidos: `golpe palabra | tic .3 +1.4`.

Pasos:
1. `node videos/revisar.js videos/guiones/*.txt` avisa de palabras o piezas mal escritas.
2. `VOZ_DIR=... node videos/cine.js SALIDA guion.txt oir` hace solo la voz; con `1` al final hace una hoja con un cuadro por escena. Revisar las dos cosas antes del video completo.
3. Sin nada al final hace el video (unos 3 o 4 minutos cada uno, usa todo el equipo: de uno en uno). La voz queda guardada en `SALIDA/voces`, así que cambiar solo lo que se ve no la vuelve a generar.
4. `node videos/textos.js SALIDA` junta títulos, textos y hashtags en `TEXTOS.md` y arma la página con botones de copiar. Los días se cambian en `DIAS`.

Si sale "OJO, muy corto" hay que agregar escenas: si no, mete pausas y se oye lento.
Personajes siempre genéricos, nunca la cara de una persona real.

## Videos para conseguir clientes de La Cuadrilla Digital (`dNN-tema.txt`)
Mismo formato .txt, con `sello=LA CUADRILLA DIGITAL`, `min=0` y `musica=alegre`. Duran de 20 a 30 segundos: una sola idea, gancho en la primera frase y al final el WhatsApp.
- Diseños de muestra en `m3d/arte.js`: `arte:` (taco, rosca, tamal, valentin, nino, mama, barber, pastel, ropa, abarrotes, burgerA/B, unasA/B, malo0/1/2, logo-taco, logo-barber, logo-malo, lona), `capa:taco-1` a `taco-6` y `capa:rosca-1` a `rosca-6` (el mismo flyer por partes, para armarlo en cámara) y `cel:` (cel-taco, cel-pastel, perfil-malo, perfil-bueno, chat-malo, chat-bueno, chat-0/1/promo/2).
- Otras piezas: `numero` (letrero con el WhatsApp), `puesto:TACOS`, personajes `duena` y `dueno`.
- Los negocios, precios y chats son inventados: en esas escenas va `s: DISEÑO DE MUESTRA` o `s: EJEMPLO`. No inventar clientes, reseñas ni resultados.
- Solo ofrecer lo que dice `digital.html`: flyers, logo y redes, con precio dicho antes de empezar. Nada de servicios para casa o carro.
- Iconos de `m3d/ico/`: Fluent Emoji de Microsoft (licencia MIT). Letra Pacifico: licencia OFL.

## Cubeto y las publicaciones
- `m3d/cubeto.js` es la mascota de `cubeto.svg` en 3D. En un guion se usa como `mono:cubeto` con cualquier pose; las que mejor le quedan: `saluda`, `habla`, `presenta`, `senala`, `pulgar` (guiña), `sorpresa`, `piensa`, `triste`, `salta`. No usar `celular` (le tapa la cara).
- Habla en primera persona ("yo te hago el flyer"). Los guiones con él son `eNN-tema.txt`.
- `node videos/publicaciones.js SALIDA [filtro]` hace las publicaciones de 1080x1350 y `foto-de-perfil.png`. Textos y diseños están en ese archivo. Dejar 34 px libres a los lados: Instagram los recorta en el perfil.
- Después correr `node videos/textos.js SALIDA`.

## Videos "de película" (`cine=1`): los más vistosos, para llegar a gente nueva
Ejemplo: `guiones/e04-flyersaurio.txt` (tráiler de monstruos donde el flyer feo cobra vida). Tardan unos 20 minutos en generarse. Los cuadros quedan en `SALIDA/cuadros-GUION`: para corregir solo unas escenas, agregar al final `escenas=3,7` (los números que da `revisar.js`). Borrar esa carpeta cuando el video ya quedó.
- En el encabezado: `cine=1` (pantalla de `m3d/cine3d.html`: movimiento suave, brillo, niebla), `escenario=flyersaurio` (escenas propias en `m3d/flyersaurio.js`, una función por frase, en orden) y `musica=trailer` (`cine/trailer.py`: música y efectos en estéreo, y mezcla que siempre deja la voz por encima).
- Líneas nuevas del guion: `a: voz=st9;vel=1.08;pausas=1;tono=.95;fx=N` (otra voz para esa frase; `fx=N` es el narrador de cine), `g: st0,1.05,.03,.4 | st6,...` (más voces encima: voz, tono, retraso, volumen), `antes: .3` (imagen antes de hablar), `cola:` puede ser negativa en la última frase.
- `e:` acepta segundos de la escena con `@`: `rugido @.02 | pisada @.42`. `tema_X @0` cambia la música desde ahí: `persecucion`, `tension`, `suspenso`, `silencio`, `heroe`, `pelea`, `feliz`, `titulo`, `cta`, `terror`. Efectos: cada función `f_...` de `cine/trailer.py`.
- Piezas para reusar: `m3d/calle.js` (la colonia, con clima `miedo`, `noche` o `feliz`; trocas y lomito), `m3d/monstruo.js` (Flyersaurio; `arte(base,otro,avance)` lo repinta), `cubeto({capa:'#FFC914'})` y el diseño `cuadrilla` de `m3d/arte.js` (nuestro anuncio con el WhatsApp).
- Cuando un diseño feo es la burla, usar nombres que no se confundan con un negocio de verdad: `cambiaTexto([['El Güero','El Ejemplo']])`.
- Sin luces que parpadeen rápido: a algunas personas les hacen daño.
