# Variantes de túnel

Cada ambiente tiene una `imageVariant` que va de la **A** a la **G**.

- **A–F** → túnel **californiano** (todas usan la misma configuración de grid y las mismas posiciones).
- **G** → túnel **doble con ventilador central** (configuración propia).

## Configuración de grid (`GRID_CONFIG` en `src/pages/Tuneles.tsx`)

| Variante | Columnas | Filas | Posiciones |
|----------|----------|-------|------------|
| A–F | `3.3fr repeat(8, 1fr) 2.7fr` | `repeat(7, 1fr)` | `DEFAULT_POSICIONES` |
| G | `1.2fr repeat(8, 1fr) 1.35fr` | `1fr 1fr 1fr 2.2fr 1fr 1fr 1fr` | `G_POSICIONES` |
| H | `1fr repeat(10, 1fr) 1fr` | `` | `H_POSICIONES` |

Las posiciones están **hardcodeadas** en `src/pages/Tuneles.tsx`. Cada valor es un
área de grid en formato `"fila/columna"` (y en G se usa además `/ span 2`).
La clave del objeto es el número de `posicion` del sensor.

## `DEFAULT_POSICIONES` (variantes A–F)

```
 1: "5/9"    2: "6/9"    3: "5/8"    4: "6/8"
 5: "5/7"    6: "6/7"    7: "5/6"    8: "6/6"
 9: "5/5"   10: "6/5"   11: "5/4"   12: "6/4"
13: "5/3"   14: "6/3"   15: "5/2"   16: "6/2"
17: "3/9"   18: "2/9"   19: "3/8"   20: "2/8"
21: "3/7"   22: "2/7"   23: "3/6"   24: "2/6"
25: "3/5"   26: "2/5"   27: "3/4"   28: "2/4"
29: "3/3"   30: "2/3"   31: "3/2"   32: "2/2"

101: "4/10"  102: "4/1"  103: "2/10"
104: "2/1"   105: "6/1"  106: "6/10"
```

### Referencia de posiciones Túnel californiano (A-F)

| | | | | | | | | | |
|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| 104 | 32 | 30 | 28 | 26 | 24 | 22 | 20 | 18 | 106 |
| –  | 31 | 29 | 27 | 25 | 23 | 21 | 19 | 17 | –  |
| 102 | – | – | – | – | – | – | – | – | 101 |
| –  | 15 | 13 | 11 | 9 | 7 | 5 | 3 | 1 | –  |
| 105 | 16 | 14 | 12 | 10 | 8 | 6 | 4 | 2 | 106 |

Los valores visibles son `orientation` y `position`

![alt text](image-1.png)

## `G_POSICIONES` (variante G — túnel doble)

```
 1: "6/2 / span 2"    2: "5/2 / span 2"
 3: "6/4 / span 2"    4: "5/4 / span 2"
 5: "6/6 / span 2"    6: "5/6 / span 2"
 7: "6/8 / span 2"    8: "5/8 / span 2"
 9: "3/2 / span 2"   10: "2/2 / span 2"
11: "3/4 / span 2"   12: "2/4 / span 2"
13: "3/6 / span 2"   14: "2/6 / span 2"
15: "3/8 / span 2"   16: "2/8 / span 2"

101: "4/9 / span 2"  102: "4/1 / span 2"
103: "4/3 / span 2"  104: "4/7 / span 2"
105: "4/5 / span 2"
```
### Referencia de posiciones Túnel G


| | | | | | |
|:--:|:--:|:--:|:--:|:--:|:--:|
|   | 10 | 12 | 14 | 16 |   |
|   | 9  | 11 | 13 | 17 |   |
| **102** | **106** | **103** | **105** | **104** | **101** |
|   | 1  | 3  | 5  | 7  |   |
|   | 2  | 4  | 6  | 8  |   |

Los valores visibles son `orientation` y `position`

> La fila central en negrita (**101–106**) es la que va resaltada en amarillo — sensores especiales (`> 100`).

![tunel G](image.png)

## `H_POSICIONES` (túnel californiano de 20 pallets con dos niveles)

Es la variante de **todos los túneles de Ica**. 10 pallets por carril, dos
carriles, y cada pallet con dos caras (INT hacia el pasillo, EXT hacia la
pared). La columna 1 es la franja del evaporador, con los datos del túnel en
dos columnas (cada túnel muestra solo lo que tiene con lectura):

| aire (101..109) | equipo (111..119) |
|---|---|
| 101 AMBIENTE (20) | 111 P. VEN. (30, mmca) |
| 102 RETORNO (521) | 112 ΔP VEN. (32, mmca, T11/T12) |
| 103 SETPOINT (81) | 113 ΔP PALLET (33, mmca, T11/T12) |
| 104 HUMEDAD (45) | 114 CAUDAL (40, m³/h, en miles) |
| | 115 ICAD (71) |

La 120 es el ESTADO del túnel (51): no va en el dibujo sino arriba, al lado
de "Proceso activo".

Las pistas de la grilla son `minmax(0, fr)`: con `fr` pelado una tarjeta
ancha agrandaba su columna y corría todos los pallets respecto del dibujo.

```
 col:   2    3    4    5    6    7    8    9   10   11
 EXT   40   38   36   34   32   30   28   26   24   22     fila 2  carril de arriba
 INT   39   37   35   33   31   29   27   25   23   21     fila 3  (Derecha: 11..20)
 ----------------------------- pasillo ---------------------------
 INT   19   17   15   13   11    9    7    5    3    1     fila 5  carril de abajo
 EXT   20   18   16   14   12   10    8    6    4    2     fila 6  (Izquierda: 1..10)
```

### Con un proceso activo

La clave sale del proceso (Node-RED, endpoint de estructura), con **el mismo
sentido que el editor de procesos de la aplicación**: la posición 1 y la 11
a la izquierda, la 10 y la 20 a la derecha. La posición del pallet (mapa de
40: 2 carriles × 10 × 2 niveles, la 21 encima de la 1) da carril, columna y
nivel; la orientación del sensor (INT/EXT) da la fila.

### Doble altura

Si el proceso tiene sensores en el nivel 2, arriba (al lado de "Proceso
activo") aparece el selector **Todos | Nivel 1 | Nivel 2**.

- **Nivel 1 / Nivel 2**: la grilla de siempre, con un solo nivel.
- **Todos** (por defecto): cada fila se parte en dos y el carril pasa a 4
  filas (`H_FILAS_DOBLES`, `H_FILA_DOBLE`). El nivel 1 va en el medio del
  carril y el nivel 2 hacia afuera:

  ```
  carril de arriba:  EXT N2 | EXT N1 | INT N1 | INT N2
  ---------------------------- pasillo ----------------------------
  carril de abajo:   INT N2 | INT N1 | EXT N1 | EXT N2
  ```

Las sondas de la H van **siempre** con la tarjeta compacta (`DataButton
compacto`), con uno o dos niveles y en cualquier vista: código en dos
renglones (T06 / S01) y valor al lado, con el ancho del pallet.

El nivel 2 se marca con un azul más claro y una franja gris a la izquierda
(`NIVEL_BG`, `NIVEL_MARCA`). **Nada de verde**: en esta pantalla el verde, el
rojo y el gris ya significan estado (leyendo, fuera de rango, deshabilitado).

## Notas

- Posiciones `> 100` son sensores especiales (presión, flujo, etc.), centrados
  verticalmente (`alignSelf: 'center'`).
- La alineación vertical del resto depende de la paridad de la `posicion`
  (ver `getGridPos`): fila superior/inferior según sea par o impar.
