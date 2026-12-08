# Español Lógico — programas LPS en español

Programas LPS escritos en Español Lógico, el Logical English de la lengua
española. Cada programa empieza con `el lenguaje objetivo es: lps.` y es la
versión española de un programa de la carpeta [`le/`](../le/), con los
mismos nombres después de `conocido como`. El Español Lógico es una lengua
en borrador.

## Para empezar
- [El incendio](incendio.le): la regla reactiva más pequeña. Si hay un
  incendio, el incendio es atendido: se apaga, o todos huyen. Cuando el
  incendio se apaga, deja de haber incendio.
- [La transferencia](transferencia.le): dos cuentas, dos reglas reactivas y
  tres restricciones de integridad que dicen quién puede transferir.

## Probar
La interfaz de LPS2 está en inglés, así que los nombres de los menús y de
los paneles aparecen en inglés.

1. Abra [el incendio](incendio.le) y haga clic en **Run**. El panel
   **Timeline** muestra el incendio en los momentos 0 y 1, y después la
   acción `eliminate` y el evento `deal_with_fire` del momento 1 al
   momento 2. Desde el momento 2 ya no hay incendio.
2. Abra [la versión inglesa](../le/fire_simple.le) en otra pestaña y haga
   clic en **Run**. Las dos ejecuciones son iguales, porque LPS2 lee los dos
   programas como las mismas reglas.
3. Abra [la transferencia](transferencia.le) y haga clic en **Run**. Fariba
   transfiere 10 a Bob, Bob le devuelve 10, Fariba transfiere 20, y así
   sucesivamente. En el momento 10 los dos tienen 50.

## Más
- [LPS programs in other languages](/docs/user/guide/languages): las
  palabras clave de cada lengua (en inglés).
- [Logical English for LPS](/docs/user/reference/le-for-lps): la referencia
  (en inglés).
