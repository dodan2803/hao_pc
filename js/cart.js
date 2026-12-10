/* =====================================================================
 * cart.js – TRANG GIỎ HÀNG (Người 5)
 * Giỏ trong localStorage chỉ có { productId, quantity }.
 * Trang này ghép với products.json để có tên, ảnh, giá, tồn kho rồi vẽ:
 * danh sách sản phẩm (đổi số lượng, xoá) + khung tổng tiền.
 * Dữ liệu giỏ dùng hàm chung ở common.js: getCart, saveCart, addToCart.
 * ===================================================================== */

let productMap = new Map(); // id -> sản phẩm, tra cứu nhanh

/* ---------- 1. GHÉP GIỎ VỚI DỮ LIỆU SẢN PHẨM ---------- */

// Trả về các dòng giỏ đã kèm thông tin sản phẩm.
// Đồng thời sửa giỏ nếu dữ liệu đổi: sản phẩm không còn -> bỏ,
// số lượng lớn hơn tồn kho hiện tại -> hạ xuống bằng tồn kho.
function getCartLines() {
  const cart = getCart();
  const fixed = [];
  const notes = [];

  cart.forEach(item => {
    const product = productMap.get(item.productId);
    if (!product) {
      notes.push('Một sản phẩm không còn bán đã được bỏ khỏi giỏ.');
      return;
    }
    let quantity = item.quantity;
    if (product.stock > 0 && quantity > product.stock) {
      quantity = product.stock;
      notes.push(`"${product.name}" chỉ còn ${product.stock} sản phẩm, đã giảm số lượng.`);
    }
    fixed.push({ productId: item.productId, quantity, product });
  });

  if (notes.length) {
    saveCart(fixed.map(l => ({ productId: l.productId, quantity: l.quantity })));
    notes.forEach(n => showToast(n, 'error'));
  }
  return fixed;
}

// Đổi số lượng 1 dòng (đã kiểm tra trong khoảng 1..tồn kho)
function setLineQuantity(productId, quantity) {
  const cart = getCart().map(item => (item.productId === productId ? { ...item, quantity } : item));
  saveCart(cart);
}

function removeLine(productId) {
  saveCart(getCart().filter(item => item.productId !== productId));
}

/* ---------- 2. TÍNH TIỀN ---------- */
// Chỉ tính các dòng còn hàng
function calcSummary(lines) {
  const valid = lines.filter(l => l.product.stock > 0);
  const count = valid.reduce((sum, l) => sum + l.quantity, 0);
  const original = valid.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
  const total = valid.reduce((sum, l) => sum + getFinalPrice(l.product) * l.quantity, 0);
  return { count, original, total, saving: original - total };
}

/* ---------- 3. VẼ GIAO DIỆN ---------- */

function lineHTML(line) {
  const p = line.product;
  const link = 'product.html?id=' + p.id;
  const outOfStock = p.stock <= 0;
  const oldPrice = p.salePrice ? `<span class="price-old">${formatPrice(p.price)}</span>` : '';

  const qtyHTML = outOfStock
    ? '<span class="line-soldout">Hết hàng</span>'
    : `<div class="qty-box" role="group" aria-label="Số lượng">
         <button type="button" class="qty-btn" data-action="minus" aria-label="Giảm">−</button>
         <input type="number" class="qty-input" data-action="input" value="${line.quantity}" min="1" max="${p.stock}" inputmode="numeric" aria-label="Số lượng">
         <button type="button" class="qty-btn" data-action="plus" aria-label="Tăng">+</button>
       </div>
       <span class="line-stock">Còn ${p.stock}</span>`;

  return `
    <li class="cart-line ${outOfStock ? 'is-soldout' : ''}" data-id="${p.id}">
      <a href="${link}" class="line-thumb">
        <img src="${escapeHtml(p.thumbnail)}" alt="${escapeHtml(p.name)}" onerror="this.onerror=null;this.src='images/no-image.svg'">
      </a>
      <div class="line-info">
        <a href="${link}" class="line-name">${escapeHtml(p.name)}</a>
        <div class="line-price"><span class="price-new">${formatPrice(getFinalPrice(p))}</span>${oldPrice}</div>
      </div>
      <div class="line-qty">${qtyHTML}</div>
      <div class="line-total">${outOfStock ? '—' : formatPrice(getFinalPrice(p) * line.quantity)}</div>
      <button type="button" class="line-remove" data-action="remove" aria-label="Xoá ${escapeHtml(p.name)} khỏi giỏ" title="Xoá">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </li>`;
}

function renderEmpty() {
  document.getElementById('cart-count-text').textContent = '';
  document.getElementById('cart-content').innerHTML = `
    <div class="empty-state cart-empty">
      <svg viewBox="0 0 24 24" width="72" height="72" aria-hidden="true"><path d="M3 4h2l2.4 11h10.2L20 7H6.2" fill="none" stroke="#b48cff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="19" r="1.4" fill="#b48cff"/><circle cx="17" cy="19" r="1.4" fill="#b48cff"/></svg>
      <h2>Giỏ hàng đang trống</h2>
      <p>Hãy chọn vài món đồ công nghệ ưng ý nhé.</p>
      <a href="products.html" class="btn btn-primary">Mua sắm ngay</a>
    </div>`;
}

function renderCart() {
  const lines = getCartLines();
  if (lines.length === 0) { renderEmpty(); return; }

  const summary = calcSummary(lines);
  document.getElementById('cart-count-text').textContent = `(${getCartCount()} sản phẩm)`;

  const savingRow = summary.saving > 0
    ? `<div class="summary-row saving"><span>Tiết kiệm</span><span>−${formatPrice(summary.saving)}</span></div>` : '';

  document.getElementById('cart-content').innerHTML = `
    <div class="cart-layout">
      <section class="cart-items card">
        <div class="cart-items-head">
          <span>Sản phẩm</span>
          <button type="button" class="link-danger" id="clear-cart">Xoá tất cả</button>
        </div>
        <ul class="cart-list" id="cart-list">${lines.map(lineHTML).join('')}</ul>
      </section>

      <aside class="cart-summary card">
        <h2>Tóm tắt giỏ hàng</h2>
        <div class="summary-row"><span>Số sản phẩm</span><span>${summary.count}</span></div>
        <div class="summary-row"><span>Tạm tính (giá gốc)</span><span>${formatPrice(summary.original)}</span></div>
        ${savingRow}
        <div class="summary-row total"><span>Tổng tiền</span><span>${formatPrice(summary.total)}</span></div>
        ${lines.some(l => l.product.stock <= 0)
          ? '<p class="summary-note">Sản phẩm hết hàng không được tính vào tổng tiền.</p>' : ''}
        <a href="products.html" class="btn btn-outline btn-block">Tiếp tục mua sắm</a>
      </aside>
    </div>`;
}

/* ---------- 4. SỰ KIỆN (gắn 1 lần cho khung ngoài, dùng ủy quyền sự kiện) ---------- */

function handleClick(e) {
  if (e.target.closest('#clear-cart')) {
    if (confirm('Xoá toàn bộ sản phẩm trong giỏ?')) {
      saveCart([]);
      renderCart();
    }
    return;
  }

  const button = e.target.closest('[data-action]');
  const line = e.target.closest('.cart-line');
  if (!button || !line || button.dataset.action === 'input') return;

  const product = productMap.get(Number(line.dataset.id));
  const current = Number(line.querySelector('.qty-input')?.value) || 1;

  if (button.dataset.action === 'remove') {
    if (confirm(`Xoá "${product.name}" khỏi giỏ hàng?`)) {
      removeLine(product.id);
      renderCart();
    }
  } else if (button.dataset.action === 'minus') {
    if (current <= 1) return; // tối thiểu 1, muốn bỏ hẳn thì bấm nút xoá
    setLineQuantity(product.id, current - 1);
    renderCart();
  } else if (button.dataset.action === 'plus') {
    if (current >= product.stock) {
      showToast(`Chỉ còn ${product.stock} sản phẩm trong kho.`, 'error');
      return;
    }
    setLineQuantity(product.id, current + 1);
    renderCart();
  }
}

// Gõ số lượng trực tiếp: tự đưa về khoảng 1..tồn kho
function handleChange(e) {
  if (e.target.dataset.action !== 'input') return;
  const line = e.target.closest('.cart-line');
  const product = productMap.get(Number(line.dataset.id));
  let qty = Math.floor(Number(e.target.value));
  if (!Number.isFinite(qty) || qty < 1) qty = 1;
  if (qty > product.stock) {
    qty = product.stock;
    showToast(`Chỉ còn ${product.stock} sản phẩm trong kho.`, 'error');
  }
  setLineQuantity(product.id, qty);
  renderCart();
}

/* ---------- 5. KHỞI ĐỘNG ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  // Giỏ gắn với tài khoản: chưa đăng nhập thì sang trang đăng nhập rồi quay lại
  if (!getCurrentUser()) {
    redirectToLogin();
    return;
  }

  try {
    const products = await getProducts();
    productMap = new Map(products.map(p => [p.id, p]));
  } catch (error) {
    document.getElementById('cart-content').innerHTML =
      '<div class="empty-state"><h2>Không tải được dữ liệu</h2><p>Hãy mở trang bằng Live Server.</p></div>';
    return;
  }

  const content = document.getElementById('cart-content');
  content.addEventListener('click', handleClick);
  content.addEventListener('change', handleChange);
  renderCart();

  // Tab khác đổi giỏ -> vẽ lại trang này
  window.addEventListener('storage', renderCart);
});
