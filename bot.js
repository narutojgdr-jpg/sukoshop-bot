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
const DEFAULT_ADMIN = 7658392821;

const translations = {
  en: {
    welcome: 'Welcome to SukoShop!',
    products_btn: '🛒 Products',
    buy_btn: '💳 Buy',
    admin_btn: '⚙️ Admin',
    back: '◀️ Back',
    no_products: 'No products yet.',
    product_btn: '{emoji} {title} - R${price}',
    admin_panel: 'Admin Panel',
    add_product: '➕ Add Product',
    del_product: '🗑 Delete Product',
    add_stock: '📦 Add Stock',
    toggle_auto: '🔄 Toggle Auto',
    add_admin: '👤 Add Admin',
    list_admin: '👥 List Admins',
    no_permission: 'No permission.',
    send_title: 'Send the product TITLE:',
    send_desc: 'Description:',
    send_price: 'Price (number only):',
    send_emoji: 'Emoji (or - to skip):',
    send_banner: 'Send BANNER image (or -):',
    send_image: 'Send main image (or -):',
    send_auto: 'Auto delivery? (yes/no)',
    product_added: 'Product added! ID: {id}',
    product_details: '{emoji} {title}\n\nPrice: R${price}\nStock: {stock}\n\n{desc}',
    buy_now: '🛒 Buy Now',
    no_stock: 'Out of stock.',
    payment_soon: 'Payment coming soon. Contact admin.'
  },
  pt: {
    welcome: 'Bem-vindo a SukoShop!',
    products_btn: '🛒 Produtos',
    buy_btn: '💳 Comprar',
    admin_btn: '⚙️ Admin',
    back: '◀️ Voltar',
    no_products: 'Nenhum produto cadastrado.',
    product_btn: '{emoji} {title} - R${price}',
    admin_panel: 'Painel Admin',
    add_product: '➕ Adicionar Produto',
    del_product: '🗑 Remover Produto',
    add_stock: '📦 Adicionar Estoque',
    toggle_auto: '🔄 Toggle Auto',
    add_admin: '👤 Adicionar Admin',
    list_admin: '👥 Listar Admins',
    no_permission: 'Sem permissão.',
    send_title: 'Manda o TÍTULO do produto:',
    send_desc: 'Descrição:',
    send_price: 'Preço (só número):',
    send_emoji: 'Emoji (ou - pra pular):',
    send_banner: 'Manda o BANNER (ou -):',
    send_image: 'Manda a imagem principal (ou -):',
    send_auto: 'Entrega automática? (sim/não)',
    product_added: 'Produto adicionado! ID: {id}',
    product_details: '{emoji} {title}\n\nPreço: R${price}\nEstoque: {stock}\n\n{desc}',
    buy_now: '🛒 Comprar Agora',
    no_stock: 'Sem estoque.',
    payment_soon: 'Pagamento em breve. Contata o admin.'
  },
  es: {
    welcome: 'Bienvenido a SukoShop!',
    products_btn: '🛒 Productos',
    buy_btn: '💳 Comprar',
    admin_btn: '⚙️ Admin',
    back: '◀️ Atrás',
    no_products: 'No hay productos.',
    product_btn: '{emoji} {title} - R${price}',
    admin_panel: 'Panel Admin',
    add_product: '➕ Agregar Producto',
    del_product: '🗑 Eliminar',
    add_stock: '📦 Agregar Stock',
    toggle_auto: '🔄 Toggle Auto',
    add_admin: '👤 Agregar Admin',
    list_admin: '👥 Listar Admins',
    no_permission: 'Sin permiso.',
    send_title: 'Envía el TÍTULO:',
    send_desc: 'Descripción:',
    send_price: 'Precio (solo número):',
    send_emoji: 'Emoji (o -):',
    send_banner: 'Envía BANNER (o -):',
    send_image: 'Envía imagen principal (o -):',
    send_auto: '¿Entrega auto? (si/no)',
    product_added: 'Producto agregado! ID: {id}',
    product_details: '{emoji} {title}\n\nPrecio: R${price}\nStock: {stock}\n\n{desc}',
    buy_now: '🛒 Comprar Ahora',
    no_stock: 'Sin stock.',
    payment_soon: 'Pago próximamente. Contacta al admin.'
  }
};

function t(lang, key, vars = {}) {
  const code = (lang || 'en').toLowerCase().split('-')[0];
  const dict = translations[code] || translations.en;
  let text = dict[key] || translations.en[key] || key;
  for (const [k, v] of Object.entries(vars)) {
    text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
  }
  return text;
}

function loadDB() {
  try {
    if (fs.existsSync(DB_PATH)) return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch (e) {}
  return { admins: [DEFAULT_ADMIN], products: [], orders: [] };
}
function saveDB(d) { fs.writeFileSync(DB_PATH, JSON.stringify(d, null, 2)); }

let db = loadDB();
if (!db.admins.includes(DEFAULT_ADMIN)) { db.admins.push(DEFAULT_ADMIN); saveDB(db); }

function isAdmin(id) { return db.admins.includes(id); }

function mainMenu(lang, isAdm) {
  const rows = [
    [{ text: t(lang, 'products_btn'), callback_data: 'products' }],
    [{ text: t(lang, 'buy_btn'), callback_data: 'buy' }]
  ];
  if (isAdm) rows.push([{ text: t(lang, 'admin_btn'), callback_data: 'admin' }]);
  return { inline_keyboard: rows };
}

function productsKeyboard(lang) {
  if (db.products.length === 0) return { inline_keyboard: [[{ text: t(lang, 'back'), callback_data: 'main' }]] };
  const rows = db.products.map((p, i) => [{
    text: t(lang, 'product_btn', { emoji: p.emoji || '📦', title: p.title, price: p.price }),
    callback_data: `view_${i}`
  }]);
  rows.push([{ text: t(lang, 'back'), callback_data: 'main' }]);
  return { inline_keyboard: rows };
}

function productDetailKeyboard(lang, id) {
  return {
    inline_keyboard: [
      [{ text: t(lang, 'buy_now'), callback_data: `buy_${id}` }],
      [{ text: t(lang, 'back'), callback_data: 'products' }]
    ]
  };
}

function adminKeyboard(lang) {
  return {
    inline_keyboard: [
      [{ text: t(lang, 'add_product'), callback_data: 'addproduct' }],
      [{ text: t(lang, 'add_stock'), callback_data: 'addstock' }],
      [{ text: t(lang, 'toggle_auto'), callback_data: 'toggleauto' }],
      [{ text: t(lang, 'del_product'), callback_data: 'delproduct' }],
      [{ text: t(lang, 'list_admin'), callback_data: 'listadmin' }],
      [{ text: t(lang, 'back'), callback_data: 'main' }]
    ]
  };
}

app.post(`/webhook/${token}`, (req, res) => {
  bot.processUpdate(req.body);
  res.sendStatus(200);
});

bot.onText(/\/start/, (msg) => {
  const lang = msg.from.language_code;
  bot.sendMessage(msg.chat.id, t(lang, 'welcome'), {
    reply_markup: mainMenu(lang, isAdmin(msg.from.id))
  });
});

bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id;
  const msgId = query.message.message_id;
  const data = query.data;
  const lang = query.from.language_code;
  const userId = query.from.id;

  await bot.answerCallbackQuery(query.id);

  if (data === 'main') {
    return bot.editMessageText(t(lang, 'welcome'), {
      chat_id: chatId, message_id: msgId,
      reply_markup: mainMenu(lang, isAdmin(userId))
    });
  }

  if (data === 'products' || data === 'buy') {
    const text = db.products.length === 0 ? t(lang, 'no_products') : t(lang, 'products_btn');
    return bot.editMessageText(text, {
      chat_id: chatId, message_id: msgId,
      reply_markup: productsKeyboard(lang)
    });
  }

  if (data.startsWith('view_')) {
    const id = parseInt(data.split('_')[1]);
    const p = db.products[id];
    if (!p) return;
    const stock = p.stock_items ? p.stock_items.length : 0;
    const text = t(lang, 'product_details', {
      emoji: p.emoji || '📦',
      title: p.title,
      price: p.price,
      stock,
      desc: p.description
    });
    return bot.editMessageText(text, {
      chat_id: chatId, message_id: msgId,
      reply_markup: productDetailKeyboard(lang, id)
    });
  }

  if (data.startsWith('buy_')) {
    const id = parseInt(data.split('_')[1]);
    const p = db.products[id];
    if (!p) return;
    if (p.auto_delivery && (!p.stock_items || p.stock_items.length === 0)) {
      return bot.sendMessage(chatId, t(lang, 'no_stock'));
    }
    return bot.sendMessage(chatId, t(lang, 'payment_soon'));
  }

  if (data === 'admin') {
    if (!isAdmin(userId)) return bot.sendMessage(chatId, t(lang, 'no_permission'));
    return bot.editMessageText(t(lang, 'admin_panel'), {
      chat_id: chatId, message_id: msgId,
      reply_markup: adminKeyboard(lang)
    });
  }

  if (data === 'addproduct') {
    if (!isAdmin(userId)) return;
    userState[userId] = { step: 'title' };
    return bot.sendMessage(chatId, t(lang, 'send_title'));
  }

  if (data === 'listadmin') {
    if (!isAdmin(userId)) return;
    return bot.sendMessage(chatId, 'Admins:\n' + db.admins.join('\n'));
  }
});

const userState = {};

bot.on('message', (msg) => {
  const id = msg.from.id;
  const state = userState[id];
  if (!state || !isAdmin(id)) return;
  const lang = msg.from.language_code;
  const text = msg.text || '';
  const chatId = msg.chat.id;

  if (state.step === 'title') {
    state.title = text;
    state.step = 'description';
    bot.sendMessage(chatId, t(lang, 'send_desc'));
  } else if (state.step === 'description') {
    state.description = text;
    state.step = 'price';
    bot.sendMessage(chatId, t(lang, 'send_price'));
  } else if (state.step === 'price') {
    state.price = text;
    state.step = 'emoji';
    bot.sendMessage(chatId, t(lang, 'send_emoji'));
  } else if (state.step === 'emoji') {
    state.emoji = text === '-' ? '' : text;
    state.step = 'banner';
    bot.sendMessage(chatId, t(lang, 'send_banner'));
  } else if (state.step === 'banner') {
    if (msg.photo) state.banner = msg.photo[msg.photo.length - 1].file_id;
    state.step = 'image';
    bot.sendMessage(chatId, t(lang, 'send_image'));
  } else if (state.step === 'image') {
    if (msg.photo) state.image = msg.photo[msg.photo.length - 1].file_id;
    state.step = 'auto';
    bot.sendMessage(chatId, t(lang, 'send_auto'));
  } else if (state.step === 'auto') {
    state.auto_delivery = /^(s|y|sim|yes|si)/i.test(text);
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
    bot.sendMessage(chatId, t(lang, 'product_added', { id: db.products.length - 1 }), {
      reply_markup: mainMenu(lang, true)
    });
  }
});

app.listen(PORT, () => console.log(`Bot on ${PORT}`));

if (process.env.RENDER_EXTERNAL_URL) {
  const webhookUrl = `${process.env.RENDER_EXTERNAL_URL}/webhook/${token}`;
  bot.setWebHook(webhookUrl).then(() => console.log('Webhook set')).catch(console.error);
}