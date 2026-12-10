/* =====================================================================
 * products.js – TRANG DANH SÁCH SẢN PHẨM (Người 2)
 * Lọc theo danh mục (chọn 1) và hãng (chọn nhiều), tìm theo tên,
 * phân trang 12 sản phẩm/trang. Toàn bộ trạng thái lọc nằm trên URL:
 *   products.html?category=laptop&brand=1&brand=2&q=tuf&page=2
 * => tải lại trang, gửi link cho bạn, bấm Back đều giữ nguyên bộ lọc.
 * ===================================================================== */

const PAGE_SIZE = 12;

let allProducts = [];
let allCategories = [];
let allBrands = [];
let state = null; // { category, brands, q, page }

/* ---------- 1. TRẠNG THÁI <-> URL ---------- */

// Đọc trạng thái lọc từ URL hiện tại
function readStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const page = parseInt(params.get('page'), 10);
  return {
    category: params.get('category') || '',
    brands: params.getAll('brand').map(Number).filter(id => Number.isInteger(id) && id > 0),
    q: (params.get('q') || '').trim(),
    page: page > 0 ? page : 1
  };
}

// Tạo URL từ trạng thái (bỏ qua tham số rỗng cho gọn)
function buildUrl(s) {
  const params = new URLSearchParams();
  if (s.category) params.set('category', s.category);
  s.brands.forEach(id => params.append('brand', id));
  if (s.q) params.set('q', s.q);
  if (s.page > 1) params.set('page', s.page);
  const query = params.toString();
  return 'products.html' + (query ? '?' + query : '');
}

// Đổi bộ lọc: cập nhật state, ghi lên URL (pushState: không tải lại trang), vẽ lại.
// Đổi bộ lọc thì quay về trang 1, trừ khi đang đổi chính số trang.
function setState(changes) {
  state = { ...state, ...changes };
  if (!('page' in changes)) state.page = 1;
  history.pushState(null, '', buildUrl(state));
  render();
}

// Bấm Back / Forward của trình duyệt: đọc lại URL rồi vẽ lại
window.addEventListener('popstate', () => {
  state = readStateFromUrl();
  render();
});

/* ---------- 2. LỌC ---------- */

// Bỏ dấu, chữ thường: "Màn Hình" -> "man hinh", để gõ không dấu vẫn tìm được
function normalizeText(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd');
}

function getCurrentCategory() {
  return allCategories.find(c => c.slug === state.category) || null;
}

// Mỗi từ khoá đều phải có trong tên: "tuf asus" vẫn ra "Laptop ASUS TUF..."
function matchKeyword(product) {
  const words = normalizeText(state.q).split(/\s+/).filter(Boolean);
  const name = normalizeText(product.name);
  return words.every(w => name.includes(w));
}

function matchCategory(product) {
  const category = getCurrentCategory();
  return !category || product.categoryId === category.id;
}

function matchBrand(product) {
  return state.brands.length === 0 || state.brands.includes(product.brandId);
}

function filterProducts() {
  return allProducts.filter(p => matchCategory(p) && matchBrand(p) && matchKeyword(p));
}

/* ---------- 3. VẼ GIAO DIỆN ---------- */

function render() {
  const category = getCurrentCategory();
  const results = filterProducts();
  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  if (state.page > totalPages) state.page = totalPages; // ?page=99 -> trang cuối

  // Cắt đúng 12 sản phẩm của trang hiện tại
  const start = (state.page - 1) * PAGE_SIZE;
  const pageItems = results.slice(start, start + PAGE_SIZE);

  const title = category ? category.name : 'Tất cả sản phẩm';
  document.getElementById('list-title').textContent = title;
  document.getElementById('breadcrumb-current').textContent = title;
  document.title = title + ' | HảoPC';

  renderCategoryFilter();
  renderBrandFilter();
  renderActiveFilters();
  renderResultCount(results.length, start, pageItems.length);
  renderProductList(pageItems);
  renderPagination(totalPages);
  syncHeader();
}

// Danh mục: nút chọn 1 (radio), kèm số sản phẩm khớp từ khoá
function renderCategoryFilter() {
  const countFor = categoryId =>
    allProducts.filter(p => (!categoryId || p.categoryId === categoryId) && matchKeyword(p)).length;

  const items = [{ slug: '', name: 'Tất cả', id: 0 }, ...allCategories].map(c => `
    <li>
      <label class="filter-option">
        <input type="radio" name="category" value="${escapeHtml(c.slug)}" ${state.category === c.slug ? 'checked' : ''}>
        <span>${escapeHtml(c.name)}</span>
        <span class="filter-count">${countFor(c.id)}</span>
      </label>
    </li>`);
  document.getElementById('category-filter').innerHTML = items.join('');
}

// Hãng: ô tick chọn nhiều. Chỉ hiện các hãng có sản phẩm trong danh mục đang xem.
function renderBrandFilter() {
  const inScope = allProducts.filter(p => matchCategory(p) && matchKeyword(p));
  const brands = allBrands
    .map(b => ({ ...b, count: inScope.filter(p => p.brandId === b.id).length }))
    .filter(b => b.count > 0 || state.brands.includes(b.id));

  const list = document.getElementById('brand-filter');
  if (brands.length === 0) {
    list.innerHTML = '<li class="filter-empty">Không có hãng phù hợp</li>';
    return;
  }
  list.innerHTML = brands.map(b => `
    <li>
      <label class="filter-option">
        <input type="checkbox" name="brand" value="${b.id}" ${state.brands.includes(b.id) ? 'checked' : ''}>
        <span>${escapeHtml(b.name)}</span>
        <span class="filter-count">${b.count}</span>
      </label>
    </li>`).join('');
}

// Các "thẻ" bộ lọc đang bật, bấm ✕ để bỏ từng cái
function renderActiveFilters() {
  const chips = [];
  if (state.q) chips.push(`<button type="button" class="chip" data-remove="q">Từ khoá: “${escapeHtml(state.q)}” &times;</button>`);
  state.brands.forEach(id => {
    const brand = allBrands.find(b => b.id === id);
    if (brand) chips.push(`<button type="button" class="chip" data-remove="brand" data-id="${id}">${escapeHtml(brand.name)} &times;</button>`);
  });
  document.getElementById('active-filters').innerHTML = chips.join('');

  // Số bộ lọc đang bật hiện trên nút "Bộ lọc" (điện thoại)
  const total = state.brands.length + (state.category ? 1 : 0);
  document.getElementById('filter-open').textContent = total ? `Bộ lọc (${total})` : 'Bộ lọc';
}

function renderResultCount(total, start, shown) {
  document.getElementById('result-count').textContent = total === 0
    ? 'Không tìm thấy sản phẩm nào'
    : `Tìm thấy ${total} sản phẩm · hiển thị ${start + 1}–${start + shown}`;
}

function renderProductList(items) {
  const list = document.getElementById('product-list');
  if (items.length === 0) {
    list.innerHTML = `
      <div class="empty-state products-empty">
        <h2>Không có sản phẩm phù hợp</h2>
        <p>Thử bỏ bớt bộ lọc hoặc tìm bằng từ khoá khác.</p>
        <button type="button" class="btn btn-primary" data-action="clear">Xoá bộ lọc</button>
      </div>`;
    return;
  }
  list.innerHTML = items.map(productCardHTML).join(''); // productCardHTML ở common.js
}

// Phân trang: « 1 2 3 4 ». Mỗi nút là link thật (có href) để mở tab mới cũng được.
function renderPagination(totalPages) {
  const nav = document.getElementById('pagination');
  if (totalPages <= 1) { nav.innerHTML = ''; return; }

  const link = (page, label, extraClass = '', aria = '') =>
    `<a href="${buildUrl({ ...state, page })}" data-page="${page}" class="page-link ${extraClass}" ${aria}>${label}</a>`;

  const parts = [];
  parts.push(state.page > 1
    ? link(state.page - 1, '&laquo;', '', 'aria-label="Trang trước"')
    : '<span class="page-link disabled" aria-hidden="true">&laquo;</span>');

  for (let i = 1; i <= totalPages; i++) {
    // Ít hơn 8 trang: hiện hết. Nhiều trang: chỉ hiện trang đầu, cuối
    // và trang ngay trước/sau trang hiện tại, chỗ bị bỏ thay bằng "…"
    const near = Math.abs(i - state.page) <= 1;
    if (totalPages <= 7 || i === 1 || i === totalPages || near) {
      parts.push(i === state.page
        ? `<span class="page-link active" aria-current="page">${i}</span>`
        : link(i, i));
    } else if (i === 2 || i === totalPages - 1) {
      parts.push('<span class="page-dots">…</span>');
    }
  }

  parts.push(state.page < totalPages
    ? link(state.page + 1, '&raquo;', '', 'aria-label="Trang sau"')
    : '<span class="page-link disabled" aria-hidden="true">&raquo;</span>');

  nav.innerHTML = parts.join('');
}

// Header: ô tìm kiếm và thanh danh mục phải khớp với URL mới
function syncHeader() {
  const input = document.querySelector('.search-form input[name="q"]');
  if (input) input.value = state.q;
  renderCategoryNav(); // hàm ở common.js, đọc lại ?category= trên URL
}

/* ---------- 4. SỰ KIỆN ---------- */

function bindEvents() {
  // Chọn danh mục: bỏ các hãng không còn trong danh mục mới
  document.getElementById('category-filter').addEventListener('change', e => {
    const slug = e.target.value;
    const category = allCategories.find(c => c.slug === slug);
    const brands = category
      ? state.brands.filter(id => allProducts.some(p => p.brandId === id && p.categoryId === category.id))
      : state.brands;
    setState({ category: slug, brands });
  });

  // Tick / bỏ tick hãng
  document.getElementById('brand-filter').addEventListener('change', () => {
    const checked = [...document.querySelectorAll('#brand-filter input:checked')].map(i => Number(i.value));
    setState({ brands: checked });
  });

  // Bỏ từng thẻ bộ lọc
  document.getElementById('active-filters').addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    if (chip.dataset.remove === 'q') setState({ q: '' });
    else setState({ brands: state.brands.filter(id => id !== Number(chip.dataset.id)) });
  });

  // Xoá hết bộ lọc (nút ở cột lọc và nút trong ô "không có sản phẩm")
  const clearAll = () => setState({ category: '', brands: [], q: '' });
  document.getElementById('clear-filters').addEventListener('click', clearAll);
  document.getElementById('product-list').addEventListener('click', e => {
    if (e.target.closest('[data-action="clear"]')) clearAll();
  });

  // Phân trang: chặn tải lại trang, chỉ đổi state rồi cuộn lên đầu
  document.getElementById('pagination').addEventListener('click', e => {
    const a = e.target.closest('a[data-page]');
    if (!a) return;
    e.preventDefault();
    setState({ page: Number(a.dataset.page) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Ô tìm kiếm trên header: ở trang này thì giữ nguyên danh mục, hãng đang chọn
  const searchForm = document.querySelector('.search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', e => {
      e.preventDefault();
      setState({ q: searchForm.elements.q.value.trim() });
    });
  }

  // Điện thoại: mở / đóng cột lọc
  const panel = document.getElementById('filter-panel');
  const backdrop = document.getElementById('filter-backdrop');
  const toggle = open => {
    panel.classList.toggle('open', open);
    backdrop.hidden = !open;
    document.body.classList.toggle('no-scroll', open);
  };
  document.getElementById('filter-open').addEventListener('click', () => toggle(true));
  document.getElementById('filter-close').addEventListener('click', () => toggle(false));
  backdrop.addEventListener('click', () => toggle(false));
}

/* ---------- 5. KHỞI ĐỘNG ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  try {
    // Promise.all: tải 3 file JSON cùng lúc, đợi đủ cả 3
    [allProducts, allCategories, allBrands] = await Promise.all([getProducts(), getCategories(), getBrands()]);
  } catch (error) {
    document.getElementById('product-list').innerHTML =
      '<div class="empty-state products-empty"><h2>Không tải được dữ liệu</h2><p>Hãy mở trang bằng Live Server.</p></div>';
    return;
  }
  state = readStateFromUrl();
  bindEvents();
  render();
});
