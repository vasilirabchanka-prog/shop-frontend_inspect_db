import { api, loadConfig, getBackendUrl } from "./api.js";

const $ = (sel) => document.querySelector(sel);

let categories = [];

function toast(msg, type = "success") {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

function fmtPrice(n) {
  return Number(n).toFixed(2);
}

async function checkBackend() {
  const el = $("#backend-status");
  try {
    const data = await api.health();
    el.className = "badge ok";
    el.textContent = `Backend OK · ${data.products} products`;
    return true;
  } catch {
    el.className = "badge err";
    el.textContent = "Backend unreachable — start shop-backend on port 3000";
    return false;
  }
}

function fillCategorySelects() {
  const opts = categories
    .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
    .join("");
  $("#filter-categoryId").innerHTML =
    '<option value="">All categories</option>' + opts;
  $("#product-categoryId").innerHTML =
    '<option value="" disabled selected>Select category</option>' + opts;
}

async function loadCategories() {
  const res = await api.listCategories();
  categories = res.data || [];
  fillCategorySelects();

  const tbody = $("#categories-body");
  if (!categories.length) {
    tbody.innerHTML =
      '<tr><td colspan="4" class="empty">No categories yet</td></tr>';
    return;
  }

  tbody.innerHTML = categories
    .map(
      (c) => `
    <tr>
      <td>${c.id}</td>
      <td><strong>${escapeHtml(c.name)}</strong><br><span class="tags">${escapeHtml(c.slug)}</span></td>
      <td>${escapeHtml(c.description || "—")}</td>
      <td><button type="button" class="danger" data-delete-cat="${c.id}">Delete</button></td>
    </tr>`
    )
    .join("");

  tbody.querySelectorAll("[data-delete-cat]").forEach((btn) => {
    btn.addEventListener("click", () => deleteCategory(btn.dataset.deleteCat));
  });
}

async function loadProducts(params = {}) {
  const usePost = $("#search-mode").value === "post";
  let res;
  if (usePost) {
    const body = collectFilters();
    body.query = body.q;
    delete body.q;
    res = await api.searchProducts(body);
  } else {
    res = await api.listProducts(params);
  }

  const products = res.data || [];
  const pag = res.pagination;
  $("#products-meta").textContent = pag
    ? `Showing ${products.length} of ${pag.total} (page ${pag.page}/${pag.totalPages})`
    : `${products.length} product(s)`;

  const tbody = $("#products-body");
  if (!products.length) {
    tbody.innerHTML =
      '<tr><td colspan="7" class="empty">No products match your filters</td></tr>';
    return;
  }

  const catName = (id) =>
    categories.find((c) => c.id === id)?.name ?? `#${id}`;

  tbody.innerHTML = products
    .map(
      (p) => `
    <tr>
      <td>${p.id}</td>
      <td><strong>${escapeHtml(p.name)}</strong><br><span class="tags">${escapeHtml(p.brand || "")} · ${(p.tags || []).join(", ")}</span></td>
      <td>${escapeHtml(catName(p.categoryId))}</td>
      <td>$${fmtPrice(p.price)}</td>
      <td>${p.stock}</td>
      <td>${p.rating ?? "—"}</td>
      <td><button type="button" class="danger" data-delete-prod="${p.id}">Delete</button></td>
    </tr>`
    )
    .join("");

  tbody.querySelectorAll("[data-delete-prod]").forEach((btn) => {
    btn.addEventListener("click", () => deleteProduct(btn.dataset.deleteProd));
  });
}

function collectFilters() {
  const get = (id) => $(id).value.trim();
  const data = {
    q: get("#filter-q"),
    categoryId: get("#filter-categoryId"),
    brand: get("#filter-brand"),
    minPrice: get("#filter-minPrice"),
    maxPrice: get("#filter-maxPrice"),
    minRating: get("#filter-minRating"),
    sortBy: get("#filter-sortBy"),
    sortOrder: get("#filter-sortOrder"),
    page: get("#filter-page") || "1",
    limit: get("#filter-limit") || "20",
  };
  if ($("#filter-inStock").checked) data.inStock = "true";
  return data;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function deleteCategory(id) {
  if (!confirm(`Delete category #${id}?`)) return;
  try {
    await api.deleteCategory(id);
    toast("Category deleted");
    await refreshAll();
  } catch (e) {
    toast(e.message, "error");
  }
}

async function deleteProduct(id) {
  if (!confirm(`Delete product #${id}?`)) return;
  try {
    await api.deleteProduct(id);
    toast("Product deleted");
    await loadProducts(collectFilters());
    await checkBackend();
  } catch (e) {
    toast(e.message, "error");
  }
}

async function refreshAll() {
  await loadCategories();
  await loadProducts(collectFilters());
  await checkBackend();
}

$("#category-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    await api.createCategory({
      name: fd.get("name"),
      description: fd.get("description"),
    });
    e.target.reset();
    toast("Category created");
    await refreshAll();
  } catch (err) {
    toast(err.message, "error");
  }
});

$("#product-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const tags = String(fd.get("tags") || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  try {
    await api.createProduct({
      name: fd.get("name"),
      description: fd.get("description"),
      price: Number(fd.get("price")),
      stock: Number(fd.get("stock")),
      categoryId: Number(fd.get("categoryId")),
      brand: fd.get("brand"),
      tags,
      rating: fd.get("rating") ? Number(fd.get("rating")) : 0,
      isActive: true,
    });
    e.target.reset();
    toast("Product created");
    await refreshAll();
  } catch (err) {
    toast(err.message, "error");
  }
});

$("#btn-search").addEventListener("click", async () => {
  try {
    await loadProducts(collectFilters());
  } catch (e) {
    toast(e.message, "error");
  }
});

$("#btn-reset-filters").addEventListener("click", () => {
  $("#filters-form").reset();
  $("#filter-inStock").checked = false;
  loadProducts({}).catch((e) => toast(e.message, "error"));
});

$("#btn-refresh").addEventListener("click", () => {
  refreshAll().catch((e) => toast(e.message, "error"));
});

async function init() {
  await loadConfig();
  $("#backend-url").textContent = getBackendUrl();
  $("#frontend-url").textContent = window.location.origin;

  const ok = await checkBackend();
  if (ok) {
    try {
      await refreshAll();
    } catch (e) {
      toast(e.message, "error");
    }
  }
}

init();
