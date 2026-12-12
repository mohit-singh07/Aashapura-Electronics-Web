(() => {
  "use strict";

  const {
    getClient,
    formatPrice,
    getProductImage
  } = window.AppSupabase;

  // State
  const state = {
    products: [],
    isLoading: true,
    errorMessage: "",
    searchQuery: "",
    activeCategory: "All",
    activeProductId: null,
    modalQuantity: 1,
    cart: new Map() // productId (number) -> quantity
  };

  // DOM References
  const productGrid = document.getElementById("product-grid");
  const catalogueLoading = document.getElementById("catalogue-loading");
  const catalogueError = document.getElementById("catalogue-error");
  const catalogueErrorMsg = document.getElementById("catalogue-error-msg");
  const retryLoadBtn = document.getElementById("retry-load-btn");
  const emptyState = document.getElementById("empty-state");
  const resultsStatus = document.getElementById("results-status");
  const searchInput = document.getElementById("search-input");
  const clearSearchBtn = document.getElementById("clear-search-btn");
  const filterButtons = Array.from(document.querySelectorAll(".filter-btn"));
  const resetFiltersBtn = document.getElementById("reset-filters-btn");

  const cartSummaryBtn = document.getElementById("cart-summary-btn");
  const headerCartCount = document.getElementById("header-cart-count");

  // Product Modal Elements
  const productModal = document.getElementById("product-modal");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalImage = document.getElementById("modal-image");
  const modalCategory = document.getElementById("modal-category");
  const modalSku = document.getElementById("modal-sku");
  const modalTitle = document.getElementById("modal-title");
  const modalPrice = document.getElementById("modal-price");
  const modalDescription = document.getElementById("modal-description");
  const modalHighlights = document.getElementById("modal-highlights");
  const qtyDecreaseBtn = document.getElementById("qty-decrease-btn");
  const qtyIncreaseBtn = document.getElementById("qty-increase-btn");
  const qtyValue = document.getElementById("qty-value");
  const addToCartBtn = document.getElementById("add-to-cart-btn");
  const modalItemInCart = document.getElementById("modal-item-in-cart");
  const modalTotalInCart = document.getElementById("modal-total-in-cart");

  // Cart Summary Modal Elements
  const cartModal = document.getElementById("cart-modal");
  const cartModalCloseBtn = document.getElementById("cart-modal-close-btn");
  const cartItemsList = document.getElementById("cart-items-list");
  const cartEmptyMsg = document.getElementById("cart-empty-msg");
  const cartSummaryQty = document.getElementById("cart-summary-qty");
  const cartSummaryTotal = document.getElementById("cart-summary-total");
  const clearCartBtn = document.getElementById("clear-cart-btn");
  const cartDoneBtn = document.getElementById("cart-done-btn");

  let lastFocusedElement = null;
  let confirmFeedbackTimer = null;

  function getTotalCartItems() {
    let total = 0;
    for (const qty of state.cart.values()) {
      total += qty;
    }
    return total;
  }

  function getFilteredProducts() {
    const query = state.searchQuery.trim().toLowerCase();

    return state.products.filter((product) => {
      const matchesCategory =
        state.activeCategory === "All" || product.category === state.activeCategory;

      if (!matchesCategory) return false;
      if (!query) return true;

      const highlights = Array.isArray(product.highlights) ? product.highlights : [];
      const searchableText = [
        product.title,
        product.category,
        product.description,
        product.sku,
        ...highlights
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }

  function createProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";

    const media = document.createElement("div");
    media.className = "product-media";

    const img = document.createElement("img");
    img.src = getProductImage(product);
    img.alt = product.title;
    img.loading = "lazy";
    media.appendChild(img);

    const inCartQty = state.cart.get(product.id) || 0;
    if (inCartQty > 0) {
      const indicator = document.createElement("span");
      indicator.className = "card-cart-indicator";
      indicator.textContent = `${inCartQty} in inquiry`;
      media.appendChild(indicator);
    }

    const content = document.createElement("div");
    content.className = "product-content";

    const categoryTag = document.createElement("span");
    categoryTag.className = "category-tag";
    categoryTag.textContent = product.category;

    const title = document.createElement("h2");
    title.className = "product-title";
    title.textContent = product.title;

    const footer = document.createElement("div");
    footer.className = "product-footer";

    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = formatPrice(product.price);

    const detailsBtn = document.createElement("button");
    detailsBtn.type = "button";
    detailsBtn.className = "btn btn-primary view-details-btn";
    detailsBtn.dataset.productId = String(product.id);
    detailsBtn.textContent = "View Details";

    footer.append(price, detailsBtn);
    content.append(categoryTag, title, footer);
    card.append(media, content);

    return card;
  }

  function renderProducts() {
    productGrid.innerHTML = "";

    if (state.isLoading) {
      catalogueLoading.hidden = false;
      catalogueError.hidden = true;
      emptyState.hidden = true;
      resultsStatus.textContent = "Loading catalogue...";
      return;
    }

    catalogueLoading.hidden = true;

    if (state.errorMessage) {
      catalogueError.hidden = false;
      catalogueErrorMsg.textContent = state.errorMessage;
      emptyState.hidden = true;
      resultsStatus.textContent = "Could not load products";
      return;
    }

    catalogueError.hidden = true;

    const filtered = getFilteredProducts();
    const totalCount = state.products.length;

    if (filtered.length === 0) {
      emptyState.hidden = false;
      resultsStatus.textContent = `Showing 0 of ${totalCount} products`;
      return;
    }

    emptyState.hidden = true;
    const categoryLabel =
      state.activeCategory === "All" ? "all categories" : state.activeCategory;
    resultsStatus.textContent = `Showing ${filtered.length} of ${totalCount} products in ${categoryLabel}`;

    const fragment = document.createDocumentFragment();
    filtered.forEach((product) => {
      fragment.appendChild(createProductCard(product));
    });

    productGrid.appendChild(fragment);
  }

  async function loadProducts() {
    state.isLoading = true;
    state.errorMessage = "";
    renderProducts();

    try {
      const supabase = getClient();
      const { data, error } = await supabase
        .from("products")
        .select("id, sku, title, category, price, description, highlights, image_url, created_at")
        .order("id", { ascending: true });

      if (error) {
        throw error;
      }

      state.products = (data || []).map((row) => ({
        ...row,
        id: Number(row.id),
        price: Number(row.price),
        highlights: Array.isArray(row.highlights) ? row.highlights : []
      }));
    } catch (err) {
      state.errorMessage =
        (err && err.message) || "Unable to connect to the product database.";
    } finally {
      state.isLoading = false;
      renderProducts();
    }
  }

  function updateHeaderCartUI() {
    const total = getTotalCartItems();
    headerCartCount.textContent = String(total);
    cartSummaryBtn.setAttribute(
      "aria-label",
      `Inquiry and cart item count: ${total} ${total === 1 ? "item" : "items"}`
    );
  }

  function updateModalCartStatus() {
    if (state.activeProductId === null) return;
    const itemCount = state.cart.get(state.activeProductId) || 0;
    const totalCount = getTotalCartItems();

    modalItemInCart.textContent = `${itemCount} of this item in inquiry / cart`;
    modalTotalInCart.textContent = `Total: ${totalCount}`;
  }

  function updateQuantityStepperUI() {
    qtyValue.textContent = String(state.modalQuantity);
    qtyDecreaseBtn.disabled = state.modalQuantity <= 1;
    qtyIncreaseBtn.disabled = state.modalQuantity >= 99;
  }

  function openProductModal(productId, triggerEl) {
    const numericId = Number(productId);
    const product = state.products.find((item) => item.id === numericId);
    if (!product) return;

    lastFocusedElement = triggerEl || document.activeElement;
    state.activeProductId = product.id;
    state.modalQuantity = 1;

    modalImage.src = getProductImage(product);
    modalImage.alt = product.title;
    modalCategory.textContent = product.category;
    modalSku.textContent = product.sku;
    modalTitle.textContent = product.title;
    modalPrice.textContent = formatPrice(product.price);
    modalDescription.textContent = product.description;

    modalHighlights.innerHTML = "";
    (product.highlights || []).forEach((point) => {
      const li = document.createElement("li");
      li.textContent = point;
      modalHighlights.appendChild(li);
    });

    resetAddButtonFeedback();
    updateQuantityStepperUI();
    updateModalCartStatus();

    productModal.hidden = false;
    document.body.classList.add("modal-open");
    modalCloseBtn.focus();
  }

  function closeProductModal() {
    if (productModal.hidden) return;
    productModal.hidden = true;
    document.body.classList.remove("modal-open");
    state.activeProductId = null;
    resetAddButtonFeedback();

    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  function resetAddButtonFeedback() {
    if (confirmFeedbackTimer) {
      clearTimeout(confirmFeedbackTimer);
      confirmFeedbackTimer = null;
    }
    addToCartBtn.classList.remove("is-confirmed");
    addToCartBtn.textContent = "Add to Inquiry / Cart";
  }

  function handleAddToCart() {
    if (state.activeProductId === null) return;

    const currentQty = state.cart.get(state.activeProductId) || 0;
    const nextQty = currentQty + state.modalQuantity;
    state.cart.set(state.activeProductId, nextQty);

    updateHeaderCartUI();
    updateModalCartStatus();
    renderProducts();

    addToCartBtn.classList.add("is-confirmed");
    addToCartBtn.textContent = `Added ${state.modalQuantity} to Inquiry / Cart`;

    if (confirmFeedbackTimer) clearTimeout(confirmFeedbackTimer);
    confirmFeedbackTimer = setTimeout(() => {
      addToCartBtn.classList.remove("is-confirmed");
      addToCartBtn.textContent = "Add to Inquiry / Cart";
    }, 1500);
  }

  function renderCartModal() {
    cartItemsList.innerHTML = "";
    let totalQty = 0;
    let totalAmount = 0;

    for (const [productId, qty] of state.cart.entries()) {
      const product = state.products.find((p) => p.id === productId);
      if (!product || qty <= 0) continue;

      totalQty += qty;
      totalAmount += product.price * qty;

      const li = document.createElement("li");
      li.className = "cart-item-row";

      const info = document.createElement("div");
      info.className = "cart-item-info";

      const name = document.createElement("p");
      name.className = "cart-item-name";
      name.textContent = product.title;

      const meta = document.createElement("p");
      meta.className = "cart-item-meta";
      meta.textContent = `${qty} \u00d7 ${formatPrice(product.price)} = ${formatPrice(product.price * qty)}`;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "cart-item-remove";
      removeBtn.dataset.removeId = String(product.id);
      removeBtn.setAttribute("aria-label", `Remove ${product.title}`);
      removeBtn.textContent = "Remove";

      info.append(name, meta);
      li.append(info, removeBtn);
      cartItemsList.appendChild(li);
    }

    const isEmpty = totalQty === 0;
    cartEmptyMsg.hidden = !isEmpty;
    cartItemsList.hidden = isEmpty;
    clearCartBtn.disabled = isEmpty;

    cartSummaryQty.textContent = String(totalQty);
    cartSummaryTotal.textContent = formatPrice(totalAmount);
  }

  function openCartModal() {
    lastFocusedElement = document.activeElement;
    renderCartModal();
    cartModal.hidden = false;
    document.body.classList.add("modal-open");
    cartModalCloseBtn.focus();
  }

  function closeCartModal() {
    if (cartModal.hidden) return;
    cartModal.hidden = true;
    document.body.classList.remove("modal-open");

    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  function trapModalFocus(modalEl, event) {
    if (event.key !== "Tab") return;

    const focusable = Array.from(
      modalEl.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null);

    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function resetAllFilters() {
    state.searchQuery = "";
    state.activeCategory = "All";
    searchInput.value = "";
    clearSearchBtn.hidden = true;

    filterButtons.forEach((btn) => {
      const isAll = btn.dataset.category === "All";
      btn.classList.toggle("is-active", isAll);
      btn.setAttribute("aria-pressed", String(isAll));
    });

    renderProducts();
  }

  // Event Listeners
  searchInput.addEventListener("input", (event) => {
    state.searchQuery = event.target.value;
    clearSearchBtn.hidden = state.searchQuery.length === 0;
    renderProducts();
  });

  clearSearchBtn.addEventListener("click", () => {
    state.searchQuery = "";
    searchInput.value = "";
    clearSearchBtn.hidden = true;
    renderProducts();
    searchInput.focus();
  });

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const selected = button.dataset.category || "All";
      state.activeCategory = selected;

      filterButtons.forEach((btn) => {
        const isActive = btn === button;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      });

      renderProducts();
    });
  });

  resetFiltersBtn.addEventListener("click", resetAllFilters);
  retryLoadBtn.addEventListener("click", loadProducts);

  productGrid.addEventListener("click", (event) => {
    const btn = event.target.closest(".view-details-btn");
    if (!btn) return;
    openProductModal(btn.dataset.productId, btn);
  });

  qtyDecreaseBtn.addEventListener("click", () => {
    if (state.modalQuantity > 1) {
      state.modalQuantity -= 1;
      updateQuantityStepperUI();
    }
  });

  qtyIncreaseBtn.addEventListener("click", () => {
    if (state.modalQuantity < 99) {
      state.modalQuantity += 1;
      updateQuantityStepperUI();
    }
  });

  addToCartBtn.addEventListener("click", handleAddToCart);

  modalCloseBtn.addEventListener("click", closeProductModal);
  productModal.addEventListener("click", (event) => {
    if (event.target === productModal) {
      closeProductModal();
    }
  });

  cartSummaryBtn.addEventListener("click", openCartModal);
  cartModalCloseBtn.addEventListener("click", closeCartModal);
  cartDoneBtn.addEventListener("click", closeCartModal);

  cartModal.addEventListener("click", (event) => {
    if (event.target === cartModal) {
      closeCartModal();
    }
  });

  cartItemsList.addEventListener("click", (event) => {
    const removeBtn = event.target.closest(".cart-item-remove");
    if (!removeBtn) return;

    state.cart.delete(Number(removeBtn.dataset.removeId));
    updateHeaderCartUI();
    renderCartModal();
    renderProducts();
  });

  clearCartBtn.addEventListener("click", () => {
    state.cart.clear();
    updateHeaderCartUI();
    renderCartModal();
    renderProducts();
  });

  document.addEventListener("keydown", (event) => {
    if (!productModal.hidden) {
      if (event.key === "Escape") {
        closeProductModal();
      } else {
        trapModalFocus(productModal, event);
      }
    } else if (!cartModal.hidden) {
      if (event.key === "Escape") {
        closeCartModal();
      } else {
        trapModalFocus(cartModal, event);
      }
    }
  });

  // Initial Render
  updateHeaderCartUI();
  loadProducts();
})();
