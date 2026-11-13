const TelegramBot = require('node-telegram-bot-api');
const express = require('express');

const token = process.env.BOT_TOKEN;
if (!token) {
  console.error('BOT_TOKEN missing');
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: false });
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Webhook endpoint
app.post(`/webhook/${token}`, (req, res) => {
  bot.processUpdate(req.body);
  res.sendStatus(200);
});

bot.onText(/\/start/, (msg) => {
  bot.sendMessage(msg.chat.id, 'Bem-vindo a SukoShop!\n\nUse /produtos pra ver o que tem.');
});

bot.onText(/\/produtos/, (msg) => {
  bot.sendMessage(msg.chat.id, 'Produtos:\n\n- Spotify Premium\n- Gmail\n- Outros\n\nManda /comprar pra continuar.');
});

app.listen(PORT, () => {
  console.log(`Bot rodando na porta ${PORT}`);
});

// Set webhook on start (Render provides the URL)
if (process.env.RENDER_EXTERNAL_URL) {
  const webhookUrl = `${process.env.RENDER_EXTERNAL_URL}/webhook/${token}`;
  bot.setWebHook(webhookUrl).then(() => {
    console.log('Webhook set:', webhookUrl);
  }).catch(err => console.error('Webhook error:', err));
}