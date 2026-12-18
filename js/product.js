let product = null;

function showImage(button, src) {
  document.getElementById('main-image').src = src;
  const thumbs = document.querySelectorAll('.thumb');
  for (const t of thumbs) t.classList.remove('active');
  button.classList.add('active');
}

function changeQty(step) {
  const input = document.getElementById('qty-input');
  let qty = Number(input.value) + step;
  if (qty < 1) qty = 1;
  if (qty > product.stock) qty = product.stock;
  input.value = qty;
}

function addProductToCart() {
  if (!getCurrentUser()) {
    goToLogin();
    return;
  }

  const qty = Number(document.getElementById('qty-input').value);
  if (qty < 1) {
    showToast('Số lượng không hợp lệ.', 'error');
    return;
  }

  const error = addToCart(product, qty);
  if (error) {
    showToast(error, 'error');
  } else {
    showToast('Đã thêm ' + qty + ' sản phẩm vào giỏ.');
    document.getElementById('qty-input').value = 1;
  }
}

function renderProduct(category, brand, related) {
  document.title = product.name + ' | HảoPC';

  document.getElementById('breadcrumb').innerHTML = `
    <a href="index.html">Trang chủ</a>
    <span><a href="products.html?category=${category.slug}">${category.name}</a></span>
    <span>${product.name}</span>`;

  let thumbs = '';
  for (let i = 0; i < product.images.length && product.images.length > 1; i++) {
    let active = '';
    if (i === 0) active = 'active';
    thumbs += `
      <button type="button" class="thumb ${active}" onclick="showImage(this, '${product.images[i]}')">
        <img src="${product.images[i]}" alt="">
      </button>`;
  }

  let priceHtml = `<div class="detail-price"><span class="price-new">${formatPrice(product.price)}</span></div>`;
  if (product.salePrice) {
    priceHtml = `
      <div class="detail-price">
        <span class="price-new">${formatPrice(product.salePrice)}</span>
        <span class="price-old">${formatPrice(product.price)}</span>
        <span class="badge-percent">-${getDiscountPercent(product)}%</span>
      </div>
      <p class="price-save">Tiết kiệm ${formatPrice(product.price - product.salePrice)}</p>`;
  }

  let buyHtml = '';
  if (product.stock > 0) {
    buyHtml = `
      <p class="stock stock-in">Còn hàng: <strong>${product.stock}</strong> sản phẩm</p>
      <div class="buy-row">
        <div class="qty-box">
          <button type="button" class="qty-btn" onclick="changeQty(-1)">−</button>
          <input type="number" id="qty-input" class="qty-input" value="1" min="1" max="${product.stock}">
          <button type="button" class="qty-btn" onclick="changeQty(1)">+</button>
        </div>
        <button type="button" class="btn btn-accent add-cart-btn" id="add-cart-btn" onclick="addProductToCart()">Thêm vào giỏ</button>
      </div>`;
  } else {
    buyHtml = `
      <p class="stock stock-out">Hết hàng</p>
      <button type="button" class="btn btn-block" disabled>Tạm hết hàng</button>`;
  }

  let specRows = '';
  for (const s of product.specs) {
    specRows += `<tr><th>${s.name}</th><td>${s.value}</td></tr>`;
  }

  let relatedHtml = '';
  if (related.length > 0) {
    relatedHtml = `
      <section class="section related">
        <div class="section-head"><h2 class="section-title">Sản phẩm cùng danh mục</h2></div>
        <div class="product-grid">${related.map(productCardHTML).join('')}</div>
      </section>`;
  }

  document.getElementById('product-detail').innerHTML = `
    <section class="detail-top card">
      <div class="gallery">
        <div class="gallery-main">
          <img id="main-image" src="${product.images[0]}" alt="${product.name}">
        </div>
        <div class="gallery-thumbs">${thumbs}</div>
      </div>
      <div class="detail-info">
        <h1 class="detail-name">${product.name}</h1>
        <p class="detail-meta">
          Hãng: <a href="products.html?brand=${brand.id}">${brand.name}</a>
          <span class="dot">•</span>
          Danh mục: <a href="products.html?category=${category.slug}">${category.name}</a>
        </p>
        ${priceHtml}
        ${buyHtml}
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
        <p class="detail-desc">${product.description}</p>
      </section>
      <section class="card">
        <h2 class="detail-heading">Thông số kỹ thuật</h2>
        <table class="spec-table"><tbody>${specRows}</tbody></table>
      </section>
    </div>

    ${relatedHtml}`;
}

document.addEventListener('DOMContentLoaded', async function () {
  const id = Number(getQueryParam('id'));
  const products = await getProducts();
  const categories = await getCategories();
  const brands = await getBrands();

  product = products.find(p => p.id === id);
  if (!product) {
    document.getElementById('product-detail').innerHTML = `
      <div class="empty-state">
        <h2>Không tìm thấy sản phẩm</h2>
        <a href="products.html" class="btn btn-primary">Xem tất cả sản phẩm</a>
      </div>`;
    return;
  }

  const category = categories.find(c => c.id === product.categoryId);
  const brand = brands.find(b => b.id === product.brandId);
  const related = products.filter(p => p.categoryId === product.categoryId && p.id !== product.id).slice(0, 4);

  renderProduct(category, brand, related);
});
