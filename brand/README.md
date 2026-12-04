# Brand assets

## English

The Háblalo logo and the name "Háblalo" are registered trademarks of their owner.
They are **not** covered by the Apache License 2.0 that applies to the code in this repository.
Using them requires permission from the trademark owner.

Files in this folder (none of them are under the Apache License 2.0):

| File                   | Size      | Use                                                                                |
| ---------------------- | --------- | ---------------------------------------------------------------------------------- |
| `hablalo-wordmark.png` | 560 × 116 | Háblalo wordmark. The web uses it as a CSS mask, so it takes the `--accent` color. |
| `hablalo-favicon.png`  | 64 × 64   | Browser tab icon.                                                                  |

`apps/web` imports them with the Vite alias `@brand`, so the build copies them with a content hash.

If you fork this project, replace these files (keep the same names) with your own brand.
Third-party notices are in [`NOTICE`](../NOTICE).

## Español

El logo de Háblalo y el nombre "Háblalo" son marcas registradas de su titular.
**No** están cubiertos por la licencia Apache 2.0 que se aplica al código de este repositorio.
Para usarlos hace falta el permiso del titular de la marca.

Archivos de esta carpeta (ninguno está bajo la licencia Apache 2.0):

| Archivo                | Tamaño    | Uso                                                                                   |
| ---------------------- | --------- | ------------------------------------------------------------------------------------- |
| `hablalo-wordmark.png` | 560 × 116 | Logotipo de Háblalo. La web lo usa como máscara CSS, así toma el color de `--accent`. |
| `hablalo-favicon.png`  | 64 × 64   | Ícono de la pestaña del navegador.                                                    |

`apps/web` los importa con el alias de Vite `@brand`, así el build los copia con un hash de contenido.

Si hacés un fork de este proyecto, reemplazá estos archivos (con los mismos nombres) por tu propia marca.
Los avisos de terceros están en [`NOTICE`](../NOTICE).
