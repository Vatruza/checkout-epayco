require('dotenv').config();
const express = require('express');
const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public'));

const productos = {
  1: { name: 'Camiseta Negra', description: 'Algodón unisex', amount: 119000, taxBase: 100000, tax: 19000 },
  2: { name: 'Gorra', description: 'Gorra ajustable', amount: 59500, taxBase: 50000, tax: 9500 }
};

app.get('/productos', (req, res) => res.json(productos));

app.post('/sesion', async (req, res) => {
  try {
    const p = productos[req.body.id];
    if (!p) return res.status(400).json({ error: 'Producto inválido' });
    const basic = Buffer.from(process.env.PUBLIC_KEY + ':' + process.env.PRIVATE_KEY).toString('base64');
    const login = await fetch('https://apify.epayco.co/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + basic }
    }).then(r => r.json());
    const sesion = await fetch('https://apify.epayco.co/payment/session/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + login.token },
     body: JSON.stringify({
  checkout_version: '2', currency: 'COP', country: 'CO', lang: 'ES',
  //response: 'http://localhost:3000/response.html',
   response: 'https://ample-elitism-fragment.ngrok-free.dev/response.html',
   confirmation: 'https://ample-elitism-fragment.ngrok-free.dev/confirmacion',

  ...p
})

    }).then(r => r.json());
    res.json({ sessionId: sesion.data.sessionId });
  } catch (e) {
    res.status(500).json({ error: 'No se pudo crear la sesión' });
  }
});

const crypto = require('crypto');
const fs = require('fs');
const transacciones = {};

app.post('/confirmacion', (req, res) => {
  try {
    const d = req.body || {};

    // 1. Validar firma
    const cadena = [
      process.env.P_CUST_ID_CLIENTE, process.env.P_KEY,
      d.x_ref_payco, d.x_transaction_id, d.x_amount, d.x_currency_code
    ].join('^');
    const firma = crypto.createHash('sha256').update(cadena).digest('hex');
    if (firma !== d.x_signature) {
      console.error('Firma inválida');
      return res.status(400).send('Invalid signature');
    }

    // 2. Evitar duplicados (idempotencia)
    if (transacciones[d.x_transaction_id]) return res.status(200).send('OK');

    // 3. Procesar según estado
    const registro = {
      fecha: d.x_transaction_date,
      ref: d.x_ref_payco,
      transaccion: d.x_transaction_id,
      estado: d.x_response,
      valor: d.x_amount,
      moneda: d.x_currency_code,
      medio: d.x_franchise,
      motivo: d.x_response_reason_text,
      prueba: d.x_test_request
    };
    transacciones[d.x_transaction_id] = registro;

    // 4. Archivo de registro
    fs.appendFileSync('confirmaciones.txt', JSON.stringify(registro) + '\n');
    console.log('Confirmación recibida:', registro);

    res.status(200).send('OK');
  } catch (e) {
    console.error(e);
    res.status(500).send('Internal Server Error');
  }
});

app.get('/transacciones', (req, res) => res.json(transacciones));

const epayco = require('epayco-sdk-node')({
  apiKey: process.env.PUBLIC_KEY,
  privateKey: process.env.PRIVATE_KEY,
  lang: 'ES',
  test: true
});

const URL_BASE = 'https://ample-elitism-fragment.ngrok-free.dev';

// Medio 1: tarjeta de crédito (token -> cliente -> cobro)
app.post('/sdk/tarjeta', async (req, res) => {
  try {
    const b = req.body;
    const p = productos[b.id];
    if (!p) return res.status(400).json({ error: 'Producto inválido' });

    const token = await epayco.token.create({
      'card[number]': b.numero,
      'card[exp_year]': b.anio,
      'card[exp_month]': b.mes,
      'card[cvc]': b.cvc
    });
    if (!token.status) return res.status(400).json(token);

    const cliente = await epayco.customers.create({
      token_card: token.id,
      name: b.nombre, last_name: b.apellido, email: b.email,
      default: true, city: 'Bogota', address: 'Calle 1 # 2-3',
      phone: '3000000000', cell_phone: '3000000000'
    });
    if (!cliente.status) return res.status(400).json(cliente);

    const cobro = await epayco.charge.create({
      token_card: token.id,
      customer_id: cliente.data.customerId,
      doc_type: 'CC', doc_number: b.documento,
      name: b.nombre, last_name: b.apellido, email: b.email,
      bill: 'FAC-' + Date.now(),
      description: p.name,
      value: String(p.amount), tax: String(p.tax), tax_base: String(p.taxBase),
      currency: 'COP', dues: '1', ip: '190.000.000.000',
      url_response: URL_BASE + '/response.html',
      url_confirmation: URL_BASE + '/confirmacion',
      method_confirmation: 'POST',
      use_default_card_customer: true
    });
    res.json(cobro);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error en pago con tarjeta' });
  }
});

// Medio 2: PSE
app.get('/sdk/bancos', async (req, res) => {
  try { res.json(await epayco.bank.getBanks()); }
  catch (e) { res.status(500).json({ error: 'No se pudo listar bancos' }); }
});

app.post('/sdk/pse', async (req, res) => {
  try {
    const b = req.body;
    const p = productos[b.id];
    if (!p) return res.status(400).json({ error: 'Producto inválido' });

    const pago = await epayco.bank.create({
      bank: b.banco,
      invoice: 'PSE-' + Date.now(),
      description: p.name,
      value: String(p.amount), tax: String(p.tax), tax_base: String(p.taxBase),
      currency: 'COP',
      type_person: '0',
      doc_type: 'CC', doc_number: b.documento,
      name: b.nombre, last_name: b.apellido, email: b.email,
      country: 'CO', cell_phone: '3000000000',
      ip: '190.000.000.000',
      url_response: URL_BASE + '/response.html',
      url_confirmation: URL_BASE + '/confirmacion',
      method_confirmation: 'POST'
    });
    res.json(pago); // incluye la URL del banco a la que se redirige al cliente
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error en pago PSE' });
  }
});


app.listen(3000, () => console.log('http://localhost:3000'));
