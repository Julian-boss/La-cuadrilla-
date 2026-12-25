# Videos diarios

Plan: 31 días, del 25 de diciembre de 2026 al 24 de enero de 2027. Meta del dueño: juntar $5,000 vendiendo flyers, logos, redes y videos.

- **Seso Frito** (TikTok y YouTube, entretenimiento): 2 videos al día + 1 de los de La Cuadrilla Digital como publicidad.
- **La Cuadrilla Digital** (Instagram): 3 videos al día hasta conseguir clientes. No mencionar los servicios de casa ni autos.

Son 5 videos distintos al día (2 `seso` + 3 `digital`).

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
