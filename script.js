(() => {
  "use strict";

  const {
    getClient,
    formatPrice,
    applyProductImage
  } = window.AppSupabase;

  const supabase = getClient();
  const GUEST_CART_KEY = "aashapura_guest_cart_v1";

  // State
  const state = {
    products: [],
    isLoading: true,
    errorMessage: "",
    searchQuery: "",
    activeCategory: "All",
    activeProductId: null,
    modalQuantity: 1,
    session: null,
    profileName: "",
    cart: new Map() // productId (number) -> quantity
  };

  // DOM References
  const headerLoginLink = document.getElementById("header-login-link");
  const headerUserPill = document.getElementById("header-user-pill");
  const headerAdminPortalLink = document.getElementById("header-admin-portal-link");
  const headerSignoutBtn = document.getElementById("header-signout-btn");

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
  const drawerFilterButtons = Array.from(document.querySelectorAll(".drawer-filter-btn"));
  const resetFiltersBtn = document.getElementById("reset-filters-btn");

  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileActiveCat = document.getElementById("mobile-active-cat");
  const mobileDrawerBackdrop = document.getElementById("mobile-drawer-backdrop");
  const mobileCategoryDrawer = document.getElementById("mobile-category-drawer");
  const mobileDrawerCloseBtn = document.getElementById("mobile-drawer-close-btn");
  const drawerLoginLink = document.getElementById("drawer-login-link");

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
  const cartSyncStatus = document.getElementById("cart-sync-status");
  const cartItemsList = document.getElementById("cart-items-list");
  const cartEmptyMsg = document.getElementById("cart-empty-msg");
  const cartSummaryQty = document.getElementById("cart-summary-qty");
  const cartSummaryTotal = document.getElementById("cart-summary-total");
  const clearCartBtn = document.getElementById("clear-cart-btn");
  const cartDoneBtn = document.getElementById("cart-done-btn");

  let lastFocusedElement = null;
  let confirmFeedbackTimer = null;

  function isAdminUser(user) {
    return Boolean(user && user.app_metadata && user.app_metadata.role === "admin");
  }

  function readGuestCart() {
    const map = new Map();
    try {
      const raw = window.localStorage.getItem(GUEST_CART_KEY);
      if (!raw) return map;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        for (const [key, val] of Object.entries(parsed)) {
          const id = Number(key);
          const qty = Number(val);
          if (Number.isInteger(id) && id > 0 && Number.isInteger(qty) && qty > 0) {
            map.set(id, Math.min(qty, 99));
          }
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return map;
  }

  function writeGuestCart(cartMap) {
    try {
      const obj = {};
      for (const [id, qty] of cartMap.entries()) {
        if (qty > 0) obj[String(id)] = qty;
      }
      window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(obj));
    } catch {
      // Ignore storage write errors
    }
  }

  function clearGuestCartStorage() {
    try {
      window.localStorage.removeItem(GUEST_CART_KEY);
    } catch {
      // Ignore storage clear errors
    }
  }

  function updateCartSyncStatusUI() {
    cartSyncStatus.innerHTML = "";
    const user = state.session && state.session.user;

    if (user) {
      const label = state.profileName || user.email || "your account";
      cartSyncStatus.textContent = `Saved to your account (${label}).`;
      cartSyncStatus.className = "cart-sync-status is-synced";
      return;
    }

    cartSyncStatus.className = "cart-sync-status";
    const prefix = document.createTextNode("Guest cart on this device. ");
    const loginLink = document.createElement("a");
    loginLink.href = "login.html";
    loginLink.textContent = "Log in or Sign up";
    const suffix = document.createTextNode(" to save your cart to your account.");
    cartSyncStatus.append(prefix, loginLink, suffix);
  }

  function updateHeaderAuthUI() {
    const user = state.session && state.session.user;

    if (!user) {
      headerLoginLink.hidden = false;
      headerUserPill.hidden = true;
      headerUserPill.textContent = "";
      headerAdminPortalLink.hidden = true;
      headerSignoutBtn.hidden = true;
      if (drawerLoginLink) {
        drawerLoginLink.href = "login.html";
        drawerLoginLink.textContent = "Client Login / Sign Up";
      }
      updateCartSyncStatusUI();
      return;
    }

    headerLoginLink.hidden = true;
    headerSignoutBtn.hidden = false;

    if (isAdminUser(user)) {
      headerUserPill.hidden = true;
      headerAdminPortalLink.hidden = false;
      if (drawerLoginLink) {
        drawerLoginLink.href = "admin.html";
        drawerLoginLink.textContent = "Open Admin Portal";
      }
    } else {
      const displayLabel = state.profileName || user.email || "Client";
      headerUserPill.textContent = displayLabel;
      headerUserPill.title = user.email || displayLabel;
      headerUserPill.hidden = false;
      headerAdminPortalLink.hidden = true;
      if (drawerLoginLink) {
        drawerLoginLink.href = "login.html";
        drawerLoginLink.textContent = `Account (${displayLabel})`;
      }
    }

    updateCartSyncStatusUI();
  }

  async function loadUserProfileAndCart(session) {
    const user = session && session.user;
    if (!user) {
      state.profileName = "";
      state.cart = readGuestCart();
      updateHeaderAuthUI();
      updateHeaderCartUI();
      renderProducts();
      return;
    }

    // Load display name from profile / user metadata
    const metaName = (user.user_metadata && user.user_metadata.full_name) || "";
    state.profileName = metaName;

    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();

      if (profile && profile.full_name) {
        state.profileName = profile.full_name;
      }
    } catch {
      // Fallback to metadata/email
    }

    // Load saved cart items from Supabase and merge any guest items
    try {
      const guestItems = readGuestCart();

      const { data: savedRows, error } = await supabase
        .from("cart_items")
        .select("product_id, quantity")
        .eq("user_id", user.id);

      if (error) throw error;

      const mergedMap = new Map();
      (savedRows || []).forEach((row) => {
        const pid = Number(row.product_id);
        const qty = Number(row.quantity);
        if (pid > 0 && qty > 0) {
          mergedMap.set(pid, Math.min(qty, 99));
        }
      });

      if (guestItems.size > 0) {
        const upserts = [];
        for (const [pid, guestQty] of guestItems.entries()) {
          const validProduct = state.products.length === 0 || state.products.some((p) => p.id === pid);
          if (!validProduct) continue;

          const nextQty = Math.min((mergedMap.get(pid) || 0) + guestQty, 99);
          mergedMap.set(pid, nextQty);
          upserts.push({
            user_id: user.id,
            product_id: pid,
            quantity: nextQty
          });
        }

        if (upserts.length > 0) {
          await supabase
            .from("cart_items")
            .upsert(upserts, { onConflict: "user_id,product_id" });
        }
        clearGuestCartStorage();
      }

      state.cart = mergedMap;
    } catch {
      // Keep current map if offline
    }

    updateHeaderAuthUI();
    updateHeaderCartUI();
    updateModalCartStatus();
    renderProducts();
    if (!cartModal.hidden) {
      renderCartModal();
    }
  }

  async function persistCartItem(productId, quantity) {
    const user = state.session && state.session.user;
    if (!user) {
      writeGuestCart(state.cart);
      return;
    }

    if (quantity <= 0) {
      await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", productId);
    } else {
      await supabase
        .from("cart_items")
        .upsert(
          {
            user_id: user.id,
            product_id: productId,
            quantity: Math.min(quantity, 99)
          },
          { onConflict: "user_id,product_id" }
        );
    }
  }

  async function persistClearCart() {
    const user = state.session && state.session.user;
    if (!user) {
      clearGuestCartStorage();
      return;
    }

    await supabase
      .from("cart_items")
      .delete()
      .eq("user_id", user.id);
  }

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
    applyProductImage(img, product);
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
      if (!cartModal.hidden) {
        renderCartModal();
      }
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

    applyProductImage(modalImage, product);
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

  async function handleAddToCart() {
    if (state.activeProductId === null) return;

    const productId = state.activeProductId;
    const currentQty = state.cart.get(productId) || 0;
    const nextQty = Math.min(currentQty + state.modalQuantity, 99);
    state.cart.set(productId, nextQty);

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

    await persistCartItem(productId, nextQty);
  }

  function renderCartModal() {
    updateCartSyncStatusUI();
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

      const controls = document.createElement("div");
      controls.className = "cart-item-controls";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "cart-mini-btn";
      decBtn.dataset.action = "dec";
      decBtn.dataset.productId = String(product.id);
      decBtn.setAttribute("aria-label", `Decrease quantity of ${product.title}`);
      decBtn.textContent = "\u2212";

      const qtySpan = document.createElement("span");
      qtySpan.className = "cart-mini-qty";
      qtySpan.textContent = String(qty);

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "cart-mini-btn";
      incBtn.dataset.action = "inc";
      incBtn.dataset.productId = String(product.id);
      incBtn.setAttribute("aria-label", `Increase quantity of ${product.title}`);
      incBtn.textContent = "+";

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "cart-item-remove";
      removeBtn.dataset.action = "remove";
      removeBtn.dataset.productId = String(product.id);
      removeBtn.setAttribute("aria-label", `Remove ${product.title}`);
      removeBtn.textContent = "Remove";

      info.append(name, meta);
      controls.append(decBtn, qtySpan, incBtn, removeBtn);
      li.append(info, controls);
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

  function setActiveCategory(category) {
    const selected = category || "All";
    state.activeCategory = selected;

    filterButtons.forEach((btn) => {
      const isActive = btn.dataset.category === selected;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    drawerFilterButtons.forEach((btn) => {
      const isActive = btn.dataset.category === selected;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    if (mobileActiveCat) {
      mobileActiveCat.textContent = selected;
    }

    renderProducts();
  }

  function openMobileDrawer() {
    lastFocusedElement = mobileMenuBtn || document.activeElement;
    mobileDrawerBackdrop.hidden = false;
    mobileCategoryDrawer.hidden = false;
    document.body.classList.add("modal-open");
    mobileMenuBtn.setAttribute("aria-expanded", "true");

    requestAnimationFrame(() => {
      mobileDrawerBackdrop.classList.add("is-open");
      mobileCategoryDrawer.classList.add("is-open");
      mobileDrawerCloseBtn.focus();
    });
  }

  function closeMobileDrawer() {
    if (mobileCategoryDrawer.hidden) return;
    mobileDrawerBackdrop.classList.remove("is-open");
    mobileCategoryDrawer.classList.remove("is-open");
    mobileMenuBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("modal-open");

    setTimeout(() => {
      if (!mobileCategoryDrawer.classList.contains("is-open")) {
        mobileDrawerBackdrop.hidden = true;
        mobileCategoryDrawer.hidden = true;
      }
    }, 220);

    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  function resetAllFilters() {
    state.searchQuery = "";
    searchInput.value = "";
    clearSearchBtn.hidden = true;
    setActiveCategory("All");
  }

  // Event Listeners
  headerSignoutBtn.addEventListener("click", async () => {
    await supabase.auth.signOut();
    state.session = null;
    state.profileName = "";
    state.cart = readGuestCart();
    updateHeaderAuthUI();
    updateHeaderCartUI();
    renderProducts();
    if (!cartModal.hidden) {
      renderCartModal();
    }
  });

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
      setActiveCategory(button.dataset.category || "All");
    });
  });

  drawerFilterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setActiveCategory(button.dataset.category || "All");
      closeMobileDrawer();
    });
  });

  mobileMenuBtn.addEventListener("click", openMobileDrawer);
  mobileDrawerCloseBtn.addEventListener("click", closeMobileDrawer);
  mobileDrawerBackdrop.addEventListener("click", closeMobileDrawer);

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

  cartItemsList.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;

    const action = btn.dataset.action;
    const productId = Number(btn.dataset.productId);
    const currentQty = state.cart.get(productId) || 0;
    let nextQty = currentQty;

    if (action === "remove") {
      nextQty = 0;
    } else if (action === "dec") {
      nextQty = currentQty - 1;
    } else if (action === "inc") {
      nextQty = Math.min(currentQty + 1, 99);
    }

    if (nextQty <= 0) {
      state.cart.delete(productId);
    } else {
      state.cart.set(productId, nextQty);
    }

    updateHeaderCartUI();
    renderCartModal();
    renderProducts();
    await persistCartItem(productId, nextQty);
  });

  clearCartBtn.addEventListener("click", async () => {
    state.cart.clear();
    updateHeaderCartUI();
    renderCartModal();
    renderProducts();
    await persistClearCart();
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
    } else if (!mobileCategoryDrawer.hidden) {
      if (event.key === "Escape") {
        closeMobileDrawer();
      } else {
        trapModalFocus(mobileCategoryDrawer, event);
      }
    }
  });

  supabase.auth.onAuthStateChange((_event, session) => {
    const prevUserId = state.session && state.session.user && state.session.user.id;
    const nextUserId = session && session.user && session.user.id;
    state.session = session;
    if (prevUserId !== nextUserId) {
      loadUserProfileAndCart(session);
    } else {
      updateHeaderAuthUI();
    }
  });

  // Boot
  (async () => {
    updateHeaderCartUI();
    await loadProducts();
    const { data } = await supabase.auth.getSession();
    state.session = data.session;
    await loadUserProfileAndCart(data.session);
  })();
})();
