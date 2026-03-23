const { Client, LocalAuth } = require('whatsapp-web.js');
const express = require('express');
const qrcode = require('qrcode-terminal');

const app = express();
app.use(express.json());

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu'
    ]
  }
});

let isReady = false;
let qrCodeData = '';

client.on('qr', (qr) => {
  qrCodeData = qr;
  qrcode.generate(qr, { small: true });
  console.log('QR Code ready - scan with WhatsApp');
});

client.on('ready', () => {
  console.log('✅ WhatsApp connected and ready!');
  isReady = true;
});

client.on('disconnected', () => {
  console.log('WhatsApp disconnected');
  isReady = false;
});

// Send message endpoint
app.post('/send', async (req, res) => {
  const { phone, message } = req.body;
  if (!isReady) {
    return res.status(503).json({ error: 'WhatsApp not ready' });
  }
  try {
    const number = phone.replace(/[^0-9]/g, '');
    await client.sendMessage(`${number}@c.us`, message);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Check status
app.get('/status', (req, res) => {
  res.json({ ready: isReady });
});

// Get QR code
app.get('/qr', (req, res) => {
  if (isReady) {
    res.json({ status: 'already connected' });
  } else {
    res.json({ qr: qrCodeData });
  }
});

client.initialize();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
