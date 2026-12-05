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
const WALLETS = {
  bep20: '0xe6b7001938e1657fdad55c6de4172fe01f1d30ec',
  trc20: 'TZD8uUSvEchA2qAjdPUZW5RNMdUT369WWh',
  erc20: '0xe6b7001938e1657fdad55c6de4172fe01f1d30ec',
  solana: 'DHtaWtULgLBpRpkjDPQSpPEXmieDef5NCu4kM1CXUZWq'
};

function generateUniqueAmount(basePrice) {
  const base = parseFloat(basePrice) || 0;
  const rand = Math.floor(Math.random() * 900) + 100; // 100-999
  // Format: X.0XXX  (ex: 3.0245)
  return (Math.floor(base) + (rand / 10000)).toFixed(4);
}

const translations = {
  en: {
    welcome: 'Welcome to SukoShop!',
    welcome_full: '👋 Welcome, <b>{name}</b>!\n\n👤 {username}\n🆔 <code>{id}</code>\n💰 Balance: {balance} USDT\n📦 Total spent: {spent} USDT\n\nChoose an option below 👇',
    products_btn: '🎁 Products',
    orders_btn: '📋 My Orders',
    support_btn: '💬 Support',
    deposit_btn: '💳 Deposit',
    language_btn: '🇬🇧 Language',
    admin_btn: '⚙️ Admin',
    back: '◀️ Back',
    no_products: 'No products yet.',
    product_btn: '{emoji} {title} - ${price}',
    admin_panel: 'Admin Panel',
    add_product: '➕ Add Product',
    del_product: '🗑 Delete Product',
    add_stock: '📦 Add Stock',
    toggle_auto: '🔄 Toggle Auto',
    list_admin: '👥 List Admins',
    no_permission: 'No permission.',
    send_title: 'Send the product TITLE:',
    send_desc: 'Description:',
    send_price: 'Price in USD (number only):',
    send_emoji: 'Emoji (or - to skip):',
    send_banner: 'Send BANNER image (or -):',
    send_image: 'Send main product image (or -):',
    image_received: '✅ Image received!',
    send_auto: 'Auto delivery? (yes/no)',
    product_added: 'Product added! ID: {id}',
    product_details: '{emoji} <b>{title}</b>\n\n💰 <b>Price:</b> ${price} USD\n📦 <b>Stock:</b> {stock}\n\n{desc}',
    buy_now: '🛒 Buy Now',
    no_stock: 'Out of stock.',
    payment_soon: 'Payment coming soon. Contact admin.',
    send_proof: 'Send the TXID of the payment:',
    order_created: 'Order created! Waiting for admin confirmation.\nOrder ID: {id}\nAmount: {amount} USDT',
    payment_info: '💳 Payment Info\n\nProduct: {title}\nNetwork: {network}\nExact amount: {amount} USDT\nWallet: `{wallet}`\n\n⚠️ Send EXACTLY this amount on the correct network.\nAfter payment, send the TXID here.',
    choose_network: 'Choose the network:',
    order_confirmed: '✅ Order #{id} confirmed! Delivery sent.',
    order_rejected: '❌ Order #{id} rejected.',
    stock_added: 'Stock added!',
    product_deleted: 'Product deleted.',
    choose_product: 'Choose a product:',
    send_stock_item: 'Send the stock item (text or photo):',
    auto_toggled: 'Auto delivery toggled.'
  },
  es: {
    welcome: '¡Bienvenido a SukoShop!',
    welcome_full: '👋 Bienvenido, <b>{name}</b>!\n\n👤 {username}\n🆔 <code>{id}</code>\n💰 Balance: {balance} USDT\n📦 Total gastado: {spent} USDT\n\nElige una opción 👇',
    products_btn: '🎁 Productos',
    orders_btn: '📋 Mis Pedidos',
    support_btn: '💬 Soporte',
    deposit_btn: '💳 Depositar',
    language_btn: '🇪🇸 Idioma',
    admin_btn: '⚙️ Admin',
    back: '◀️ Atrás',
    no_products: 'No hay productos.',
    product_btn: '{emoji} {title} - ${price}',
    admin_panel: 'Panel Admin',
    add_product: '➕ Agregar Producto',
    del_product: '🗑 Eliminar',
    add_stock: '📦 Agregar Stock',
    toggle_auto: '🔄 Toggle Auto',
    list_admin: '👥 Listar Admins',
    no_permission: 'Sin permiso.',
    send_title: 'Envía el TÍTULO:',
    send_desc: 'Descripción:',
    send_price: 'Precio en USD (solo número):',
    send_emoji: 'Emoji (o -):',
    send_banner: 'Envía BANNER (o -):',
    send_image: 'Envía la imagen principal (o -):',
    image_received: '✅ ¡Imagen recibida!',
    send_auto: '¿Entrega auto? (si/no)',
    product_added: 'Producto agregado! ID: {id}',
    product_details: '{emoji} <b>{title}</b>\n\n💰 <b>Precio:</b> ${price} USD\n📦 <b>Stock:</b> {stock}\n\n{desc}',
    buy_now: '🛒 Comprar Ahora',
    no_stock: 'Sin stock.',
    payment_soon: 'Pago próximamente. Contacta al admin.',
    send_proof: 'Envía el TXID del pago:',
    order_created: 'Pedido creado! Esperando confirmación del admin.\nID: {id}\nMonto: {amount} USDT',
    payment_info: '💳 Info de Pago\n\nProducto: {title}\nRed: {network}\nMonto exacto: {amount} USDT\nWallet: `{wallet}`\n\n⚠️ Envía EXACTAMENTE este monto en la red correcta.\nDespués del pago, manda el TXID aquí.',
    choose_network: 'Elige la red:',
    order_confirmed: '✅ Pedido #{id} confirmado!',
    order_rejected: '❌ Pedido #{id} rechazado.',
    stock_added: 'Stock agregado!',
    product_deleted: 'Producto eliminado.',
    choose_product: 'Elige un producto:',
    send_stock_item: 'Envía el item de stock (texto o foto):',
    auto_toggled: 'Entrega automática cambiada.'
  },
  ru: {
    welcome: 'Добро пожаловать в SukoShop!',
    welcome_full: '👋 Добро пожаловать, <b>{name}</b>!\n\n👤 {username}\n🆔 <code>{id}</code>\n💰 Баланс: {balance} USDT\n📦 Всего потрачено: {spent} USDT\n\nВыберите опцию 👇',
    products_btn: '🎁 Товары',
    orders_btn: '📋 Мои заказы',
    support_btn: '💬 Поддержка',
    deposit_btn: '💳 Пополнить',
    language_btn: '🇷🇺 Язык',
    admin_btn: '⚙️ Админ',
    back: '◀️ Назад',
    no_products: 'Товаров пока нет.',
    product_btn: '{emoji} {title} - ${price}',
    admin_panel: 'Панель админа',
    add_product: '➕ Добавить товар',
    del_product: '🗑 Удалить',
    add_stock: '📦 Добавить сток',
    toggle_auto: '🔄 Авто-выдача',
    list_admin: '👥 Админы',
    no_permission: 'Нет доступа.',
    send_title: 'Отправьте НАЗВАНИЕ:',
    send_desc: 'Описание:',
    send_price: 'Цена в USD (только число):',
    send_emoji: 'Эмодзи (или -):',
    send_banner: 'Баннер (или -):',
    send_image: 'Основное изображение (или -):',
    image_received: '✅ Изображение получено!',
    send_auto: 'Авто-выдача? (да/нет)',
    product_added: 'Товар добавлен! ID: {id}',
    product_details: '{emoji} <b>{title}</b>\n\n💰 <b>Цена:</b> ${price} USD\n📦 <b>Сток:</b> {stock}\n\n{desc}',
    buy_now: '🛒 Купить сейчас',
    no_stock: 'Нет в наличии.',
    payment_soon: 'Оплата скоро. Свяжитесь с админом.',
    send_proof: 'Отправьте TXID:',
    order_created: 'Заказ создан! Ожидание подтверждения.\nID: {id}\nСумма: {amount} USDT',
    payment_info: '💳 Оплата\n\nТовар: {title}\nСеть: {network}\nТочная сумма: {amount} USDT\nКошелек: `{wallet}`\n\n⚠️ Отправьте ТОЧНО эту сумму.\nПосле оплаты пришлите TXID.',
    choose_network: 'Выберите сеть:',
    order_confirmed: '✅ Заказ #{id} подтверждён!',
    order_rejected: '❌ Заказ #{id} отклонён.',
    stock_added: 'Сток добавлен!',
    product_deleted: 'Товар удалён.',
    choose_product: 'Выберите товар:',
    send_stock_item: 'Отправьте элемент стока:',
    auto_toggled: 'Авто-выдача изменена.'
  },
  zh: {
    welcome: '欢迎来到 SukoShop!',
    welcome_full: '👋 欢迎, <b>{name}</b>!\n\n👤 {username}\n🆔 <code>{id}</code>\n💰 余额: {balance} USDT\n📦 总消费: {spent} USDT\n\n选择一个选项 👇',
    products_btn: '🎁 产品',
    orders_btn: '📋 我的订单',
    support_btn: '💬 支持',
    deposit_btn: '💳 充值',
    language_btn: '🇨🇳 语言',
    admin_btn: '⚙️ 管理',
    back: '◀️ 返回',
    no_products: '暂无产品。',
    product_btn: '{emoji} {title} - ${price}',
    admin_panel: '管理面板',
    add_product: '➕ 添加产品',
    del_product: '🗑 删除',
    add_stock: '📦 添加库存',
    toggle_auto: '🔄 自动发货',
    list_admin: '👥 管理员',
    no_permission: '无权限。',
    send_title: '发送产品标题:',
    send_desc: '描述:',
    send_price: '价格（美元，仅数字）:',
    send_emoji: '表情符号（或 -）:',
    send_banner: '发送横幅图片（或 -）:',
    send_image: '发送主图（或 -）:',
    image_received: '✅ 图片已收到!',
    send_auto: '自动发货？(是/否)',
    product_added: '产品已添加! ID: {id}',
    product_details: '{emoji} <b>{title}</b>\n\n💰 <b>价格:</b> ${price} USD\n📦 <b>库存:</b> {stock}\n\n{desc}',
    buy_now: '🛒 立即购买',
    no_stock: '无库存。',
    payment_soon: '付款即将推出。联系管理员。',
    send_proof: '发送 TXID:',
    order_created: '订单已创建! 等待确认。\nID: {id}\n金额: {amount} USDT',
    payment_info: '💳 付款信息\n\n产品: {title}\n网络: {network}\n精确金额: {amount} USDT\n钱包: `{wallet}`\n\n⚠️ 请发送准确金额。\n付款后发送 TXID。',
    choose_network: '选择网络:',
    order_confirmed: '✅ 订单 #{id} 已确认!',
    order_rejected: '❌ 订单 #{id} 已拒绝。',
    stock_added: '库存已添加!',
    product_deleted: '产品已删除。',
    choose_product: '选择产品:',
    send_stock_item: '发送库存项目:',
    auto_toggled: '自动发货已切换。'
  },
  vi: {
    welcome: 'Chào mừng đến SukoShop!',
    welcome_full: '👋 Chào mừng, <b>{name}</b>!\n\n👤 {username}\n🆔 <code>{id}</code>\n💰 Số dư: {balance} USDT\n📦 Tổng chi: {spent} USDT\n\nChọn một tùy chọn 👇',
    products_btn: '🎁 Sản phẩm',
    orders_btn: '📋 Đơn hàng của tôi',
    support_btn: '💬 Hỗ trợ',
    deposit_btn: '💳 Nạp tiền',
    language_btn: '🇻🇳 Ngôn ngữ',
    admin_btn: '⚙️ Admin',
    back: '◀️ Quay lại',
    no_products: 'Chưa có sản phẩm.',
    product_btn: '{emoji} {title} - ${price}',
    admin_panel: 'Bảng quản trị',
    add_product: '➕ Thêm sản phẩm',
    del_product: '🗑 Xóa',
    add_stock: '📦 Thêm kho',
    toggle_auto: '🔄 Tự động giao',
    list_admin: '👥 Admin',
    no_permission: 'Không có quyền.',
    send_title: 'Gửi TIÊU ĐỀ sản phẩm:',
    send_desc: 'Mô tả:',
    send_price: 'Giá bằng USD (chỉ số):',
    send_emoji: 'Emoji (hoặc -):',
    send_banner: 'Gửi BANNER (hoặc -):',
    send_image: 'Gửi ảnh chính (hoặc -):',
    image_received: '✅ Đã nhận ảnh!',
    send_auto: 'Giao hàng tự động? (có/không)',
    product_added: 'Đã thêm sản phẩm! ID: {id}',
    product_details: '{emoji} <b>{title}</b>\n\n💰 <b>Giá:</b> ${price} USD\n📦 <b>Kho:</b> {stock}\n\n{desc}',
    buy_now: '🛒 Mua ngay',
    no_stock: 'Hết hàng.',
    payment_soon: 'Thanh toán sắp có. Liên hệ admin.',
    send_proof: 'Gửi TXID:',
    order_created: 'Đơn hàng đã tạo! Chờ xác nhận.\nID: {id}\nSố tiền: {amount} USDT',
    payment_info: '💳 Thông tin thanh toán\n\nSản phẩm: {title}\nMạng: {network}\nSố tiền chính xác: {amount} USDT\nVí: `{wallet}`\n\n⚠️ Gửi ĐÚNG số tiền này.\nSau khi thanh toán, gửi TXID.',
    choose_network: 'Chọn mạng:',
    order_confirmed: '✅ Đơn #{id} đã xác nhận!',
    order_rejected: '❌ Đơn #{id} bị từ chối.',
    stock_added: 'Đã thêm kho!',
    product_deleted: 'Đã xóa sản phẩm.',
    choose_product: 'Chọn sản phẩm:',
    send_stock_item: 'Gửi mục kho:',
    auto_toggled: 'Đã đổi giao hàng tự động.'
  }
};

function t(lang, key, vars = {}) {
  const code = (lang || 'en').toLowerCase().split('-')[0];
  const dict = translations[code] || translations.en;
  let text = dict[key] || translations.en[key] || key;
  for (const [k, v] of Object.entries(vars)) {
    text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
  }
  return text;
}

function loadDB() {
  try {
    if (fs.existsSync(DB_PATH)) return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch (e) {}
  return { admins: [DEFAULT_ADMIN], products: [], orders: [], users: {} };
}
function saveDB(d) { 
  try { fs.writeFileSync(DB_PATH, JSON.stringify(d, null, 2)); } catch(e) { console.error(e); }
}

let db = loadDB();
if (!db.admins.includes(DEFAULT_ADMIN)) { db.admins.push(DEFAULT_ADMIN); saveDB(db); }
if (!db.users) db.users = {};

function getUser(id) {
  const key = String(id);
  if (!db.users[key]) {
    db.users[key] = { balance: 0, totalSpent: 0 };
    saveDB(db);
  }
  return db.users[key];
}

function mainMenu(lang, isAdm, userId) {
  const rows = [
    [{ text: t(lang, 'products_btn'), callback_data: 'products' }],
    [
      { text: t(lang, 'orders_btn'), callback_data: 'orders' },
      { text: t(lang, 'support_btn'), url: 'https://t.me/sukodeuva' }
    ],
    [
      { text: t(lang, 'deposit_btn'), callback_data: 'deposit' },
      { text: t(lang, 'language_btn'), callback_data: 'language' }
    ]
  ];
  if (isAdm) rows.push([{ text: t(lang, 'admin_btn'), callback_data: 'admin' }]);
  return { inline_keyboard: rows };
}

function welcomeText(lang, from) {
  try {
    const u = getUser(from.id);
    const name = from.first_name || from.username || 'User';
    const username = from.username ? `@${from.username}` : '-';
    const balance = Number(u.balance || 0).toFixed(2);
    const spent = Number(u.totalSpent || 0).toFixed(2);
    return t(lang, 'welcome_full', {
      name,
      username,
      id: from.id,
      balance,
      spent
    });
  } catch (e) {
    console.error('welcomeText error:', e.message);
    return 'Welcome!';
  }
}

function productsKeyboard(lang) {
  if (!db.products.length) return { inline_keyboard: [[{ text: t(lang, 'back'), callback_data: 'main' }]] };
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

function productSelectKeyboard(prefix, lang) {
  if (!db.products.length) return { inline_keyboard: [[{ text: t(lang, 'back'), callback_data: 'admin' }]] };
  const rows = db.products.map((p, i) => [{
    text: `${p.emoji || '📦'} ${p.title}`,
    callback_data: `${prefix}_${i}`
  }]);
  rows.push([{ text: t(lang, 'back'), callback_data: 'admin' }]);
  return { inline_keyboard: rows };
}

const userState = {};

app.get('/', (req, res) => res.send('SukoShop bot online'));
app.get('/health', (req, res) => res.send('ok'));

app.post(`/webhook/${token}`, (req, res) => {
  console.log('Webhook hit');
  bot.processUpdate(req.body);
  res.sendStatus(200);
});

app.listen(PORT, () => {
  console.log(`Bot listening on ${PORT}`);
  if (process.env.RENDER_EXTERNAL_URL) {
    const webhookUrl = `${process.env.RENDER_EXTERNAL_URL}/webhook/${token}`;
    setTimeout(() => {
      bot.setWebHook(webhookUrl)
        .then(() => console.log('Webhook OK:', webhookUrl))
        .catch(err => console.error('setWebHook failed:', err.message));
    }, 5000);
  } else {
    console.log('RENDER_EXTERNAL_URL not set');
  }
});

bot.onText(/\/start/, async (msg) => {
  try {
    const lang = msg.from.language_code || 'en';
    const text = welcomeText(lang, msg.from);
    console.log('Sending start to', msg.from.id, 'text length:', text.length);
    await bot.sendMessage(msg.chat.id, text, {
      parse_mode: 'HTML',
      reply_markup: mainMenu(lang, isAdmin(msg.from.id))
    });
    console.log('Start sent OK');
  } catch (e) {
    console.error('Start error:', e.message);
    bot.sendMessage(msg.chat.id, 'Welcome to SukoShop!', {
      reply_markup: mainMenu(msg.from.language_code || 'en', isAdmin(msg.from.id))
    }).catch(() => {});
  }
});

bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id;
  const msgId = query.message.message_id;
  const data = query.data;
  const lang = query.from.language_code;
  const userId = query.from.id;

  await bot.answerCallbackQuery(query.id).catch(() => {});

  try {
    if (data === 'main') {
      return bot.editMessageText(welcomeText(lang, query.from), {
        chat_id: chatId, message_id: msgId,
        parse_mode: 'HTML',
        reply_markup: mainMenu(lang, isAdmin(userId), userId)
      });
    }

    if (data === 'orders') {
      const userOrders = db.orders.filter(o => o.userId === userId);
      if (!userOrders.length) return bot.sendMessage(chatId, t(lang, 'no_orders') || 'No orders yet.');
      const text = userOrders.slice(-5).map(o => `#${o.id} - ${o.status} - ${o.amount || '?'} USDT`).join('\n');
      return bot.sendMessage(chatId, text);
    }

    if (data === 'deposit') {
      return bot.sendMessage(chatId, t(lang, 'deposit_soon') || 'Deposit coming soon. Contact support.');
    }

    if (data === 'language') {
      const kb = {
        inline_keyboard: [
          [{ text: 'English', callback_data: 'setlang_en' }, { text: 'Español', callback_data: 'setlang_es' }],
          [{ text: 'Русский', callback_data: 'setlang_ru' }, { text: '中文', callback_data: 'setlang_zh' }],
          [{ text: 'Tiếng Việt', callback_data: 'setlang_vi' }],
          [{ text: t(lang, 'back'), callback_data: 'main' }]
        ]
      };
      return bot.sendMessage(chatId, 'Choose language:', { reply_markup: kb });
    }

    if (data.startsWith('setlang_')) {
      const newLang = data.split('_')[1];
      // store preferred lang if wanted later
      return bot.sendMessage(chatId, `Language set to ${newLang}. Restart /start to see.`);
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
        desc: p.description || ''
      });
      const keyboard = productDetailKeyboard(lang, id);
      if (p.image) {
        try {
          await bot.deleteMessage(chatId, msgId).catch(() => {});
          return bot.sendPhoto(chatId, p.image, {
            caption: text,
            parse_mode: 'HTML',
            reply_markup: keyboard
          });
        } catch (e) {}
      }
      return bot.editMessageText(text, {
        chat_id: chatId, message_id: msgId,
        parse_mode: 'HTML',
        reply_markup: keyboard
      }).catch(() => bot.sendMessage(chatId, text, { parse_mode: 'HTML', reply_markup: keyboard }));
    }

    if (data.startsWith('buy_')) {
      const id = parseInt(data.split('_')[1]);
      const p = db.products[id];
      if (!p) return;
      if (p.auto_delivery && (!p.stock_items || p.stock_items.length === 0)) {
        return bot.sendMessage(chatId, t(lang, 'no_stock'));
      }
      userState[userId] = { step: 'choose_network', productId: id };
      const keyboard = {
        inline_keyboard: [
          [{ text: 'BEP20 (BSC)', callback_data: `net_bep20_${id}` }],
          [{ text: 'TRC20 (Tron)', callback_data: `net_trc20_${id}` }],
          [{ text: 'ERC20 (Ethereum)', callback_data: `net_erc20_${id}` }],
          [{ text: 'Solana', callback_data: `net_solana_${id}` }],
          [{ text: t(lang, 'back'), callback_data: 'products' }]
        ]
      };
      return bot.sendMessage(chatId, t(lang, 'choose_network'), { reply_markup: keyboard });
    }

    if (data.startsWith('net_')) {
      const parts = data.split('_');
      const network = parts[1];
      const id = parseInt(parts[2]);
      const p = db.products[id];
      if (!p || !WALLETS[network]) return;
      const uniqueAmount = generateUniqueAmount(p.price);
      userState[userId] = { step: 'txid', productId: id, amount: uniqueAmount, network };
      const info = t(lang, 'payment_info', {
        title: p.title,
        network: network.toUpperCase(),
        amount: uniqueAmount,
        wallet: WALLETS[network]
      });
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(WALLETS[network])}`;
      try {
        await bot.sendPhoto(chatId, qrUrl, {
          caption: info,
          parse_mode: 'Markdown',
          reply_markup: {
            inline_keyboard: [[{ text: '✅ Já paguei, enviar TXID', callback_data: `paid_${id}` }]]
          }
        });
      } catch (e) {
        await bot.sendMessage(chatId, info, { parse_mode: 'Markdown' });
      }
      userState[userId] = { step: 'txid', productId: id, amount: uniqueAmount, network };
      return;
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

    if (data === 'addstock') {
      if (!isAdmin(userId)) return;
      return bot.editMessageText(t(lang, 'choose_product'), {
        chat_id: chatId, message_id: msgId,
        reply_markup: productSelectKeyboard('stock', lang)
      });
    }

    if (data.startsWith('stock_')) {
      if (!isAdmin(userId)) return;
      const id = parseInt(data.split('_')[1]);
      userState[userId] = { step: 'stock_item', productId: id };
      return bot.sendMessage(chatId, t(lang, 'send_stock_item'));
    }

    if (data === 'delproduct') {
      if (!isAdmin(userId)) return;
      return bot.editMessageText(t(lang, 'choose_product'), {
        chat_id: chatId, message_id: msgId,
        reply_markup: productSelectKeyboard('del', lang)
      });
    }

    if (data.startsWith('del_')) {
      if (!isAdmin(userId)) return;
      const id = parseInt(data.split('_')[1]);
      if (db.products[id]) {
        db.products.splice(id, 1);
        saveDB(db);
        return bot.sendMessage(chatId, t(lang, 'product_deleted'));
      }
    }

    if (data === 'toggleauto') {
      if (!isAdmin(userId)) return;
      return bot.editMessageText(t(lang, 'choose_product'), {
        chat_id: chatId, message_id: msgId,
        reply_markup: productSelectKeyboard('auto', lang)
      });
    }

    if (data.startsWith('auto_')) {
      if (!isAdmin(userId)) return;
      const id = parseInt(data.split('_')[1]);
      if (db.products[id]) {
        db.products[id].auto_delivery = !db.products[id].auto_delivery;
        saveDB(db);
        return bot.sendMessage(chatId, t(lang, 'auto_toggled'));
      }
    }

    if (data === 'listadmin') {
      if (!isAdmin(userId)) return;
      return bot.sendMessage(chatId, 'Admins:\n' + db.admins.join('\n'));
    }

    // Admin order actions
    if (data.startsWith('confirm_')) {
      if (!isAdmin(userId)) return;
      const orderId = parseInt(data.split('_')[1]);
      const order = db.orders.find(o => o.id === orderId);
      if (order && order.status === 'pending') {
        order.status = 'confirmed';
        saveDB(db);
        const p = db.products[order.productId];
        let delivery = 'Manual delivery - contact admin';
        if (p && p.auto_delivery && p.stock_items && p.stock_items.length) {
          delivery = p.stock_items.shift();
          saveDB(db);
        }
        await bot.sendMessage(order.userId, t(order.lang || 'en', 'order_confirmed', { id: orderId }) + '\n\n' + delivery);
        await bot.sendMessage(chatId, `Order #${orderId} confirmed.`);
      }
    }

    if (data.startsWith('reject_')) {
      if (!isAdmin(userId)) return;
      const orderId = parseInt(data.split('_')[1]);
      const order = db.orders.find(o => o.id === orderId);
      if (order) {
        order.status = 'rejected';
        saveDB(db);
        await bot.sendMessage(order.userId, t(order.lang || 'en', 'order_rejected', { id: orderId }));
        await bot.sendMessage(chatId, `Order #${orderId} rejected.`);
      }
    }

  } catch (e) {
    console.error(e);
  }
});

bot.on('message', async (msg) => {
  const id = msg.from.id;
  const state = userState[id];
  const lang = msg.from.language_code;
  const chatId = msg.chat.id;
  const text = msg.text || '';

  if (!state) return;

  try {
    if (state.step === 'txid') {
      const orderId = db.orders.length + 1;
      const order = {
        id: orderId,
        userId: id,
        productId: state.productId,
        amount: state.amount,
        network: state.network,
        status: 'pending',
        txid: text.trim(),
        lang,
        date: new Date().toISOString()
      };
      db.orders.push(order);
      saveDB(db);
      delete userState[id];

      await bot.sendMessage(chatId, t(lang, 'order_created', { id: orderId, amount: state.amount }));

      // Notify admins
      const p = db.products[state.productId];
      const notifyText = `🆕 New Order #${orderId}\nUser: ${id}\nProduct: ${p ? p.title : state.productId}\nNetwork: ${(state.network || '').toUpperCase()}\nAmount: ${state.amount} USDT\nTXID: ${order.txid}`;
      const keyboard = {
        inline_keyboard: [
          [{ text: '✅ Confirm', callback_data: `confirm_${orderId}` }, { text: '❌ Reject', callback_data: `reject_${orderId}` }]
        ]
      };
      for (const admin of db.admins) {
        await bot.sendMessage(admin, notifyText, { reply_markup: keyboard }).catch(() => {});
      }
      return;
    }

    if (!isAdmin(id)) return;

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
      if (msg.photo) {
        state.banner = msg.photo[msg.photo.length - 1].file_id;
        bot.sendMessage(chatId, t(lang, 'image_received'));
      }
      state.step = 'image';
      bot.sendMessage(chatId, t(lang, 'send_image'));
    } else if (state.step === 'image') {
      if (msg.photo) {
        state.image = msg.photo[msg.photo.length - 1].file_id;
        bot.sendMessage(chatId, t(lang, 'image_received'));
      }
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
    } else if (state.step === 'stock_item') {
      const item = msg.photo ? msg.photo[msg.photo.length - 1].file_id : text;
      if (!db.products[state.productId].stock_items) db.products[state.productId].stock_items = [];
      db.products[state.productId].stock_items.push(item);
      saveDB(db);
      delete userState[id];
      bot.sendMessage(chatId, t(lang, 'stock_added'));
    }
  } catch (e) {
    console.error(e);
  }
});

// server starts above
