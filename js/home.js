/* =====================================================================
 * home.js – TRANG CHỦ (Người 3)
 * Banner là HTML tĩnh trong index.html. File này vẽ 2 khối sản phẩm:
 *   - "Đang giảm giá": sản phẩm có giá giảm, giảm nhiều nhất lên trước
 *   - "Sản phẩm mới": mới thêm gần đây nhất lên trước (theo createdAt)
 * ===================================================================== */

const HOME_LIMIT = 8; // mỗi khối hiện 8 sản phẩm (2 hàng x 4)

// Đang giảm giá: còn hàng + có salePrice, % giảm giảm dần
function getSaleProducts(products) {
  return products
    .filter(p => p.salePrice && p.stock > 0)
    .sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a))
    .slice(0, HOME_LIMIT);
}

// Sản phẩm mới: chuỗi ngày "2026-11-25T09:00:00" so sánh được trực tiếp
function getNewProducts(products) {
  return [...products]  // copy mảng để sort không làm đổi mảng gốc
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, HOME_LIMIT);
}

function renderProductBlock(elementId, products) {
  const box = document.getElementById(elementId);
  box.innerHTML = products.length
    ? products.map(productCardHTML).join('')   // productCardHTML ở common.js
    : '<div class="empty-state products-empty">Chưa có sản phẩm.</div>';
}

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const products = await getProducts();
    renderProductBlock('sale-list', getSaleProducts(products));
    renderProductBlock('new-list', getNewProducts(products));
  } catch (error) {
    const message = '<div class="empty-state products-empty">Không tải được dữ liệu. Hãy mở trang bằng Live Server.</div>';
    document.getElementById('sale-list').innerHTML = message;
    document.getElementById('new-list').innerHTML = message;
  }
});
