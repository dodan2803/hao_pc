const PAGE_SIZE = 12;

let products = [];
let categories = [];
let brands = [];

let selectedCategory = '';
let selectedBrands = [];
let keyword = '';
let currentPage = 1;

function findCategory(slug) {
  for (const c of categories) {
    if (c.slug === slug) return c;
  }
  return null;
}

function filterProducts() {
  const category = findCategory(selectedCategory);
  const result = [];

  for (const p of products) {
    if (category && p.categoryId !== category.id) continue;
    if (selectedBrands.length > 0 && !selectedBrands.includes(p.brandId)) continue;
    if (keyword && !p.name.toLowerCase().includes(keyword.toLowerCase())) continue;
    result.push(p);
  }
  return result;
}

function renderCategoryFilter() {
  let html = '';
  const list = [{ slug: '', name: 'Tất cả' }].concat(categories);

  for (const c of list) {
    let checked = '';
    if (c.slug === selectedCategory) checked = 'checked';
    html += `
      <li>
        <label class="filter-option">
          <input type="radio" name="category" ${checked} onchange="selectCategory('${c.slug}')">
          <span>${c.name}</span>
        </label>
      </li>`;
  }
  document.getElementById('category-filter').innerHTML = html;
}

function renderBrandFilter() {
  const category = findCategory(selectedCategory);
  let html = '';

  for (const b of brands) {
    let count = 0;
    for (const p of products) {
      if (p.brandId === b.id && (!category || p.categoryId === category.id)) count++;
    }
    if (count === 0) continue;

    let checked = '';
    if (selectedBrands.includes(b.id)) checked = 'checked';
    html += `
      <li>
        <label class="filter-option">
          <input type="checkbox" ${checked} onchange="toggleBrand(${b.id})">
          <span>${b.name}</span>
          <span class="filter-count">${count}</span>
        </label>
      </li>`;
  }
  document.getElementById('brand-filter').innerHTML = html;
}

function renderPagination(totalPages) {
  let html = '';
  if (totalPages > 1) {
    for (let i = 1; i <= totalPages; i++) {
      if (i === currentPage) {
        html += `<span class="page-link active">${i}</span>`;
      } else {
        html += `<a href="#" class="page-link" onclick="goToPage(${i}); return false;">${i}</a>`;
      }
    }
  }
  document.getElementById('pagination').innerHTML = html;
}

function render() {
  const result = filterProducts();
  const totalPages = Math.ceil(result.length / PAGE_SIZE);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = result.slice(start, start + PAGE_SIZE);

  const category = findCategory(selectedCategory);
  let title = 'Tất cả sản phẩm';
  if (category) title = category.name;
  document.getElementById('list-title').textContent = title;
  document.getElementById('breadcrumb-current').textContent = title;

  if (result.length === 0) {
    document.getElementById('result-count').textContent = 'Không tìm thấy sản phẩm nào';
    document.getElementById('product-list').innerHTML = `
      <div class="empty-state products-empty">
        <h2>Không có sản phẩm phù hợp</h2>
        <p>Thử bỏ bớt bộ lọc hoặc tìm bằng từ khoá khác.</p>
      </div>`;
  } else {
    document.getElementById('result-count').textContent = 'Tìm thấy ' + result.length + ' sản phẩm';
    document.getElementById('product-list').innerHTML = pageItems.map(productCardHTML).join('');
  }

  renderCategoryFilter();
  renderBrandFilter();
  renderPagination(totalPages);
}

function selectCategory(slug) {
  selectedCategory = slug;
  selectedBrands = [];
  currentPage = 1;
  render();
}

function toggleBrand(id) {
  if (selectedBrands.includes(id)) {
    selectedBrands = selectedBrands.filter(b => b !== id);
  } else {
    selectedBrands.push(id);
  }
  currentPage = 1;
  render();
}

function goToPage(page) {
  currentPage = page;
  render();
  window.scrollTo(0, 0);
}

function clearFilters() {
  selectedCategory = '';
  selectedBrands = [];
  keyword = '';
  currentPage = 1;
  document.querySelector('.search-form input').value = '';
  render();
}

function openFilter(open) {
  if (open) {
    document.getElementById('filter-panel').classList.add('open');
  } else {
    document.getElementById('filter-panel').classList.remove('open');
  }
  document.getElementById('filter-backdrop').hidden = !open;
}

document.addEventListener('DOMContentLoaded', async function () {
  products = await getProducts();
  categories = await getCategories();
  brands = await getBrands();

  selectedCategory = getQueryParam('category') || '';
  keyword = getQueryParam('q') || '';
  if (getQueryParam('brand')) selectedBrands = [Number(getQueryParam('brand'))];

  document.getElementById('clear-filters').onclick = clearFilters;
  document.getElementById('filter-open').onclick = function () { openFilter(true); };
  document.getElementById('filter-close').onclick = function () { openFilter(false); };
  document.getElementById('filter-backdrop').onclick = function () { openFilter(false); };

  render();
});
