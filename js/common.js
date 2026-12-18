function getData(key, defaultValue) {
  const text = localStorage.getItem(key);
  if (text === null) return defaultValue;
  return JSON.parse(text);
}

function setData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

async function loadJSON(path) {
  const res = await fetch(path);
  return await res.json();
}

function getProducts() { return loadJSON('data/products.json'); }
function getCategories() { return loadJSON('data/categories.json'); }
function getBrands() { return loadJSON('data/brands.json'); }

function formatPrice(price) {
  return price.toLocaleString('vi-VN') + '₫';
}

function getFinalPrice(product) {
  if (product.salePrice) return product.salePrice;
  return product.price;
}

function getDiscountPercent(product) {
  if (!product.salePrice) return 0;
  return Math.round((product.price - product.salePrice) / product.price * 100);
}

function getQueryParam(name) {
  return new URLSearchParams(location.search).get(name);
}

const SAMPLE_USERS = [
  { id: 1, fullName: 'Nguyễn Văn An', email: 'an@example.com', phone: '0901234567', password: 'Khach@123' },
  { id: 2, fullName: 'Trần Thị Bình', email: 'binh@example.com', phone: '0987654321', password: 'Khach@123' }
];

function getUsers() {
  return getData('users', []);
}

function saveUsers(users) {
  setData('users', users);
}

function createSampleUsers() {
  if (localStorage.getItem('users') === null) {
    saveUsers(SAMPLE_USERS);
  }
}

function getCurrentUser() {
  const id = getData('currentUser', null);
  const users = getUsers();
  for (let i = 0; i < users.length; i++) {
    if (users[i].id === id) return users[i];
  }
  return null;
}

function setCurrentUser(id) {
  setData('currentUser', id);
}

function logout() {
  localStorage.removeItem('currentUser');
  location.href = 'index.html';
}

function goToLogin() {
  const page = location.pathname.split('/').pop() + location.search;
  location.href = 'login.html?redirect=' + encodeURIComponent(page);
}

function getRedirectPage() {
  return getQueryParam('redirect') || 'index.html';
}

function checkFullName(value) {
  const name = value.trim();
  if (name === '') return 'Vui lòng nhập họ tên.';
  if (name.length < 2) return 'Họ tên quá ngắn.';
  return '';
}

function checkEmail(value) {
  const email = value.trim();
  if (email === '') return 'Vui lòng nhập email.';
  if (!email.includes('@') || !email.includes('.')) return 'Email không đúng định dạng.';
  return '';
}

function checkPhone(value) {
  const phone = value.trim();
  if (phone === '') return 'Vui lòng nhập số điện thoại.';
  if (phone.length !== 10 || phone[0] !== '0' || isNaN(phone)) return 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.';
  return '';
}

function checkPassword(value) {
  if (value === '') return 'Vui lòng nhập mật khẩu.';
  if (value.length < 6) return 'Mật khẩu có ít nhất 6 ký tự.';
  return '';
}

function showError(form, name, message) {
  form.querySelector('[data-error-for="' + name + '"]').textContent = message;
  if (message) {
    form.elements[name].classList.add('is-invalid');
  } else {
    form.elements[name].classList.remove('is-invalid');
  }
}

function getCart() {
  const user = getCurrentUser();
  if (!user) return [];
  return getData('cart_' + user.id, []);
}

function saveCart(cart) {
  const user = getCurrentUser();
  if (!user) return;
  setData('cart_' + user.id, cart);
  updateCartBadge();
}

function getCartCount() {
  const cart = getCart();
  let count = 0;
  for (let i = 0; i < cart.length; i++) {
    count += cart[i].quantity;
  }
  return count;
}

function findCartItem(cart, productId) {
  for (let i = 0; i < cart.length; i++) {
    if (cart[i].productId === productId) return cart[i];
  }
  return null;
}

function addToCart(product, quantity) {
  const cart = getCart();
  const item = findCartItem(cart, product.id);
  let inCart = 0;
  if (item) inCart = item.quantity;

  if (inCart + quantity > product.stock) {
    return 'Không đủ hàng, trong giỏ đã có ' + inCart + ', kho còn ' + product.stock + '.';
  }

  if (item) {
    item.quantity += quantity;
  } else {
    cart.push({ productId: product.id, quantity: quantity });
  }
  saveCart(cart);
  return '';
}

const ICONS = {
  search: '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  cart: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M3 4h2l2.4 11h10.2L20 7H6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="19" r="1.6" fill="currentColor"/><circle cx="17" cy="19" r="1.6" fill="currentColor"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  menu: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};

function renderHeader() {
  const header = document.getElementById('site-header');
  const user = getCurrentUser();
  const keyword = getQueryParam('q') || '';

  let accountHtml = '';
  if (user) {
    accountHtml = `
      <a href="profile.html" class="header-link">${ICONS.user}<span class="header-link-text">${user.fullName}</span></a>
      <button type="button" class="header-logout" onclick="logout()">Đăng xuất</button>`;
  } else {
    accountHtml = `<a href="login.html" class="header-link">${ICONS.user}<span class="header-link-text">Đăng nhập</span></a>`;
  }

  header.innerHTML = `
    <div class="container header-main">
      <button type="button" class="menu-toggle" onclick="toggleMenu()">${ICONS.menu}</button>
      <a href="index.html" class="logo">Hảo<span>PC</span></a>
      <form class="search-form" action="products.html">
        <input type="search" name="q" placeholder="Bạn cần tìm gì?" value="${keyword}">
        <button type="submit">${ICONS.search}</button>
      </form>
      <div class="header-actions">
        ${accountHtml}
        <a href="cart.html" class="header-link cart-link">
          <span class="cart-icon">${ICONS.cart}<span class="cart-badge" id="cart-badge">0</span></span>
          <span class="header-link-text">Giỏ hàng</span>
        </a>
      </div>
    </div>
    <nav class="category-nav" id="category-nav">
      <div class="container category-list" id="category-list"></div>
    </nav>`;

  updateCartBadge();
  renderCategoryMenu();
}

function toggleMenu() {
  document.getElementById('category-nav').classList.toggle('open');
}

async function renderCategoryMenu() {
  const categories = await getCategories();
  const current = getQueryParam('category');
  const onProductsPage = location.pathname.endsWith('products.html');

  let html = '<a href="products.html">Tất cả sản phẩm</a>';
  for (const c of categories) {
    let active = '';
    if (onProductsPage && c.slug === current) active = 'class="active"';
    html += `<a href="products.html?category=${c.slug}" ${active}>${c.name}</a>`;
  }
  document.getElementById('category-list').innerHTML = html;
}

function updateCartBadge() {
  const badge = document.getElementById('cart-badge');
  if (!badge) return;
  const count = getCartCount();
  badge.textContent = count;
  badge.hidden = count === 0;
}

function renderFooter() {
  document.getElementById('site-footer').innerHTML = `
    <div class="container footer-grid">
      <div>
        <a href="index.html" class="logo logo-footer">Hảo<span>PC</span></a>
        <p>Máy tính, laptop và linh kiện chính hãng cho học tập, làm việc và chơi game.</p>
      </div>
      <div>
        <h3>Mua sắm</h3>
        <ul>
          <li><a href="products.html">Tất cả sản phẩm</a></li>
          <li><a href="products.html?category=laptop">Laptop</a></li>
          <li><a href="products.html?category=pc">PC</a></li>
          <li><a href="cart.html">Giỏ hàng</a></li>
        </ul>
      </div>
      <div>
        <h3>Hỗ trợ khách hàng</h3>
        <ul>
          <li>Bảo hành chính hãng 24-36 tháng</li>
          <li>Đổi trả trong 7 ngày</li>
          <li>Giao hàng toàn quốc</li>
        </ul>
      </div>
      <div>
        <h3>Liên hệ</h3>
        <ul>
          <li>Hotline: 1900 0000</li>
          <li>Email: hotro@haopc.vn</li>
          <li>Địa chỉ: 123 Đường Công Nghệ, Hà Nội</li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <div class="container">© 2026 HảoPC - Bài tập lớn môn Công nghệ Web.</div>
    </div>`;
}

function showToast(message, type) {
  let box = document.getElementById('toast-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toast-box';
    box.className = 'toast-box';
    document.body.appendChild(box);
  }
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + (type || 'success');
  toast.textContent = message;
  box.appendChild(toast);
  setTimeout(function () {
    toast.remove();
  }, 2500);
}

function productCardHTML(product) {
  const percent = getDiscountPercent(product);
  const link = 'product.html?id=' + product.id;

  let badge = '';
  if (percent > 0) badge = `<span class="badge-sale">-${percent}%</span>`;
  if (product.stock <= 0) badge += '<span class="badge-soldout">Hết hàng</span>';

  let oldPrice = '';
  if (product.salePrice) oldPrice = `<span class="price-old">${formatPrice(product.price)}</span>`;

  return `
    <article class="product-card">
      <a href="${link}" class="product-thumb">
        ${badge}
        <img src="${product.thumbnail}" alt="${product.name}">
      </a>
      <div class="product-info">
        <h3 class="product-name"><a href="${link}">${product.name}</a></h3>
        <div class="product-price">
          ${oldPrice}
          <span class="price-new">${formatPrice(getFinalPrice(product))}</span>
        </div>
      </div>
    </article>`;
}

document.addEventListener('DOMContentLoaded', function () {
  createSampleUsers();
  renderHeader();
  renderFooter();
});
