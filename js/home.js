document.addEventListener('DOMContentLoaded', async function () {
  const products = await getProducts();

  const saleProducts = products.filter(p => p.salePrice && p.stock > 0);
  saleProducts.sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a));

  const newProducts = products.slice();
  newProducts.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  document.getElementById('sale-list').innerHTML = saleProducts.slice(0, 8).map(productCardHTML).join('');
  document.getElementById('new-list').innerHTML = newProducts.slice(0, 8).map(productCardHTML).join('');
});
