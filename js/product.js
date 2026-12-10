/* =====================================================================
 * product.js – TRANG CHI TIẾT SẢN PHẨM (Người 3)
 * Đọc ?id= trên URL -> tìm sản phẩm trong products.json -> vẽ trang:
 * ảnh lớn + ảnh nhỏ, giá, tồn kho, chọn số lượng, thêm vào giỏ,
 * bảng thông số, mô tả, sản phẩm cùng danh mục.
 * ===================================================================== */

let product = null;    // sản phẩm đang xem
let category = null;
let brand = null;

/* ---------- 1. VẼ TRANG ---------- */

function renderNotFound() {
  document.getElementById('product-detail').innerHTML = `
    <div class="empty-state">
      <h2>Không tìm thấy sản phẩm</h2>
      <p>Sản phẩm không tồn tại hoặc đường dẫn bị sai.</p>
      <a href="products.html" class="btn btn-primary">Xem tất cả sản phẩm</a>
    </div>`;
}

function renderBreadcrumb() {
  document.getElementById('breadcrumb').innerHTML = `
    <a href="index.html">Trang chủ</a>
    <span><a href="products.html?category=${encodeURIComponent(category.slug)}">${escapeHtml(category.name)}</a></span>
    <span>${escapeHtml(product.name)}</span>`;
}

function galleryHTML() {
  const images = product.images.length ? product.images : [product.thumbnail];
  const thumbs = images.map((src, i) => `
    <button type="button" class="thumb ${i === 0 ? 'active' : ''}" data-src="${escapeHtml(src)}" aria-label="Xem ảnh ${i + 1}">
      <img src="${escapeHtml(src)}" alt="" onerror="this.onerror=null;this.src='images/no-image.svg'">
    </button>`).join('');

  return `
    <div class="gallery">
      <div class="gallery-main">
        <img id="main-image" src="${escapeHtml(images[0])}" alt="${escapeHtml(product.name)}"
             onerror="this.onerror=null;this.src='images/no-image.svg'">
      </div>
      <div class="gallery-thumbs" id="gallery-thumbs">${thumbs}</div>
    </div>`;
}

function priceHTML() {
  const percent = getDiscountPercent(product);
  if (!product.salePrice) {
    return `<div class="detail-price"><span class="price-new">${formatPrice(product.price)}</span></div>`;
  }
  return `
    <div class="detail-price">
      <span class="price-new">${formatPrice(product.salePrice)}</span>
      <span class="price-old">${formatPrice(product.price)}</span>
      <span class="badge-percent">-${percent}%</span>
    </div>
    <p class="price-save">Tiết kiệm ${formatPrice(product.price - product.salePrice)}</p>`;
}

function buyBoxHTML() {
  if (product.stock <= 0) {
    return `
      <p class="stock stock-out">Hết hàng</p>
      <button type="button" class="btn btn-block" disabled>Tạm hết hàng</button>`;
  }
  return `
    <p class="stock stock-in">Còn hàng: <strong>${product.stock}</strong> sản phẩm</p>
    <p class="in-cart-note" id="in-cart-note" hidden></p>
    <div class="buy-row">
      <div class="qty-box" role="group" aria-label="Số lượng">
        <button type="button" class="qty-btn" id="qty-minus" aria-label="Giảm số lượng">−</button>
        <input type="number" id="qty-input" class="qty-input" value="1" min="1" max="${product.stock}" inputmode="numeric" aria-label="Số lượng">
        <button type="button" class="qty-btn" id="qty-plus" aria-label="Tăng số lượng">+</button>
      </div>
      <button type="button" class="btn btn-accent add-cart-btn" id="add-cart-btn">Thêm vào giỏ</button>
    </div>
    <p class="error-text" id="qty-error"></p>`;
}

function specsHTML() {
  if (!product.specs.length) return '<p>Đang cập nhật.</p>';
  const rows = product.specs.map(s =>
    `<tr><th scope="row">${escapeHtml(s.name)}</th><td>${escapeHtml(s.value)}</td></tr>`).join('');
  return `<table class="spec-table"><tbody>${rows}</tbody></table>`;
}

function renderProduct() {
  document.title = product.name + ' | HảoPC';
  renderBreadcrumb();

  document.getElementById('product-detail').innerHTML = `
    <section class="detail-top card">
      ${galleryHTML()}
      <div class="detail-info">
        <h1 class="detail-name">${escapeHtml(product.name)}</h1>
        <p class="detail-meta">
          Hãng: <a href="products.html?brand=${brand.id}">${escapeHtml(brand.name)}</a>
          <span class="dot">•</span>
          Danh mục: <a href="products.html?category=${encodeURIComponent(category.slug)}">${escapeHtml(category.name)}</a>
        </p>
        ${priceHTML()}
        ${buyBoxHTML()}
        <ul class="detail-policy">
          <li>Hàng chính hãng, đầy đủ hoá đơn</li>
          <li>Đổi trả trong 7 ngày nếu lỗi nhà sản xuất</li>
          <li>Giao hàng toàn quốc</li>
        </ul>
      </div>
    </section>

    <div class="detail-bottom">
      <section class="card">
        <h2 class="detail-heading">Mô tả sản phẩm</h2>
        <p class="detail-desc">${escapeHtml(product.description)}</p>
      </section>
      <section class="card">
        <h2 class="detail-heading">Thông số kỹ thuật</h2>
        ${specsHTML()}
      </section>
    </div>

    <section class="section related" id="related" hidden>
      <div class="section-head"><h2 class="section-title">Sản phẩm cùng danh mục</h2></div>
      <div class="product-grid" id="related-list"></div>
    </section>`;

  updateInCartNote();
}

async function renderRelated() {
  const products = await getProducts();
  const related = products
    .filter(p => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 4);
  if (!related.length) return;
  document.getElementById('related-list').innerHTML = related.map(productCardHTML).join('');
  document.getElementById('related').hidden = false;
}

/* ---------- 2. SỐ LƯỢNG ---------- */

// Đã có bao nhiêu sản phẩm này trong giỏ (0 nếu chưa đăng nhập)
function getQuantityInCart() {
  const line = getCart().find(item => item.productId === product.id);
  return line ? line.quantity : 0;
}

// Tối đa còn được thêm = tồn kho - số đã có trong giỏ
function getMaxAddable() {
  return Math.max(0, product.stock - getQuantityInCart());
}

function updateInCartNote() {
  const note = document.getElementById('in-cart-note');
  if (!note) return;
  const inCart = getQuantityInCart();
  note.hidden = inCart === 0;
  note.textContent = `Trong giỏ đã có ${inCart} sản phẩm này, còn thêm được ${getMaxAddable()}.`;
}

// Giữ số trong ô luôn là số nguyên trong khoảng 1..tối đa
function clampQuantity(value) {
  const max = Math.max(1, getMaxAddable());
  const qty = Math.floor(Number(value));
  if (!Number.isFinite(qty) || qty < 1) return 1;
  return Math.min(qty, max);
}

/* ---------- 3. SỰ KIỆN ---------- */

function bindEvents() {
  // Bấm ảnh nhỏ -> đổi ảnh lớn
  document.getElementById('gallery-thumbs').addEventListener('click', e => {
    const thumb = e.target.closest('.thumb');
    if (!thumb) return;
    document.getElementById('main-image').src = thumb.dataset.src;
    document.querySelectorAll('.thumb').forEach(t => t.classList.toggle('active', t === thumb));
  });

  if (product.stock <= 0) return; // hết hàng: không có ô số lượng

  const input = document.getElementById('qty-input');
  const error = document.getElementById('qty-error');
  const setQty = value => { input.value = clampQuantity(value); error.textContent = ''; };

  document.getElementById('qty-minus').addEventListener('click', () => setQty(Number(input.value) - 1));
  document.getElementById('qty-plus').addEventListener('click', () => {
    if (Number(input.value) >= getMaxAddable()) {
      error.textContent = `Chỉ còn thêm được tối đa ${getMaxAddable()} sản phẩm.`;
      return;
    }
    setQty(Number(input.value) + 1);
  });
  input.addEventListener('change', () => setQty(input.value)); // gõ tay số lạ -> tự sửa

  document.getElementById('add-cart-btn').addEventListener('click', () => {
    // Chưa đăng nhập: sang trang đăng nhập, xong quay lại đúng trang này
    if (!getCurrentUser()) {
      redirectToLogin(); // common.js
      return;
    }
    const result = addToCart(product, input.value); // common.js, đã chặn vượt tồn kho
    if (result.ok) {
      showToast(result.message, 'success');
      updateInCartNote();
      input.value = 1;
      error.textContent = '';
    } else {
      error.textContent = result.message;
      showToast(result.message, 'error');
    }
  });
}

/* ---------- 4. KHỞI ĐỘNG ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  const id = Number(getQueryParam('id'));
  try {
    const [found, categories, brands] = await Promise.all([getProductById(id), getCategories(), getBrands()]);
    product = found;
    if (!product) { renderNotFound(); return; }
    category = categories.find(c => c.id === product.categoryId);
    brand = brands.find(b => b.id === product.brandId);
  } catch (error) {
    document.getElementById('product-detail').innerHTML =
      '<div class="empty-state"><h2>Không tải được dữ liệu</h2><p>Hãy mở trang bằng Live Server.</p></div>';
    return;
  }
  renderProduct();
  bindEvents();
  renderRelated();
});
