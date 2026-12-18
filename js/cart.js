let products = [];

function findProduct(id) {
  return products.find(p => p.id === id);
}

function changeQuantity(productId, step) {
  const cart = getCart();
  const item = findCartItem(cart, productId);
  const product = findProduct(productId);
  const newQty = item.quantity + step;

  if (newQty < 1) return;
  if (newQty > product.stock) {
    showToast('Chỉ còn ' + product.stock + ' sản phẩm trong kho.', 'error');
    return;
  }
  item.quantity = newQty;
  saveCart(cart);
  renderCart();
}

function setQuantity(productId, value) {
  const cart = getCart();
  const item = findCartItem(cart, productId);
  const product = findProduct(productId);
  let qty = Number(value);

  if (qty < 1) qty = 1;
  if (qty > product.stock) {
    qty = product.stock;
    showToast('Chỉ còn ' + product.stock + ' sản phẩm trong kho.', 'error');
  }
  item.quantity = qty;
  saveCart(cart);
  renderCart();
}

function removeItem(productId) {
  if (!confirm('Xoá sản phẩm này khỏi giỏ hàng?')) return;
  const cart = getCart().filter(item => item.productId !== productId);
  saveCart(cart);
  renderCart();
}

function clearCart() {
  if (!confirm('Xoá toàn bộ sản phẩm trong giỏ?')) return;
  saveCart([]);
  renderCart();
}

function renderCart() {
  const cart = getCart();
  const content = document.getElementById('cart-content');

  if (cart.length === 0) {
    document.getElementById('cart-count-text').textContent = '';
    content.innerHTML = `
      <div class="empty-state cart-empty">
        <h2>Giỏ hàng đang trống</h2>
        <p>Hãy chọn vài món đồ công nghệ ưng ý nhé.</p>
        <a href="products.html" class="btn btn-primary">Mua sắm ngay</a>
      </div>`;
    return;
  }

  let rows = '';
  let count = 0;
  let original = 0;
  let total = 0;

  for (const item of cart) {
    const p = findProduct(item.productId);
    if (!p) continue;

    const price = getFinalPrice(p);
    count += item.quantity;
    original += p.price * item.quantity;
    total += price * item.quantity;

    let oldPrice = '';
    if (p.salePrice) oldPrice = `<span class="price-old">${formatPrice(p.price)}</span>`;

    rows += `
      <li class="cart-line">
        <a href="product.html?id=${p.id}" class="line-thumb"><img src="${p.thumbnail}" alt="${p.name}"></a>
        <div class="line-info">
          <a href="product.html?id=${p.id}" class="line-name">${p.name}</a>
          <div class="line-price"><span class="price-new">${formatPrice(price)}</span>${oldPrice}</div>
        </div>
        <div class="line-qty">
          <div class="qty-box">
            <button type="button" class="qty-btn" onclick="changeQuantity(${p.id}, -1)">−</button>
            <input type="number" class="qty-input" value="${item.quantity}" min="1" max="${p.stock}" onchange="setQuantity(${p.id}, this.value)">
            <button type="button" class="qty-btn" onclick="changeQuantity(${p.id}, 1)">+</button>
          </div>
          <span class="line-stock">Còn ${p.stock}</span>
        </div>
        <div class="line-total">${formatPrice(price * item.quantity)}</div>
        <button type="button" class="line-remove" onclick="removeItem(${p.id})" title="Xoá">✕</button>
      </li>`;
  }

  let savingRow = '';
  if (original > total) {
    savingRow = `<div class="summary-row saving"><span>Tiết kiệm</span><span>−${formatPrice(original - total)}</span></div>`;
  }

  document.getElementById('cart-count-text').textContent = '(' + count + ' sản phẩm)';
  content.innerHTML = `
    <div class="cart-layout">
      <section class="cart-items card">
        <div class="cart-items-head">
          <span>Sản phẩm</span>
          <button type="button" class="link-danger" onclick="clearCart()">Xoá tất cả</button>
        </div>
        <ul class="cart-list">${rows}</ul>
      </section>

      <aside class="cart-summary card">
        <h2>Tóm tắt giỏ hàng</h2>
        <div class="summary-row"><span>Số sản phẩm</span><span>${count}</span></div>
        <div class="summary-row"><span>Tạm tính (giá gốc)</span><span>${formatPrice(original)}</span></div>
        ${savingRow}
        <div class="summary-row total"><span>Tổng tiền</span><span>${formatPrice(total)}</span></div>
        <a href="products.html" class="btn btn-outline btn-block">Tiếp tục mua sắm</a>
      </aside>
    </div>`;
}

document.addEventListener('DOMContentLoaded', async function () {
  if (!getCurrentUser()) {
    goToLogin();
    return;
  }
  products = await getProducts();
  renderCart();
});
