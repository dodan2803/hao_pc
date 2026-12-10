/* =====================================================================
 * common.js – HÀM DÙNG CHUNG cho mọi trang của HảoPC
 *
 * Nạp file này TRƯỚC file JS riêng của từng trang:
 *   <script src="js/common.js" defer></script>
 *   <script src="js/<trang>.js" defer></script>
 *
 * Gồm 8 nhóm:
 *   1. Khoá localStorage            5. Tài khoản (dữ liệu dùng chung)
 *   2. Đọc / ghi localStorage       6. Giỏ hàng (dữ liệu dùng chung)
 *   3. Đọc dữ liệu JSON             7. Header, footer, thông báo nhỏ
 *   4. Định dạng & chống chèn HTML  8. Thẻ sản phẩm + khởi động trang
 * ===================================================================== */

/* ---------------------------------------------------------------------
 * 1. KHOÁ localStorage – gom một chỗ để không gõ sai tên khoá
 * ------------------------------------------------------------------- */
const STORAGE_KEYS = {
  users: 'haopc_users',               // mảng tài khoản
  currentUser: 'haopc_current_user',  // id người đang đăng nhập
  cartPrefix: 'haopc_cart_'           // + id người dùng => giỏ hàng của người đó
};

/* ---------------------------------------------------------------------
 * 2. ĐỌC / GHI localStorage
 * localStorage chỉ lưu chuỗi, nên ghi thì JSON.stringify, đọc thì JSON.parse.
 * ------------------------------------------------------------------- */
function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    return fallback; // dữ liệu bị sửa hỏng bằng tay -> dùng giá trị mặc định
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* ---------------------------------------------------------------------
 * 3. ĐỌC DỮ LIỆU JSON bằng fetch
 * Lưu tạm (cache) Promise theo đường dẫn: cả trang chỉ tải mỗi file 1 lần.
 * ------------------------------------------------------------------- */
const jsonCache = {};

function loadJSON(path) {
  if (!jsonCache[path]) {
    jsonCache[path] = fetch(path)
      .then(response => {
        if (!response.ok) throw new Error('Không đọc được ' + path);
        return response.json();
      })
      .catch(error => {
        delete jsonCache[path]; // lỗi thì xoá cache để lần sau thử lại
        throw error;
      });
  }
  return jsonCache[path];
}

function getCategories() { return loadJSON('data/categories.json'); }
function getBrands()     { return loadJSON('data/brands.json'); }
function getProducts()   { return loadJSON('data/products.json'); }

async function getProductById(id) {
  const products = await getProducts();
  return products.find(p => p.id === Number(id)) || null;
}

/* ---------------------------------------------------------------------
 * 4. ĐỊNH DẠNG & CHỐNG CHÈN HTML
 * ------------------------------------------------------------------- */

// 25990000 -> "25.990.000₫" (tự chèn dấu chấm mỗi 3 chữ số tính từ phải)
function formatPrice(amount) {
  const digits = String(Math.round(Number(amount) || 0));
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '₫';
}

// Giá khách thực trả: có giá giảm thì lấy giá giảm, không thì giá gốc
function getFinalPrice(product) {
  return product.salePrice ? product.salePrice : product.price;
}

// Phần trăm giảm, làm tròn: 21.990.000 -> 19.490.000 = 11%
function getDiscountPercent(product) {
  if (!product.salePrice) return 0;
  return Math.round((1 - product.salePrice / product.price) * 100);
}

// Chống chèn HTML (XSS): mọi chữ do người dùng nhập hoặc lấy từ dữ liệu,
// trước khi ghép vào innerHTML đều phải đi qua hàm này.
// Ví dụ tên "<img onerror=...>" sẽ hiện ra đúng là chữ, không chạy được.
function escapeHtml(value) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, ch => map[ch]);
}

// Lấy tham số trên URL: products.html?q=asus -> getQueryParam('q') = 'asus'
function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

/* ---------------------------------------------------------------------
 * 5. TÀI KHOẢN – dữ liệu dùng chung (header, giỏ hàng, trang tài khoản)
 * Mật khẩu KHÔNG lưu dạng gốc mà lưu chuỗi băm SHA-256.
 * ------------------------------------------------------------------- */

// Băm SHA-256 viết tay (chạy đồng bộ, không cần HTTPS như crypto.subtle).
// Cùng một mật khẩu luôn ra cùng một chuỗi 64 ký tự, nhưng không tính ngược lại được.
function sha256(text) {
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const bytes = Array.from(new TextEncoder().encode(text));
  const bitLength = bytes.length * 8;

  // Bước 1: thêm bit 1, các bit 0 và 8 byte độ dài (khối 64 byte)
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (bitLength >>> (i * 8)) & 0xff);

  // Bước 2: hằng số = phần lẻ căn bậc 2 / bậc 3 của các số nguyên tố đầu tiên
  const hash = [];
  const k = [];
  const fraction = x => ((x - Math.floor(x)) * 4294967296) | 0;
  for (let n = 2, count = 0; count < 64; n++) {
    let isPrime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { isPrime = false; break; }
    if (!isPrime) continue;
    if (count < 8) hash[count] = fraction(Math.pow(n, 1 / 2));
    k[count] = fraction(Math.pow(n, 1 / 3));
    count++;
  }

  // Bước 3: trộn từng khối 64 byte
  for (let i = 0; i < bytes.length; i += 64) {
    const w = [];
    for (let j = 0; j < 16; j++) {
      w[j] = (bytes[i + 4 * j] << 24) | (bytes[i + 4 * j + 1] << 16) |
             (bytes[i + 4 * j + 2] << 8) | bytes[i + 4 * j + 3];
    }
    for (let j = 16; j < 64; j++) {
      const s0 = rotr(w[j - 15], 7) ^ rotr(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = rotr(w[j - 2], 17) ^ rotr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = hash;
    for (let j = 0; j < 64; j++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + k[j] + w[j]) | 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, idx) => { hash[idx] = (hash[idx] + v) | 0; });
  }
  return hash.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

// 2 tài khoản khách mẫu, được tạo ở lần đầu mở web (mật khẩu đều là Khach@123)
const SAMPLE_USERS = [
  { id: 1, fullName: 'Nguyễn Văn An', email: 'an@example.com',   phone: '0901234567', password: 'Khach@123' },
  { id: 2, fullName: 'Trần Thị Bình', email: 'binh@example.com', phone: '0987654321', password: 'Khach@123' }
];

function getUsers()       { return readStorage(STORAGE_KEYS.users, []); }
function saveUsers(users) { writeStorage(STORAGE_KEYS.users, users); }

// Chỉ tạo tài khoản mẫu khi localStorage chưa có danh sách tài khoản nào
function ensureSampleUsers() {
  if (localStorage.getItem(STORAGE_KEYS.users) !== null) return;
  const users = SAMPLE_USERS.map(u => ({
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    phone: u.phone,
    passwordHash: sha256(u.password)
  }));
  saveUsers(users);
}

// Người đang đăng nhập (đối tượng tài khoản) hoặc null
function getCurrentUser() {
  const id = readStorage(STORAGE_KEYS.currentUser, null);
  if (id === null) return null;
  return getUsers().find(u => u.id === id) || null;
}

function setCurrentUser(userId) { writeStorage(STORAGE_KEYS.currentUser, userId); }

function logout() {
  localStorage.removeItem(STORAGE_KEYS.currentUser);
  window.location.href = 'index.html';
}

// Trang cần đăng nhập: chưa đăng nhập thì chuyển sang login.html,
// kèm ?redirect=<trang hiện tại> để đăng nhập xong quay lại đúng chỗ.
function redirectToLogin() {
  const here = window.location.pathname.split('/').pop() + window.location.search;
  window.location.href = 'login.html?redirect=' + encodeURIComponent(here || 'index.html');
}

// Sau khi đăng nhập/đăng ký: quay về trang trong ?redirect=.
// Chỉ chấp nhận tên trang nội bộ dạng "abc.html?..." để không bị chuyển sang web lạ.
function getRedirectTarget() {
  const target = getQueryParam('redirect') || '';
  return /^[a-z-]+\.html(\?\S*)?$/i.test(target) ? target : 'index.html';
}

/* Kiểm tra dữ liệu nhập ở các form tài khoản.
 * Mỗi hàm trả về câu báo lỗi, hoặc chuỗi rỗng '' nếu hợp lệ. */
function validateFullName(value) {
  const name = value.trim();
  if (!name) return 'Vui lòng nhập họ tên.';
  if (name.length < 2 || name.length > 50) return 'Họ tên dài từ 2 đến 50 ký tự.';
  return '';
}

function validateEmail(value) {
  const email = value.trim();
  if (!email) return 'Vui lòng nhập email.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Email không đúng định dạng.';
  return '';
}

// Số điện thoại Việt Nam: 10 chữ số, bắt đầu bằng 0
function validatePhone(value) {
  const phone = value.trim();
  if (!phone) return 'Vui lòng nhập số điện thoại.';
  if (!/^0\d{9}$/.test(phone)) return 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.';
  return '';
}

// Mật khẩu: ít nhất 6 ký tự, có cả chữ và số
function validatePassword(value) {
  if (!value) return 'Vui lòng nhập mật khẩu.';
  if (value.length < 6) return 'Mật khẩu có ít nhất 6 ký tự.';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Mật khẩu phải có cả chữ và số.';
  return '';
}

// Hiện / xoá lỗi dưới một ô nhập: <p class="error-text" data-error-for="tên ô">
function setFieldError(form, name, message) {
  const input = form.elements[name];
  const box = form.querySelector(`[data-error-for="${name}"]`);
  if (input) input.classList.toggle('is-invalid', Boolean(message));
  if (box) box.textContent = message || '';
}

/* ---------------------------------------------------------------------
 * 6. GIỎ HÀNG – dữ liệu dùng chung (header, chi tiết sản phẩm, trang giỏ)
 * Mỗi người dùng một giỏ riêng: khoá "haopc_cart_<id>".
 * Mỗi dòng giỏ chỉ lưu { productId, quantity }; giá, tên lấy lại từ JSON
 * khi hiển thị, nên luôn đúng với dữ liệu mới nhất.
 * ------------------------------------------------------------------- */
function getCart() {
  const user = getCurrentUser();
  return user ? readStorage(STORAGE_KEYS.cartPrefix + user.id, []) : [];
}

function saveCart(items) {
  const user = getCurrentUser();
  if (!user) return;
  writeStorage(STORAGE_KEYS.cartPrefix + user.id, items);
  updateCartBadge(); // giỏ đổi -> số trên biểu tượng giỏ đổi theo
}

// Tổng số sản phẩm trong giỏ (cộng số lượng các dòng)
function getCartCount() {
  return getCart().reduce((sum, item) => sum + item.quantity, 0);
}

// Thêm vào giỏ, KHÔNG cho tổng số lượng vượt tồn kho.
// Trả về { ok: true/false, message } để trang gọi tự hiện thông báo.
function addToCart(product, quantity) {
  const qty = Math.floor(Number(quantity));
  if (!getCurrentUser()) return { ok: false, needLogin: true, message: 'Bạn cần đăng nhập để thêm vào giỏ.' };
  if (!(qty >= 1)) return { ok: false, message: 'Số lượng không hợp lệ.' };
  if (product.stock <= 0) return { ok: false, message: 'Sản phẩm đã hết hàng.' };

  const cart = getCart();
  const line = cart.find(item => item.productId === product.id);
  const inCart = line ? line.quantity : 0;

  if (inCart + qty > product.stock) {
    const left = product.stock - inCart;
    return {
      ok: false,
      message: left > 0
        ? `Chỉ còn có thể thêm ${left} sản phẩm (kho còn ${product.stock}, giỏ đã có ${inCart}).`
        : `Giỏ đã có ${inCart}, bằng số lượng tồn kho.`
    };
  }

  if (line) line.quantity += qty;
  else cart.push({ productId: product.id, quantity: qty });
  saveCart(cart);
  return { ok: true, message: `Đã thêm ${qty} sản phẩm vào giỏ.` };
}

/* ---------------------------------------------------------------------
 * 7. HEADER, FOOTER, THÔNG BÁO NHỎ
 * Mỗi trang chỉ cần <header id="site-header"> và <footer id="site-footer">,
 * nội dung do JS vẽ, nên sửa một chỗ là mọi trang đổi theo.
 * ------------------------------------------------------------------- */
const ICONS = {
  search: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  cart: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M3 4h2l2.4 11h10.2L20 7H6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="19" r="1.6" fill="currentColor"/><circle cx="17" cy="19" r="1.6" fill="currentColor"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  menu: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};

function renderHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;
  const user = getCurrentUser();
  const keyword = getQueryParam('q') || '';

  const accountHtml = user
    ? `<a href="profile.html" class="header-link" title="Thông tin cá nhân">
         ${ICONS.user}<span class="header-link-text">${escapeHtml(user.fullName)}</span>
       </a>
       <button type="button" class="header-logout" id="logout-btn">Đăng xuất</button>`
    : `<a href="login.html" class="header-link">
         ${ICONS.user}<span class="header-link-text">Đăng nhập</span>
       </a>`;

  header.innerHTML = `
    <div class="container header-main">
      <button type="button" class="menu-toggle" id="menu-toggle" aria-label="Mở danh mục" aria-expanded="false">${ICONS.menu}</button>
      <a href="index.html" class="logo" aria-label="HảoPC - Trang chủ">Hảo<span>PC</span></a>
      <form class="search-form" action="products.html" method="get" role="search">
        <input type="search" name="q" placeholder="Bạn cần tìm gì?" value="${escapeHtml(keyword)}" aria-label="Tìm sản phẩm">
        <button type="submit" aria-label="Tìm kiếm">${ICONS.search}</button>
      </form>
      <div class="header-actions">
        ${accountHtml}
        <a href="cart.html" class="header-link cart-link" title="Giỏ hàng">
          <span class="cart-icon">${ICONS.cart}<span class="cart-badge" id="cart-badge">0</span></span>
          <span class="header-link-text">Giỏ hàng</span>
        </a>
      </div>
    </div>
    <nav class="category-nav" id="category-nav" aria-label="Danh mục sản phẩm">
      <div class="container category-list" id="category-list">
        <a href="products.html">Tất cả sản phẩm</a>
      </div>
    </nav>`;

  // Nút ☰ trên điện thoại: bật/tắt thanh danh mục
  document.getElementById('menu-toggle').addEventListener('click', () => {
    const nav = document.getElementById('category-nav');
    const opened = nav.classList.toggle('open');
    document.getElementById('menu-toggle').setAttribute('aria-expanded', String(opened));
  });

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) logoutBtn.addEventListener('click', logout);

  updateCartBadge();
  renderCategoryNav();
}

// Thanh danh mục lấy từ categories.json; tô đậm danh mục đang xem
async function renderCategoryNav() {
  const list = document.getElementById('category-list');
  try {
    const categories = await getCategories();
    const isProductsPage = window.location.pathname.endsWith('products.html');
    const current = getQueryParam('category');
    const links = categories.map(c => {
      const active = isProductsPage && current === c.slug ? ' class="active"' : '';
      return `<a href="products.html?category=${encodeURIComponent(c.slug)}"${active}>${escapeHtml(c.name)}</a>`;
    });
    const allActive = isProductsPage && !current ? ' class="active"' : '';
    list.innerHTML = `<a href="products.html"${allActive}>Tất cả sản phẩm</a>` + links.join('');
  } catch (error) {
    // không đọc được danh mục thì giữ lại link "Tất cả sản phẩm"
  }
}

// Số trên biểu tượng giỏ: ẩn khi bằng 0
function updateCartBadge() {
  const badge = document.getElementById('cart-badge');
  if (!badge) return;
  const count = getCartCount();
  badge.textContent = count > 99 ? '99+' : String(count);
  badge.hidden = count === 0;
}

function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;
  footer.innerHTML = `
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
          <li>Bảo hành chính hãng 24–36 tháng</li>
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
      <div class="container">© ${new Date().getFullYear()} HảoPC – Bài tập lớn môn Công nghệ Web.</div>
    </div>`;
}

// Thông báo nhỏ góc màn hình, tự tắt sau 2,5 giây. type: 'success' | 'error'
function showToast(message, type = 'success') {
  let box = document.getElementById('toast-box');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toast-box';
    box.className = 'toast-box';
    box.setAttribute('role', 'status');
    document.body.appendChild(box);
  }
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + type;
  toast.textContent = message; // textContent: không bị chèn HTML
  box.appendChild(toast);
  setTimeout(() => toast.remove(), 2500);
}

/* ---------------------------------------------------------------------
 * 8. THẺ SẢN PHẨM (dùng ở trang chủ và trang danh sách) + KHỞI ĐỘNG
 * ------------------------------------------------------------------- */
function productCardHTML(product) {
  const percent = getDiscountPercent(product);
  const link = 'product.html?id=' + product.id;
  const oldPrice = product.salePrice
    ? `<span class="price-old">${formatPrice(product.price)}</span>` : '';
  const badge = percent > 0 ? `<span class="badge-sale">-${percent}%</span>` : '';
  const soldOut = product.stock <= 0 ? '<span class="badge-soldout">Hết hàng</span>' : '';

  return `
    <article class="product-card">
      <a href="${link}" class="product-thumb">
        ${badge}${soldOut}
        <img src="${escapeHtml(product.thumbnail)}" alt="${escapeHtml(product.name)}" loading="lazy"
             onerror="this.onerror=null;this.src='images/no-image.svg'">
      </a>
      <div class="product-info">
        <h3 class="product-name"><a href="${link}">${escapeHtml(product.name)}</a></h3>
        <div class="product-price">
          ${oldPrice}
          <span class="price-new">${formatPrice(getFinalPrice(product))}</span>
        </div>
      </div>
    </article>`;
}

// Chạy ngay khi HTML tải xong, TRƯỚC code của từng trang
// (các file defer chạy theo thứ tự, nên sự kiện này đăng ký trước).
// Mở web ở 2 tab: tab kia đổi giỏ hàng thì tab này cập nhật số trên biểu tượng giỏ
window.addEventListener('storage', updateCartBadge);

document.addEventListener('DOMContentLoaded', () => {
  ensureSampleUsers();
  renderHeader();
  renderFooter();
});
