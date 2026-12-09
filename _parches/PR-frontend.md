Los 6 commits que quedaron en la rama despues del merge del PR #9.

## Que trae

- **Las secciones del navbar se pueden configurar.** Antes, crear un mapa hacia
  aparecer el boton arriba del todo sin que nadie lo pidiera. Ahora cada seccion
  tiene tres modos —`auto`, `si`, `no`— y el de por defecto es `auto`, que es el
  comportamiento de hoy: nada cambia para quien no toque nada.

- **La landing avisa de lo que no se ve.** El caso que lo motivo: un evento con
  3 tipos de boleta activos y ningun bloque de tickets en la landing, asi que
  las boletas "no aparecian". Se avisa en el editor en vez de anadir el bloque
  solo, que es justo lo que molestaba del navbar.

- **La tarjeta de un stand deja de ser un logo pequeno y un nombre.** Ahora
  ensena la barra de cuota, cuantas personas distintas pasaron, los escaneos y
  si esta puesto en el plano.

- **Una zona creada avisa si todavia no esta en el plano.**

- **La fase 7 del frontend** (2 commits).

## Que NO trae

Ningun archivo se borra. Las 73 lineas eliminadas son sustituciones dentro de
los 6 archivos que toca: la tarjeta antigua del stand sustituida por
`TarjetaStand`, y las condiciones fijas `evento.tiene_*` sustituidas por
`muestraSeccion(...)`.

Comprobado antes de abrirlo:

- `git diff --diff-filter=DR main...rama` → vacio, no borra ni renombra nada.
- Sin conflictos con los 3 commits que la rama tiene por detras de `main`.
- Nada sin guardar en ningun worktree.
