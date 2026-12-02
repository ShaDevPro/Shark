const locale = ['en', 'ar'].includes(document.documentElement.lang) ? document.documentElement.lang : 'fr';
const words = {
  fr: { workspace:'ESPACE DE TRAVAIL', overview:'Vue d’ensemble', orders:'Commandes', inventory:'Inventaire', customers:'Clients', store:'Boutique', demoData:'Données de démonstration', overviewLabel:'VUE D’ENSEMBLE', heading:'Votre boutique, en un coup d’œil.', intro:'Suivez vos ventes, vos commandes et vos stocks au même endroit.', addProduct:'Ajouter un produit', salesThisMonth:'Ventes ce mois', vsLastMonth:'vs. mois dernier', openOrders:'Commandes à traiter', needShipping:'à expédier aujourd’hui', lowStock:'Stock à surveiller', lowStockHint:'Produits sous le seuil minimum', salesOverview:'Ventes', salesHint:'Chiffre d’affaires sur les 7 derniers jours', lastSevenDays:'7 derniers jours', inventoryHealth:'État des stocks', inventoryHint:'Produits les plus proches du seuil', viewAll:'Tout voir', restockNote:'Réapprovisionnez avant la prochaine vente.', recentOrders:'Commandes récentes', ordersLabel:'commandes', searchOrders:'Rechercher une commande', allOrders:'Toutes', processing:'À préparer', shipped:'Expédiées', delivered:'Livrées', order:'Commande', customer:'Client', date:'Date', amount:'Montant', status:'Statut', noOrders:'Aucune commande ne correspond.', tryAnotherFilter:'Essayez un autre filtre ou une autre recherche.', demoNote:'Modèle de départ avec données fictives. Connectez un backend pour gérer vos ventes en production.', storePlan:'Boutique en ligne', newProduct:'Ajouter un produit', productName:'Nom du produit', price:'Prix (€)', stock:'Stock initial', category:'Catégorie', homeCategory:'Maison', accessories:'Accessoires', stationery:'Papeterie', cancel:'Annuler', saveProduct:'Enregistrer le produit', inStock:'en stock', productAdded:'Produit ajouté à l’inventaire.', orderUpdated:'Statut de commande mis à jour.', emptyStock:'Aucun produit à afficher.' },
  en: { workspace:'WORKSPACE', overview:'Overview', orders:'Orders', inventory:'Inventory', customers:'Customers', store:'Store', demoData:'Demo data', overviewLabel:'OVERVIEW', heading:'Your store, at a glance.', intro:'Track sales, orders, and inventory in one place.', addProduct:'Add product', salesThisMonth:'Sales this month', vsLastMonth:'vs. last month', openOrders:'Orders to process', needShipping:'to ship today', lowStock:'Low stock alerts', lowStockHint:'Products below their minimum level', salesOverview:'Sales', salesHint:'Revenue over the last 7 days', lastSevenDays:'Last 7 days', inventoryHealth:'Inventory health', inventoryHint:'Products closest to their threshold', viewAll:'View all', restockNote:'Restock before your next sale.', recentOrders:'Recent orders', ordersLabel:'orders', searchOrders:'Search orders', allOrders:'All orders', processing:'To prepare', shipped:'Shipped', delivered:'Delivered', order:'Order', customer:'Customer', date:'Date', amount:'Amount', status:'Status', noOrders:'No matching orders.', tryAnotherFilter:'Try another filter or search.', demoNote:'Starter template with sample data. Connect a backend to manage live sales.', storePlan:'Online store', newProduct:'Add a product', productName:'Product name', price:'Price (€)', stock:'Initial stock', category:'Category', homeCategory:'Home', accessories:'Accessories', stationery:'Stationery', cancel:'Cancel', saveProduct:'Save product', inStock:'in stock', productAdded:'Product added to inventory.', orderUpdated:'Order status updated.', emptyStock:'No products to display.' },
  ar: { workspace:'مساحة العمل', overview:'نظرة عامة', orders:'الطلبات', inventory:'المخزون', customers:'العملاء', store:'المتجر', demoData:'بيانات تجريبية', overviewLabel:'نظرة عامة', heading:'متجرك في لمحة واحدة.', intro:'تابع المبيعات والطلبات والمخزون في مكان واحد.', addProduct:'إضافة منتج', salesThisMonth:'مبيعات هذا الشهر', vsLastMonth:'مقارنة بالشهر الماضي', openOrders:'طلبات قيد المعالجة', needShipping:'للشحن اليوم', lowStock:'تنبيهات انخفاض المخزون', lowStockHint:'منتجات دون الحد الأدنى', salesOverview:'المبيعات', salesHint:'الإيرادات خلال آخر 7 أيام', lastSevenDays:'آخر 7 أيام', inventoryHealth:'حالة المخزون', inventoryHint:'المنتجات الأقرب إلى الحد الأدنى', viewAll:'عرض الكل', restockNote:'أعد التزويد قبل البيع القادم.', recentOrders:'الطلبات الأخيرة', ordersLabel:'طلبات', searchOrders:'ابحث عن طلب', allOrders:'كل الطلبات', processing:'قيد التجهيز', shipped:'تم الشحن', delivered:'تم التسليم', order:'الطلب', customer:'العميل', date:'التاريخ', amount:'المبلغ', status:'الحالة', noOrders:'لا توجد طلبات مطابقة.', tryAnotherFilter:'جرّب فلترًا أو بحثًا آخر.', demoNote:'قالب ببيانات تجريبية. اربط خادمًا لإدارة المبيعات الفعلية.', storePlan:'متجر إلكتروني', newProduct:'إضافة منتج', productName:'اسم المنتج', price:'السعر (€)', stock:'المخزون الأولي', category:'الفئة', homeCategory:'المنزل', accessories:'إكسسوارات', stationery:'قرطاسية', cancel:'إلغاء', saveProduct:'حفظ المنتج', inStock:'في المخزون', productAdded:'تمت إضافة المنتج إلى المخزون.', orderUpdated:'تم تحديث حالة الطلب.', emptyStock:'لا توجد منتجات للعرض.' },
};
const copy = words[locale];
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
document.querySelectorAll('[data-copy]').forEach((element) => { const text = copy[element.dataset.copy]; if (text) element.textContent = text; });
document.querySelectorAll('[data-placeholder]').forEach((element) => { const text = copy[element.dataset.placeholder]; if (text) element.placeholder = text; });

const orders = [
  { id:'AT-2048', name:'Clara Martin', initials:'CM', date:'2026-11-29', amount:128, status:'processing', item:'Vase Alba' },
  { id:'AT-2047', name:'Thomas Bernard', initials:'TB', date:'2026-11-29', amount:74, status:'processing', item:'Carnet Studio' },
  { id:'AT-2046', name:'Leïla Haddad', initials:'LH', date:'2026-11-28', amount:212, status:'shipped', item:'Lampe Sable' },
  { id:'AT-2045', name:'Hugo Petit', initials:'HP', date:'2026-11-28', amount:56, status:'delivered', item:'Tasse Terre' },
  { id:'AT-2044', name:'Emma Laurent', initials:'EL', date:'2026-11-27', amount:149, status:'shipped', item:'Vase Alba' },
];
const products = [
  { name:'Vase Alba', category:'Maison', stock:3, price:48, symbol:'V' },
  { name:'Carnet Studio', category:'Papeterie', stock:6, price:18, symbol:'C' },
  { name:'Lampe Sable', category:'Maison', stock:4, price:129, symbol:'L' },
  { name:'Tote bag Atelier', category:'Accessoires', stock:2, price:24, symbol:'T' },
];
const sales = [640, 920, 760, 1280, 1040, 1490, 1110];
const days = locale === 'en' ? ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] : locale === 'ar' ? ['أح','إث','ثل','أر','خم','جم','سب'] : ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
const currency = new Intl.NumberFormat(locale === 'ar' ? 'fr-FR' : locale === 'en' ? 'en-GB' : 'fr-FR', { style:'currency', currency:'EUR', maximumFractionDigits:0 });
const $ = (selector) => document.querySelector(selector);
const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));

function renderChart() {
  const max = Math.max(...sales);
  $('#chartBars').innerHTML = sales.map((value, index) => `<div class="chart-day"><div class="bar-track"><div class="bar" style="height:${Math.round(value / max * 100)}%" title="${currency.format(value)}"></div></div><span>${days[index]}</span></div>`).join('');
}
function renderStock() {
  const visible = products.slice().sort((a, b) => a.stock - b.stock).slice(0, 4);
  const categoryLabels = { Maison:copy.homeCategory, Accessoires:copy.accessories, Papeterie:copy.stationery };
  $('#stockList').innerHTML = visible.map((product) => `<div class="stock-row"><div class="stock-product"><span class="product-swatch">${esc(product.symbol)}</span><span class="stock-copy"><strong>${esc(product.name)}</strong><small>${esc(categoryLabels[product.category] || product.category)}</small></span></div><span class="stock-level">${product.stock} ${esc(copy.inStock)}</span></div>`).join('') || `<div class="empty-state">${esc(copy.emptyStock)}</div>`;
  $('#lowStockValue').textContent = String(products.filter((product) => product.stock <= 5).length);
}
function renderOrders() {
  const query = $('#orderSearch').value.trim().toLocaleLowerCase(locale);
  const filter = $('#orderFilter').value;
  const filtered = orders.filter((order) => (filter === 'all' || order.status === filter) && `${order.id} ${order.name} ${order.item}`.toLocaleLowerCase(locale).includes(query));
  const labels = { processing:copy.processing, shipped:copy.shipped, delivered:copy.delivered };
  const dateLocale = locale === 'ar' ? 'ar' : locale === 'en' ? 'en-GB' : 'fr-FR';
  $('#ordersTable').innerHTML = filtered.map((order) => `<tr><td>${esc(order.id)}</td><td><span class="customer-cell"><span class="customer-avatar">${esc(order.initials)}</span>${esc(order.name)}</span></td><td>${new Intl.DateTimeFormat(dateLocale, { day:'numeric', month:'short' }).format(new Date(`${order.date}T12:00:00`))}</td><td>${currency.format(order.amount)}</td><td><span class="status-pill status-${order.status}">${esc(labels[order.status])}</span></td><td><button class="row-action" type="button" data-order-id="${esc(order.id)}" aria-label="${esc(copy.status)}">···</button></td></tr>`).join('');
  $('#emptyOrders').hidden = filtered.length > 0;
  $('#orderCount').textContent = String(filtered.length);
  $('#navOrderCount').textContent = String(orders.filter((order) => order.status === 'processing').length);
  const open = orders.filter((order) => order.status !== 'delivered');
  $('#openOrderValue').textContent = String(open.length);
  $('#orderSummary').textContent = String(orders.filter((order) => order.status === 'processing').length);
}
function render() { renderChart(); renderStock(); renderOrders(); }
function showToast(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.add('visible'); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('visible'), 2200); }

$('#orderSearch').addEventListener('input', renderOrders);
$('#orderFilter').addEventListener('change', renderOrders);
$('#ordersTable').addEventListener('click', (event) => {
  const button = event.target.closest('[data-order-id]');
  if (!button) return;
  const order = orders.find((item) => item.id === button.dataset.orderId);
  if (!order) return;
  order.status = order.status === 'processing' ? 'shipped' : order.status === 'shipped' ? 'delivered' : 'processing';
  renderOrders(); showToast(copy.orderUpdated);
});
document.querySelectorAll('[data-section]').forEach((button) => button.addEventListener('click', () => {
  document.querySelectorAll('.nav-item').forEach((item) => item.classList.toggle('active', item === button));
  const target = button.dataset.section === 'inventory' ? $('.stock-panel') : button.dataset.section === 'orders' ? $('#ordersSection') : $('.page-heading');
  target?.scrollIntoView({ behavior:'smooth', block:'start' });
}));
$('#newProductBtn').addEventListener('click', () => $('#productDialog').showModal());
$('#closeDialog').addEventListener('click', () => $('#productDialog').close());
$('#cancelDialog').addEventListener('click', () => $('#productDialog').close());
$('#productForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const name = String(form.get('name') || '').trim();
  if (!name) return;
  products.unshift({ name, category:String(form.get('category')), stock:Number(form.get('stock')), price:Number(form.get('price')), symbol:name.slice(0, 1).toUpperCase() });
  event.currentTarget.reset(); $('#productDialog').close(); renderStock(); showToast(copy.productAdded);
});
render();
