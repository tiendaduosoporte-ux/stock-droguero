# Stock Droguero — instrucciones de deploy

## Que es cada carpeta
- `public/index.html` → la app que van a ver los usuarios
- `netlify/functions/stock.js` → el "backend" que habla con Google Sheets
- `netlify.toml` → le dice a Netlify donde esta cada cosa

## Paso 1: Subir el proyecto a Netlify
1. Entra a https://app.netlify.com
2. Arrastra la carpeta completa `stock-droguero` a la pantalla de Netlify
   (o conecta un repo de GitHub si preferis subirlo asi)
3. Esperá a que termine el primer deploy (puede fallar la primera vez porque
   faltan las variables de entorno — es normal, se soluciona en el paso 2)

## Paso 2: Cargar las variables de entorno (la clave secreta)
En Netlify: **Site settings → Environment variables → Add a variable**

Cargá estas 3 variables:

| Variable | Valor |
|---|---|
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | `base-de-datos-droguero@lyrical-cacao-478611-m1.iam.gserviceaccount.com` |
| `GOOGLE_PRIVATE_KEY` | El valor de `private_key` del archivo JSON (copialo completo, con los `\n` incluidos) |
| `SHEET_ID` | `1qQVeFn_SWJQAYgrFTHsEZR8e0tiqcQiMqNJ1ivEMZE4` |

También podés agregar `SHEET_NAME` si tu hoja no se llama "Hoja 1" (por defecto la función busca esa).

## Paso 3: Re-desplegar
Despues de cargar las variables, andá a **Deploys → Trigger deploy → Deploy site**
para que la función tome esas variables nuevas.

## Paso 4: Probar
Entrá al link que te da Netlify (algo tipo `tu-proyecto.netlify.app`).
Deberías ver el status arriba a la derecha en verde ("conectado") y los
productos de tu planilla listados. Probá descontar stock y fijate que se
actualice en la planilla de Google Sheets.

## Estructura esperada de la planilla
Columna A: Producto | Columna B: Unidad | Columna C: Stock | Columna D: Stock minimo
(la fila 1 son los encabezados, los datos arrancan en la fila 2)
