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
Pon en `VOZ_DIR` una carpeta con la voz (no se guarda aquí porque pesa mucho):
- `pip install --target $VOZ_DIR/py1 "sherpa-onnx<1.13" numpy`
- Voz: `https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-es_MX-claude-high.tar.bz2`, extraída en `$VOZ_DIR/x-vits-piper-es_MX-claude-high/`

En el guion: `"voz":"claude-high"` y en cada escena `voz` (lo que dice) y `sv` (subtítulo, si se escribe distinto). `quiz` usa `op`, `ok` y `voz2` (la respuesta). `"navidad":true` pone nieve, gorro y Jingle Bells. Escribir "flaier" y "Yíngel Bels" para que suenen bien.
