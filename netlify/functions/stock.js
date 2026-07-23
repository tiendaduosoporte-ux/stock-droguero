const { google } = require('googleapis');

const SHEET_ID = process.env.SHEET_ID;
const SHEET_NAME = process.env.SHEET_NAME || 'Hoja 1';
// Rango de columnas: A=Producto, B=Unidad, C=Stock, D=Stock minimo
const RANGE = `${SHEET_NAME}!A2:D`;

function getAuth() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  let key;

  if (process.env.GOOGLE_PRIVATE_KEY_B64) {
    // Forma recomendada: la clave viene codificada en base64, sin riesgo de que
    // el copiado/pegado rompa los saltos de linea
    key = Buffer.from(process.env.GOOGLE_PRIVATE_KEY_B64, 'base64').toString('utf8');
  } else {
    // Fallback: Netlify a veces guarda los saltos de linea como \n literal
    key = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  }

  return new google.auth.JWT(
    email,
    null,
    key,
    ['https://www.googleapis.com/auth/spreadsheets']
  );
}

async function getSheetsClient() {
  const auth = getAuth();
  await auth.authorize();
  return google.sheets({ version: 'v4', auth });
}

function rowsToProducts(rows) {
  return (rows || [])
    .map((row, i) => ({
      rowIndex: i + 2, // +2 porque el rango arranca en A2 y las filas de Sheets empiezan en 1
      producto: row[0] || '',
      unidad: row[1] || '',
      stock: parseFloat(row[2]) || 0,
      stockMinimo: parseFloat(row[3]) || 0,
    }))
    .filter((p) => p.producto.trim() !== '');
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const sheets = await getSheetsClient();

    if (event.httpMethod === 'GET') {
      const res = await sheets.spreadsheets.values.get({
        spreadsheetId: SHEET_ID,
        range: RANGE,
      });
      const productos = rowsToProducts(res.data.values);
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ productos }),
      };
    }

    if (event.httpMethod === 'POST') {
      const body = JSON.parse(event.body || '{}');
      const { rowIndex, delta } = body;
      // delta positivo = reponer stock, delta negativo = descontar stock

      if (!rowIndex || typeof delta !== 'number') {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ error: 'Faltan datos: rowIndex y delta son obligatorios' }),
        };
      }

      // Leemos el valor actual de esa fila puntual para calcular el nuevo stock
      const current = await sheets.spreadsheets.values.get({
        spreadsheetId: SHEET_ID,
        range: `${SHEET_NAME}!C${rowIndex}`,
      });
      const stockActual = parseFloat(current.data.values?.[0]?.[0]) || 0;
      const nuevoStock = stockActual + delta;

      if (nuevoStock < 0) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ error: 'No hay suficiente stock para descontar esa cantidad' }),
        };
      }

      await sheets.spreadsheets.values.update({
        spreadsheetId: SHEET_ID,
        range: `${SHEET_NAME}!C${rowIndex}`,
        valueInputOption: 'RAW',
        requestBody: { values: [[nuevoStock]] },
      });

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ ok: true, nuevoStock }),
      };
    }

    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Metodo no permitido' }) };
  } catch (err) {
    console.error(err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Error del servidor', detail: err.message }),
    };
  }
};
