const TelegramBot = require('node-telegram-bot-api');
const express = require('express');
const fs = require('fs');
const path = require('path');

const token = process.env.BOT_TOKEN;
if (!token) {
  console.error('BOT_TOKEN missing');
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: false });
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'db.json');

// Default admin
const DEFAULT_ADMIN = 7658392821;

function loadDB() {
  try {
    if (fs.existsSync(DB_PATH)) {
      return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    }
  } catch (e) {}
  return {
    admins: [DEFAULT_ADMIN],
    products: [],
    orders: []
  };
}

function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

let db = loadDB();
if (!db.admins.includes(DEFAULT_ADMIN)) {
  db.admins.push(DEFAULT_ADMIN);
  saveDB(db);
}

function isAdmin(id) {
  return db.admins.includes(id);
}

function getProductList() {
  if (db.products.length === 0) return 'Nenhum produto cadastrado.';
  return db.products.map((p, i) => {
    const stock = p.stock_items ? p.stock_items.length : 0;
    const auto = p.auto_delivery ? 'ON' : 'OFF';
    return `${p.emoji || '📦'} ${p.title}\nID: ${i}\nPreço: R$${p.price}\nEstoque: ${stock}\nEntrega auto: ${auto}`;
  }).join('\n\n');
}

// Webhook
app.post(`/webhook/${token}`, (req, res) => {
  bot.processUpdate(req.body);
  res.sendStatus(200);
});

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, 'Bem-vindo a SukoShop!\n\n/produtos - Ver produtos\n/comprar - Comprar\n\nAdmin: /admin');
});

bot.onText(/\/produtos/, (msg) => {
  bot.sendMessage(msg.chat.id, getProductList());
});

bot.onText(/\/admin/, (msg) => {
  const id = msg.from.id;
  if (!isAdmin(id)) return bot.sendMessage(msg.chat.id, 'Sem permissão.');
  bot.sendMessage(msg.chat.id, 
`Painel Admin\n\n` +
`/addproduto - Adicionar produto\n` +
`/editproduto <id> - Editar\n` +
`/delproduto <id> - Remover\n` +
`/addestoque <id> - Adicionar estoque (linhas)\n` +
`/toggleauto <id> - Liga/desliga entrega auto\n` +
`/addadmin <id> - Adicionar admin\n` +
`/listadmin - Listar admins\n` +
`/produtos - Ver lista`
  );
});

// Simple conversation state for adding product
const userState = {};

bot.onText(/\/addproduto/, (msg) => {
  const id = msg.from.id;
  if (!isAdmin(id)) return;
  userState[id] = { step: 'title' };
  bot.sendMessage(msg.chat.id, 'Manda o TÍTULO do produto:');
});

bot.on('message', (msg) => {
  const id = msg.from.id;
  const state = userState[id];
  if (!state || !isAdmin(id)) return;

  const text = msg.text || '';
  const chatId = msg.chat.id;

  if (state.step === 'title') {
    state.title = text;
    state.step = 'description';
    bot.sendMessage(chatId, 'Descrição:');
  } else if (state.step === 'description') {
    state.description = text;
    state.step = 'price';
    bot.sendMessage(chatId, 'Preço (só número, ex: 15.90):');
  } else if (state.step === 'price') {
    state.price = text;
    state.step = 'emoji';
    bot.sendMessage(chatId, 'Emoji (opcional, manda - se não quiser):');
  } else if (state.step === 'emoji') {
    state.emoji = text === '-' ? '' : text;
    state.step = 'banner';
    bot.sendMessage(chatId, 'Manda a imagem do BANNER (ou - pra pular):');
  } else if (state.step === 'banner') {
    if (msg.photo) {
      state.banner = msg.photo[msg.photo.length - 1].file_id;
    }
    state.step = 'image';
    bot.sendMessage(chatId, 'Manda a imagem principal (ou - pra pular):');
  } else if (state.step === 'image') {
    if (msg.photo) {
      state.image = msg.photo[msg.photo.length - 1].file_id;
    }
    state.step = 'auto';
    bot.sendMessage(chatId, 'Entrega automática? (sim/não)');
  } else if (state.step === 'auto') {
    state.auto_delivery = text.toLowerCase().startsWith('s');
    state.stock_items = [];
    db.products.push({
      title: state.title,
      description: state.description,
      price: state.price,
      emoji: state.emoji,
      banner: state.banner || null,
      image: state.image || null,
      auto_delivery: state.auto_delivery,
      stock_items: []
    });
    saveDB(db);
    delete userState[id];
    bot.sendMessage(chatId, 'Produto adicionado! ID: ' + (db.products.length - 1));
  }
});

bot.onText(/\/addestoque (\d+)/, (msg, match) => {
  const id = msg.from.id;
  if (!isAdmin(id)) return;
  const pid = parseInt(match[1]);
  if (!db.products[pid]) return bot.sendMessage(msg.chat.id, 'Produto não existe.');
  userState[id] = { step: 'stock', productId: pid };
  bot.sendMessage(msg.chat.id, 'Manda as linhas de estoque (uma por mensagem ou várias linhas). Manda /fim quando terminar.');
});

bot.onText(/\/fim/, (msg) => {
  const id = msg.from.id;
  const state = userState[id];
  if (state && state.step === 'stock') {
    delete userState[id];
    bot.sendMessage(msg.chat.id, 'Estoque atualizado. Total: ' + (db.products[state.productId].stock_items.length));
  }
});

// Capture stock lines
bot.on('message', (msg) => {
  const id = msg.from.id;
  const state = userState[id];
  if (!state || state.step !== 'stock' || !isAdmin(id)) return;
  if (msg.text && !msg.text.startsWith('/')) {
    const lines = msg.text.split('\n').map(l => l.trim()).filter(Boolean);
    db.products[state.productId].stock_items.push(...lines);
    saveDB(db);
    bot.sendMessage(msg.chat.id, `Adicionadas ${lines.length} linhas. Total agora: ${db.products[state.productId].stock_items.length}`);
  }
});

bot.onText(/\/toggleauto (\d+)/, (msg, match) => {
  const id = msg.from.id;
  if (!isAdmin(id)) return;
  const pid = parseInt(match[1]);
  if (!db.products[pid]) return bot.sendMessage(msg.chat.id, 'Produto não existe.');
  db.products[pid].auto_delivery = !db.products[pid].auto_delivery;
  saveDB(db);
  bot.sendMessage(msg.chat.id, `Entrega auto agora: ${db.products[pid].auto_delivery ? 'ON' : 'OFF'}`);
});

bot.onText(/\/delproduto (\d+)/, (msg, match) => {
  const id = msg.from.id;
  if (!isAdmin(id)) return;
  const pid = parseInt(match[1]);
  if (!db.products[pid]) return bot.sendMessage(msg.chat.id, 'Produto não existe.');
  db.products.splice(pid, 1);
  saveDB(db);
  bot.sendMessage(msg.chat.id, 'Produto removido.');
});

bot.onText(/\/addadmin (\d+)/, (msg, match) => {
  const id = msg.from.id;
  if (!isAdmin(id)) return;
  const newAdmin = parseInt(match[1]);
  if (!db.admins.includes(newAdmin)) {
    db.admins.push(newAdmin);
    saveDB(db);
  }
  bot.sendMessage(msg.chat.id, 'Admin adicionado: ' + newAdmin);
});

bot.onText(/\/listadmin/, (msg) => {
  const id = msg.from.id;
  if (!isAdmin(id)) return;
  bot.sendMessage(msg.chat.id, 'Admins:\n' + db.admins.join('\n'));
});

// Basic buy command
bot.onText(/\/comprar/, (msg) => {
  bot.sendMessage(msg.chat.id, 'Escolhe o produto pelo ID e manda /comprar <id>\n\n' + getProductList());
});

bot.onText(/\/comprar (\d+)/, (msg, match) => {
  const pid = parseInt(match[1]);
  const p = db.products[pid];
  if (!p) return bot.sendMessage(msg.chat.id, 'Produto não existe.');
  if (p.auto_delivery && p.stock_items.length === 0) {
    return bot.sendMessage(msg.chat.id, 'Sem estoque no momento.');
  }
  bot.sendMessage(msg.chat.id, 
`Produto: ${p.emoji || ''} ${p.title}\n` +
`Preço: R$${p.price}\n` +
`Descrição: ${p.description}\n\n` +
`Pagamento em breve. Por enquanto contata o admin.`
  );
});

app.listen(PORT, () => {
  console.log(`Bot rodando na porta ${PORT}`);
});

if (process.env.RENDER_EXTERNAL_URL) {
  const webhookUrl = `${process.env.RENDER_EXTERNAL_URL}/webhook/${token}`;
  bot.setWebHook(webhookUrl).then(() => {
    console.log('Webhook set:', webhookUrl);
  }).catch(err => console.error('Webhook error:', err));
}