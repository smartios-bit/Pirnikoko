const express = require('express');
const multer = require('multer');
const path = require('path');
const FormData = require('form-data');
const fetch = require('node-fetch').default;

const BOT_TOKEN = '8244894784:AAHBkU-acEFwq5atRdBkQAqhldOwvZsymb0';
const CHAT_ID   = '-1002703949173';

const app = express();
const upload = multer();

// Разрешаем CORS для доступа к API с других портов (если нужно)
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// Раздаём статические файлы из корня проекта.
app.use(express.static(__dirname));

// Обрабатываем запросы на главную страницу
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index (3).html'));
});

// Обрабатываем запросы на другие страницы
app.get('/premium', (req, res) => {
  res.sendFile(path.join(__dirname, 'premium.html'));
});

app.get('/packages', (req, res) => {
  res.sendFile(path.join(__dirname, 'packages.html'));
});

app.get('/stars_clickable', (req, res) => {
  res.sendFile(path.join(__dirname, 'stars_clickable.html'));
});

// Обрабатываем заказ через API
app.post('/api/order', upload.single('screenshot'), async (req, res) => {
  const {
    description = '',
    stars = '',
    price = '',
    username = '',
    recipientUsername = '',
    recipientId = '',
    buyerId = ''
  } = req.body || {};

  const item  = stars ? `${stars} ⭐` : (description || 'товар');
  const amount = price ? Number(price).toLocaleString('ru-RU') + ' сум' : '';
  const purchaseTime = new Date().toLocaleString('ru-RU', { timeZone: 'Asia/Tashkent' });

  let msg  = '🛍️ Новая покупка\n\n';
  msg     += `⏰ Время покупки: ${purchaseTime}\n`;
  msg     += `🎁 Товар: ${item}\n`;
  if (description) msg += `📄 Описание: ${description}\n`;
  msg     += `👤 Покупатель: @${username}`;
  if (buyerId) msg += ` (ID: ${buyerId})`;
  msg     += '\n';
  if (recipientUsername) {
    msg   += `🎯 Получатель: @${recipientUsername}`;
    if (recipientId) msg += ` (ID: ${recipientId})`;
    msg   += '\n';
  }
  if (amount) msg += `💰 Сумма: ${amount}\n`;

  let sent = false;
  if (req.file && BOT_TOKEN && CHAT_ID) {
    try {
      const form = new FormData();
      form.append('chat_id', CHAT_ID);
      form.append('caption', msg);
      form.append('photo', req.file.buffer, {
        filename: req.file.originalname || 'screenshot.png',
        contentType: req.file.mimetype || 'application/octet-stream'
      });
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
        method: 'POST',
        body: form,
        headers: form.getHeaders()
      });
      sent = true;
    } catch (err) {
      console.error('Failed to send photo to Telegram:', err);
    }
  }
  if (!sent && BOT_TOKEN && CHAT_ID) {
    const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage?chat_id=${CHAT_ID}&text=${encodeURIComponent(msg)}`;
    try {
      await fetch(url);
    } catch (err) {
      console.error('Failed to send message to Telegram:', err);
    }
  }
  res.json({ success: true });
});

// Запуск сервера
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Order API server listening on port ${PORT}`);
});
