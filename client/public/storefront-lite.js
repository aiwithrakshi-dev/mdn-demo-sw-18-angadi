/*! Angadi storefront-lite · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
(function () {
  "use strict";
  var root = document.documentElement;
  var slug = document.querySelector("[data-shop-slug]")?.dataset.shopSlug || "";
  var cartKey = "angadi-cart-" + slug;
  var money = function (paise) { return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format((Number(paise) || 0) / 100); };
  var readCart = function () { return []; };
  var writeCartCount = function (items) { var count = items.reduce(function (sum, item) { return sum + Number(item.qty || 0); }, 0); document.querySelectorAll("[data-bag-count]").forEach(function (node) { node.textContent = String(count); }); };
  var loadCart = function () {
    var token = sessionStorage.getItem(cartKey);
    if (!token) return Promise.resolve(readCart());
    return fetch("/api/v1/public/shops/" + encodeURIComponent(slug) + "/cart/" + encodeURIComponent(token), { credentials: "include", headers: { Accept: "application/json" } })
      .then(function (response) { if (!response.ok) throw new Error("expired"); return response.json(); })
      .then(function (data) { var items = data.cart?.items || [];  return items; })
      .catch(function () { sessionStorage.removeItem(cartKey); return readCart(); });
  };
  var saveCart = function (items) {
    var token = sessionStorage.getItem(cartKey);
    var method = token ? "PUT" : "POST";
    var endpoint = "/api/v1/public/shops/" + encodeURIComponent(slug) + "/cart" + (token ? "/" + encodeURIComponent(token) : "");
    return fetch(endpoint, { method: method, credentials: "include", headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest", Accept: "application/json" }, body: JSON.stringify({ items: items }) })
      .then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.error?.message || "Your bag could not be updated."); return data; }); })
      .then(function (data) { var saved = data.cart || data; if (saved.token) sessionStorage.setItem(cartKey, saved.token);  writeCartCount(items); return items; });
  };
  var syncCount = function () { loadCart().then(writeCartCount).catch(function () {}); };
  var setTheme = function (theme) { root.classList.toggle("dark", theme === "dark"); try { localStorage.setItem("angadi-theme", theme); } catch (_) {} };
  var storedTheme = "";
  try { storedTheme = localStorage.getItem("angadi-theme") || ""; } catch (_) {}
  if (storedTheme) setTheme(storedTheme);
  document.querySelectorAll("[data-theme-toggle]").forEach(function (button) { button.addEventListener("click", function () { setTheme(root.classList.contains("dark") ? "light" : "dark"); }); });

  var search = document.querySelector("[data-catalog-search]");
  var grid = document.querySelector("[data-product-grid]");
  if (search && grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".product-tile"));
    var count = document.querySelector("[data-catalog-count]");
    var empty = document.querySelector("[data-empty-state]");
    search.addEventListener("input", function () {
      var query = search.value.trim().toLowerCase(); var shown = 0;
      cards.forEach(function (card) { var visible = card.textContent.toLowerCase().indexOf(query) >= 0; card.hidden = !visible; if (visible) shown += 1; });
      if (count) count.textContent = shown + (shown === 1 ? " product" : " products");
      if (empty) empty.hidden = shown !== 0;
    });
  }

  var detail = document.querySelector("[data-product-id]");
  if (detail) {
    var variants = Array.prototype.slice.call(detail.querySelectorAll("[data-variant-id]"));
    var price = detail.querySelector("[data-product-price]"); var qtyNode = detail.querySelector("[data-qty]"); var add = detail.querySelector("[data-add-to-bag]"); var status = detail.querySelector("[data-add-status]"); var qty = 1;
    var selected = function () { return variants.find(function (button) { return button.classList.contains("active") && !button.disabled; }) || variants.find(function (button) { return !button.disabled; }); };
    var update = function (button) { if (!button) { if (add) add.disabled = true; return; } variants.forEach(function (item) { item.classList.toggle("active", item === button); }); if (price) price.textContent = money(button.dataset.price); qty = Math.min(qty, Math.max(1, Number(button.dataset.stock) || 1)); if (qtyNode) qtyNode.textContent = String(qty); if (add) add.disabled = Number(button.dataset.stock) < 1; };
    variants.forEach(function (button) { button.addEventListener("click", function () { update(button); }); });
    detail.querySelector("[data-qty-minus]")?.addEventListener("click", function () { qty = Math.max(1, qty - 1); if (qtyNode) qtyNode.textContent = String(qty); });
    detail.querySelector("[data-qty-plus]")?.addEventListener("click", function () { var current = selected(); qty = Math.min(Number(current?.dataset.stock) || 1, qty + 1); if (qtyNode) qtyNode.textContent = String(qty); });
    if (add) add.addEventListener("click", function () {
      var current = selected(); if (!current) return; add.disabled = true; if (status) status.textContent = "Adding to your bag…";
      loadCart().then(function (items) { var productId = Number(detail.dataset.productId); var variantId = Number(current.dataset.variantId); var found = items.find(function (item) { return Number(item.productId) === productId && Number(item.variantId) === variantId; }); var next = found ? items.map(function (item) { return item === found ? Object.assign({}, item, { qty: Number(item.qty) + qty }) : item; }) : items.concat([{ productId: productId, variantId: variantId, qty: qty }]); return saveCart(next); }).then(function () { if (status) status.textContent = "Added to your bag. You can keep browsing or view your bag."; }).catch(function (error) { if (status) status.textContent = error.message; }).finally(function () { add.disabled = false; });
    });
    update(selected());
  }
  syncCount();
}());
