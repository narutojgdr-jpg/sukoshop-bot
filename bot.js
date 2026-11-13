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
    welcome: 'Welcome to SukoShop!\n\n/products - View products\n/buy - Buy\n\nAdmin: /admin',
    products: 'Products',
    no_products: 'No products yet.',
    product_line: '{emoji} {title}\nID: {id}\nPrice: R${price}\nStock: {stock}\nAuto delivery: {auto}',
    admin_panel: 'Admin Panel\n\n/addproduct - Add product\n/delproduct <id> - Delete\n/addstock <id> - Add stock\n/toggleauto <id> - Toggle auto delivery\n/addadmin <id> - Add admin\n/listadmin - List admins\n/products - List',
    no_permission: 'No permission.',
    send_title: 'Send the product TITLE:',
    send_desc: 'Description:',
    send_price: 'Price (number only, ex: 15.90):',
    send_emoji: 'Emoji (optional, send - to skip):',
    send_banner: 'Send BANNER image (or - to skip):',
    send_image: 'Send main image (or - to skip):',
    send_auto: 'Auto delivery? (yes/no)',
    product_added: 'Product added! ID: {id}',
    send_stock: 'Send stock lines (one per message or multiple lines). Send /done when finished.',
    stock_updated: 'Stock updated. Total: {total}',
    stock_added: 'Added {count} lines. Total now: {total}',
    auto_now: 'Auto delivery now: {status}',
    product_removed: 'Product removed.',
    admin_added: 'Admin added: {id}',
    admins: 'Admins:',
    choose_product: 'Choose product by ID and send /buy <id>\n\n',
    product_not_found: 'Product does not exist.',
    no_stock: 'Out of stock.',
    product_details: 'Product: {emoji} {title}\nPrice: R${price}\nDescription: {desc}\n\nPayment coming soon. Contact admin for now.',
    done: '/done'
  },
  es: {
    welcome: 'Bienvenido a SukoShop!\n\n/products - Ver productos\n/buy - Comprar\n\nAdmin: /admin',
    products: 'Productos',
    no_products: 'No hay productos aún.',
    product_line: '{emoji} {title}\nID: {id}\nPrecio: R${price}\nStock: {stock}\nEntrega auto: {auto}',
    admin_panel: 'Panel Admin\n\n/addproduct - Agregar producto\n/delproduct <id> - Eliminar\n/addstock <id> - Agregar stock\n/toggleauto <id> - Alternar entrega auto\n/addadmin <id> - Agregar admin\n/listadmin - Listar admins\n/products - Lista',
    no_permission: 'Sin permiso.',
    send_title: 'Envía el TÍTULO del producto:',
    send_desc: 'Descripción:',
    send_price: 'Precio (solo número, ej: 15.90):',
    send_emoji: 'Emoji (opcional, envía - para omitir):',
    send_banner: 'Envía imagen de BANNER (o - para omitir):',
    send_image: 'Envía imagen principal (o - para omitir):',
    send_auto: '¿Entrega automática? (si/no)',
    product_added: 'Producto agregado! ID: {id}',
    send_stock: 'Envía líneas de stock (una por mensaje o varias). Envía /done cuando termines.',
    stock_updated: 'Stock actualizado. Total: {total}',
    stock_added: 'Agregadas {count} líneas. Total ahora: {total}',
    auto_now: 'Entrega auto ahora: {status}',
    product_removed: 'Producto eliminado.',
    admin_added: 'Admin agregado: {id}',
    admins: 'Admins:',
    choose_product: 'Elige el producto por ID y envía /buy <id>\n\n',
    product_not_found: 'El producto no existe.',
    no_stock: 'Sin stock.',
    product_details: 'Producto: {emoji} {title}\nPrecio: R${price}\nDescripción: {desc}\n\nPago próximamente. Contacta al admin por ahora.',
    done: '/done'
  },
  zh: {
    welcome: '欢迎来到 SukoShop!\n\n/products - 查看产品\n/buy - 购买\n\nAdmin: /admin',
    products: '产品',
    no_products: '暂无产品。',
    product_line: '{emoji} {title}\nID: {id}\n价格: R${price}\n库存: {stock}\n自动发货: {auto}',
    admin_panel: '管理面板\n\n/addproduct - 添加产品\n/delproduct <id> - 删除\n/addstock <id> - 添加库存\n/toggleauto <id> - 切换自动发货\n/addadmin <id> - 添加管理员\n/listadmin - 列出管理员\n/products - 列表',
    no_permission: '没有权限。',
    send_title: '发送产品标题:',
    send_desc: '描述:',
    send_price: '价格 (仅数字, 例: 15.90):',
    send_emoji: 'Emoji (可选, 发送 - 跳过):',
    send_banner: '发送横幅图片 (或 - 跳过):',
    send_image: '发送主图片 (或 - 跳过):',
    send_auto: '自动发货? (是/否)',
    product_added: '产品已添加! ID: {id}',
    send_stock: '发送库存行 (一条消息或多行)。完成后发送 /done。',
    stock_updated: '库存已更新。总数: {total}',
    stock_added: '已添加 {count} 行。当前总数: {total}',
    auto_now: '自动发货现在: {status}',
    product_removed: '产品已删除。',
    admin_added: '管理员已添加: {id}',
    admins: '管理员:',
    choose_product: '通过 ID 选择产品并发送 /buy <id>\n\n',
    product_not_found: '产品不存在。',
    no_stock: '无库存。',
    product_details: '产品: {emoji} {title}\n价格: R${price}\n描述: {desc}\n\n支付即将推出。暂请联系管理员。',
    done: '/done'
  },
  ja: {
    welcome: 'SukoShopへようこそ!\n\n/products - 商品を見る\n/buy - 購入\n\nAdmin: /admin',
    products: '商品',
    no_products: '商品がありません。',
    product_line: '{emoji} {title}\nID: {id}\n価格: R${price}\n在庫: {stock}\n自動配送: {auto}',
    admin_panel: '管理パネル\n\n/addproduct - 商品追加\n/delproduct <id> - 削除\n/addstock <id> - 在庫追加\n/toggleauto <id> - 自動配送切替\n/addadmin <id> - 管理者追加\n/listadmin - 管理者一覧\n/products - 一覧',
    no_permission: '権限がありません。',
    send_title: '商品のタイトルを送ってください:',
    send_desc: '説明:',
    send_price: '価格 (数字のみ, 例: 15.90):',
    send_emoji: 'Emoji (任意, - でスキップ):',
    send_banner: 'バナー画像を送ってください (または - でスキップ):',
    send_image: 'メイン画像を送ってください (または - でスキップ):',
    send_auto: '自動配送? (はい/いいえ)',
    product_added: '商品を追加しました! ID: {id}',
    send_stock: '在庫行を送ってください (メッセージごとまたは複数行)。終わったら /done を送ってください。',
    stock_updated: '在庫を更新しました。合計: {total}',
    stock_added: '{count} 行追加。現在の合計: {total}',
    auto_now: '自動配送現在: {status}',
    product_removed: '商品を削除しました。',
    admin_added: '管理者を追加しました: {id}',
    admins: '管理者:',
    choose_product: 'IDで商品を選び /buy <id> を送ってください\n\n',
    product_not_found: '商品が存在しません。',
    no_stock: '在庫切れ。',
    product_details: '商品: {emoji} {title}\n価格: R${price}\n説明: {desc}\n\n支払いは近く公開。現在は管理者に連絡してください。',
    done: '/done'
  },
  hi: {
    welcome: 'SukoShop में आपका स्वागत है!\n\n/products - उत्पाद देखें\n/buy - खरीदें\n\nAdmin: /admin',
    products: 'उत्पाद',
    no_products: 'अभी कोई उत्पाद नहीं है।',
    product_line: '{emoji} {title}\nID: {id}\nकीमत: R${price}\nस्टॉक: {stock}\nऑटो डिलीवरी: {auto}',
    admin_panel: 'एडमिन पैनल\n\n/addproduct - उत्पाद जोड़ें\n/delproduct <id> - हटाएं\n/addstock <id> - स्टॉक जोड़ें\n/toggleauto <id> - ऑटो डिलीवरी टॉगल\n/addadmin <id> - एडमिन जोड़ें\n/listadmin - एडमिन सूची\n/products - सूची',
    no_permission: 'अनुमति नहीं है।',
    send_title: 'उत्पाद का शीर्षक भेजें:',
    send_desc: 'विवरण:',
    send_price: 'कीमत (केवल संख्या, उदाहरण: 15.90):',
    send_emoji: 'Emoji (वैकल्पिक, - भेजकर छोड़ें):',
    send_banner: 'बैनर छवि भेजें (या - छोड़ने के लिए):',
    send_image: 'मुख्य छवि भेजें (या - छोड़ने के लिए):',
    send_auto: 'ऑटो डिलीवरी? (हाँ/नहीं)',
    product_added: 'उत्पाद जोड़ा गया! ID: {id}',
    send_stock: 'स्टॉक लाइनें भेजें (एक संदेश प्रति या अनेक लाइनें)। खत्म होने पर /done भेजें।',
    stock_updated: 'स्टॉक अपडेट हुआ। कुल: {total}',
    stock_added: '{count} लाइनें जोड़ी गईं। अब कुल: {total}',
    auto_now: 'ऑटो डिलीवरी अब: {status}',
    product_removed: 'उत्पाद हटा दिया गया।',
    admin_added: 'एडमिन जोड़ा गया: {id}',
    admins: 'एडमिन:',
    choose_product: 'ID से उत्पाद चुनें और /buy <id> भेजें\n\n',
    product_not_found: 'उत्पाद मौजूद नहीं है।',
    no_stock: 'स्टॉक खत्म।',
    product_details: 'उत्पाद: {emoji} {title}\nकीमत: R${price}\nविवरण: {desc}\n\nभुगतान जल्द आ रहा है। अभी के लिए एडमिन से संपर्क करें।',
    done: '/done'
  },
  pt: {
    welcome: 'Bem-vindo a SukoShop!\n\n/produtos - Ver produtos\n/comprar - Comprar\n\nAdmin: /admin',
    products: 'Produtos',
    no_products: 'Nenhum produto cadastrado.',
    product_line: '{emoji} {title}\nID: {id}\nPreço: R${price}\nEstoque: {stock}\nEntrega auto: {auto}',
    admin_panel: 'Painel Admin\n\n/addproduto - Adicionar produto\n/delproduto <id> - Remover\n/addestoque <id> - Adicionar estoque\n/toggleauto <id> - Liga/desliga entrega auto\n/addadmin <id> - Adicionar admin\n/listadmin - Listar admins\n/produtos - Ver lista',
    no_permission: 'Sem permissão.',
    send_title: 'Manda o TÍTULO do produto:',
    send_desc: 'Descrição:',
    send_price: 'Preço (só número, ex: 15.90):',
    send_emoji: 'Emoji (opcional, manda - se não quiser):',
    send_banner: 'Manda a imagem do BANNER (ou - pra pular):',
    send_image: 'Manda a imagem principal (ou - pra pular):',
    send_auto: 'Entrega automática? (sim/não)',
    product_added: 'Produto adicionado! ID: {id}',
    send_stock: 'Manda as linhas de estoque (uma por mensagem ou várias linhas). Manda /fim quando terminar.',
    stock_updated: 'Estoque atualizado. Total: {total}',
    stock_added: 'Adicionadas {count} linhas. Total agora: {total}',
    auto_now: 'Entrega auto agora: {status}',
    product_removed: 'Produto removido.',
    admin_added: 'Admin adicionado: {id}',
    admins: 'Admins:',
    choose_product: 'Escolhe o produto pelo ID e manda /comprar <id>\n\n',
    product_not_found: 'Produto não existe.',
    no_stock: 'Sem estoque no momento.',
    product_details: 'Produto: {emoji} {title}\nPreço: R${price}\nDescrição: {desc}\n\nPagamento em breve. Por enquanto contata o admin.',
    done: '/fim'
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
    if (fs.existsSync(DB_PATH)) {
      return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    }
  } catch (e) {}
  return { admins: [DEFAULT_ADMIN], products: [], orders: [] };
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

function getProductList(lang) {
  if (db.products.length === 0) return t(lang, 'no_products');
  return db.products.map((p, i) => {
    const stock = p.stock_items ? p.stock_items.length : 0;
    const auto = p.auto_delivery ? 'ON' : 'OFF';
    return t(lang, 'product_line', {
      emoji: p.emoji || '📦',
      title: p.title,
      id: i,
      price: p.price,
      stock,
      auto
    });
  }).join('\n\n');
}

app.post(`/webhook/${token}`, (req, res) => {
  bot.processUpdate(req.body);
  res.sendStatus(200);
});

bot.onText(/\/start/, (msg) => {
  const lang = msg.from.language_code;
  bot.sendMessage(msg.chat.id, t(lang, 'welcome'));
});

bot.onText(/\/produtos|\/products/, (msg) => {
  const lang = msg.from.language_code;
  bot.sendMessage(msg.chat.id, getProductList(lang));
});

bot.onText(/\/admin/, (msg) => {
  const lang = msg.from.language_code;
  if (!isAdmin(msg.from.id)) return bot.sendMessage(msg.chat.id, t(lang, 'no_permission'));
  bot.sendMessage(msg.chat.id, t(lang, 'admin_panel'));
});

const userState = {};

bot.onText(/\/addproduto|\/addproduct/, (msg) => {
  const lang = msg.from.language_code;
  if (!isAdmin(msg.from.id)) return;
  userState[msg.from.id] = { step: 'title' };
  bot.sendMessage(msg.chat.id, t(lang, 'send_title'));
});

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
    state.auto_delivery = text.toLowerCase().startsWith('s') || text.toLowerCase().startsWith('y') || text.toLowerCase().startsWith('是') || text.toLowerCase().startsWith('は');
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
    bot.sendMessage(chatId, t(lang, 'product_added', { id: db.products.length - 1 }));
  }
});

bot.onText(/\/addestoque (\d+)|\/addstock (\d+)/, (msg, match) => {
  const lang = msg.from.language_code;
  if (!isAdmin(msg.from.id)) return;
  const pid = parseInt(match[1] || match[2]);
  if (!db.products[pid]) return bot.sendMessage(msg.chat.id, t(lang, 'product_not_found'));
  userState[msg.from.id] = { step: 'stock', productId: pid };
  bot.sendMessage(msg.chat.id, t(lang, 'send_stock'));
});

bot.onText(/\/fim|\/done/, (msg) => {
  const lang = msg.from.language_code;
  const state = userState[msg.from.id];
  if (state && state.step === 'stock') {
    delete userState[msg.from.id];
    bot.sendMessage(msg.chat.id, t(lang, 'stock_updated', { total: db.products[state.productId].stock_items.length }));
  }
});

bot.on('message', (msg) => {
  const id = msg.from.id;
  const state = userState[id];
  if (!state || state.step !== 'stock' || !isAdmin(id)) return;
  if (msg.text && !msg.text.startsWith('/')) {
    const lang = msg.from.language_code;
    const lines = msg.text.split('\n').map(l => l.trim()).filter(Boolean);
    db.products[state.productId].stock_items.push(...lines);
    saveDB(db);
    bot.sendMessage(msg.chat.id, t(lang, 'stock_added', { count: lines.length, total: db.products[state.productId].stock_items.length }));
  }
});

bot.onText(/\/toggleauto (\d+)/, (msg, match) => {
  const lang = msg.from.language_code;
  if (!isAdmin(msg.from.id)) return;
  const pid = parseInt(match[1]);
  if (!db.products[pid]) return bot.sendMessage(msg.chat.id, t(lang, 'product_not_found'));
  db.products[pid].auto_delivery = !db.products[pid].auto_delivery;
  saveDB(db);
  bot.sendMessage(msg.chat.id, t(lang, 'auto_now', { status: db.products[pid].auto_delivery ? 'ON' : 'OFF' }));
});

bot.onText(/\/delproduto (\d+)|\/delproduct (\d+)/, (msg, match) => {
  const lang = msg.from.language_code;
  if (!isAdmin(msg.from.id)) return;
  const pid = parseInt(match[1] || match[2]);
  if (!db.products[pid]) return bot.sendMessage(msg.chat.id, t(lang, 'product_not_found'));
  db.products.splice(pid, 1);
  saveDB(db);
  bot.sendMessage(msg.chat.id, t(lang, 'product_removed'));
});

bot.onText(/\/addadmin (\d+)/, (msg, match) => {
  const lang = msg.from.language_code;
  if (!isAdmin(msg.from.id)) return;
  const newAdmin = parseInt(match[1]);
  if (!db.admins.includes(newAdmin)) {
    db.admins.push(newAdmin);
    saveDB(db);
  }
  bot.sendMessage(msg.chat.id, t(lang, 'admin_added', { id: newAdmin }));
});

bot.onText(/\/listadmin/, (msg) => {
  const lang = msg.from.language_code;
  if (!isAdmin(msg.from.id)) return;
  bot.sendMessage(msg.chat.id, t(lang, 'admins') + '\n' + db.admins.join('\n'));
});

bot.onText(/\/comprar|\/buy/, (msg) => {
  const lang = msg.from.language_code;
  bot.sendMessage(msg.chat.id, t(lang, 'choose_product') + getProductList(lang));
});

bot.onText(/\/comprar (\d+)|\/buy (\d+)/, (msg, match) => {
  const lang = msg.from.language_code;
  const pid = parseInt(match[1] || match[2]);
  const p = db.products[pid];
  if (!p) return bot.sendMessage(msg.chat.id, t(lang, 'product_not_found'));
  if (p.auto_delivery && p.stock_items.length === 0) {
    return bot.sendMessage(msg.chat.id, t(lang, 'no_stock'));
  }
  bot.sendMessage(msg.chat.id, t(lang, 'product_details', {
    emoji: p.emoji || '',
    title: p.title,
    price: p.price,
    desc: p.description
  }));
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