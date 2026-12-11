(() => {
  "use strict";

  /**
   * Generates a crisp, self-contained SVG placeholder data URI for each product
   * so images render reliably offline and online with zero broken links.
   */
  function createPlaceholderImage({ bg, accent, label, glyph }) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" role="img" aria-label="${label}">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${bg}" />
            <stop offset="100%" stop-color="#e7e4dc" />
          </linearGradient>
        </defs>
        <rect width="640" height="480" fill="url(#g)" />
        <circle cx="320" cy="215" r="118" fill="${accent}" fill-opacity="0.12" />
        <circle cx="320" cy="215" r="84" fill="${accent}" fill-opacity="0.16" />
        <g transform="translate(260, 155)" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none">
          ${glyph}
        </g>
        <text x="320" y="392" text-anchor="middle" font-family="Inter, -apple-system, BlinkMacSystemFont, sans-serif" font-size="18" font-weight="600" letter-spacing="2" fill="#52525b">
          ${label.toUpperCase()}
        </text>
      </svg>
    `.trim();

    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  const PRODUCTS = [
    {
      id: "ae-bldc-ceiling-fan",
      sku: "AE-FN-101",
      title: "AeroSilent 1200mm BLDC Ceiling Fan",
      category: "Fans",
      price: 3499,
      description:
        "Energy-efficient brushless DC motor ceiling fan delivering 230 CMM high-air delivery at just 28W power consumption, complete with RF point-anywhere remote control.",
      highlights: [
        "Saves up to 65% electricity compared to induction fans",
        "100% copper winding with rust-free aluminum blades",
        "Includes timer, sleep mode & boost speed via remote"
      ],
      image: createPlaceholderImage({
        bg: "#eef3f5",
        accent: "#0f4c5c",
        label: "Fans / Ceiling Fan",
        glyph:
          '<circle cx="60" cy="60" r="10" /><path d="M60 50c-8-20 8-34 0-34s-8 14 0 34z" /><path d="M68 65c20-6 30 10 28 18s-18 2-28-18z" /><path d="M52 65c-20-6-30 10-28 18s18 2 28-18z" />'
      })
    },
    {
      id: "ae-pedestal-fan",
      sku: "AE-FN-102",
      title: "High-Velocity Oscillating Pedestal Fan",
      category: "Fans",
      price: 2790,
      description:
        "Aerodynamic 5-blade stand fan with smooth 90-degree oscillation, telescopic height adjustment, and a heavy weighted base for living rooms and workspaces.",
      highlights: [
        "3-speed piano switch control with 1350 RPM motor",
        "Thermal overload protector for safe continuous running",
        "Powder-coated close-mesh safety guard"
      ],
      image: createPlaceholderImage({
        bg: "#ebf2f0",
        accent: "#1b5e54",
        label: "Fans / Pedestal Fan",
        glyph:
          '<circle cx="60" cy="42" r="28" /><circle cx="60" cy="42" r="7" /><line x1="60" y1="70" x2="60" y2="104" /><path d="M36 104h48" />'
      })
    },
    {
      id: "ae-4k-smart-tv",
      sku: "AE-TV-201",
      title: "43-Inch 4K UHD Google Smart LED TV",
      category: "TV",
      price: 26990,
      description:
        "Bezel-less 4K Ultra HD LED television featuring HDR10 dynamic contrast, crisp Dolby Audio stereo speakers, and built-in dual-band Wi-Fi streaming.",
      highlights: [
        "3840 x 2160 4K HDR10 A+ Grade IPS panel",
        "3x HDMI (eARC) & 2x USB ports for consoles and drives",
        "24W box speakers with voice-enabled smart remote"
      ],
      image: createPlaceholderImage({
        bg: "#eef1f4",
        accent: "#284b63",
        label: "TV / 4K Smart LED",
        glyph:
          '<rect x="10" y="24" width="100" height="62" rx="6" /><line x1="60" y1="86" x2="60" y2="100" /><path d="M38 100h44" />'
      })
    },
    {
      id: "ae-qled-tv-55",
      sku: "AE-TV-202",
      title: "55-Inch QLED Ultra HD Smart TV",
      category: "TV",
      price: 44990,
      description:
        "Cinematic Quantum Dot 55-inch smart display engineered for vivid 100% color volume, smooth motion processing for live sports, and immersive home theatre viewing.",
      highlights: [
        "Quantum Dot QLED 4K panel with Dolby Vision support",
        "MEMC motion smoothing & low-latency game mode",
        "30W integrated speakers with Bluetooth audio out"
      ],
      image: createPlaceholderImage({
        bg: "#efeff5",
        accent: "#3c3b6e",
        label: "TV / 55-Inch QLED",
        glyph:
          '<rect x="6" y="20" width="108" height="68" rx="6" /><path d="M40 102l10-14h20l10 14" /><line x1="34" y1="102" x2="86" y2="102" />'
      })
    },
    {
      id: "ae-soundbar-21",
      sku: "AE-SP-301",
      title: "160W 2.1 Channel Bluetooth Soundbar",
      category: "Speakers",
      price: 8990,
      description:
        "Sleek TV soundbar paired with a deep-bass wired subwoofer to upgrade dialogue clarity, movies, and wireless music playback via Bluetooth 5.3.",
      highlights: [
        "160W RMS output with dedicated bass subwoofer",
        "HDMI ARC, Optical, AUX, USB & Bluetooth 5.3",
        "3 EQ presets: Movie, Music, and News dialogue mode"
      ],
      image: createPlaceholderImage({
        bg: "#f0f2ef",
        accent: "#2d5a4c",
        label: "Speakers / Soundbar",
        glyph:
          '<rect x="8" y="28" width="104" height="24" rx="6" /><rect x="34" y="64" width="52" height="42" rx="6" /><circle cx="60" cy="85" r="11" />'
      })
    },
    {
      id: "ae-party-speaker",
      sku: "AE-SP-302",
      title: "80W Portable Bluetooth Tower Speaker",
      category: "Speakers",
      price: 6490,
      description:
        "High-impact portable wireless speaker with dual full-range drivers, dynamic bass reflex port, wired karaoke mic jack, and up to 10 hours battery backup.",
      highlights: [
        "80W RMS punchy bass with TWS stereo pairing",
        "Built-in FM radio, USB MP3 playback & mic input",
        "Splash-resistant housing with top carry handle"
      ],
      image: createPlaceholderImage({
        bg: "#f5f1ea",
        accent: "#9a4a2a",
        label: "Speakers / Party Audio",
        glyph:
          '<rect x="28" y="14" width="64" height="94" rx="10" /><circle cx="60" cy="44" r="12" /><circle cx="60" cy="80" r="18" />'
      })
    },
    {
      id: "ae-steam-iron",
      sku: "AE-AP-401",
      title: "1600W Ceramic Steam Electric Iron",
      category: "Appliances",
      price: 1890,
      description:
        "Fast-heating electric steam iron with a scratch-resistant ceramic soleplate, vertical steam burst for hanging garments, and anti-drip thermostat control.",
      highlights: [
        "1600W rapid heat-up with precision fabric dial",
        "Self-clean anti-calc tank & 360-degree swivel cord",
        "ISI-certified safety thermal fuse protection"
      ],
      image: createPlaceholderImage({
        bg: "#f5efe6",
        accent: "#8c5a2b",
        label: "Appliances / Steam Iron",
        glyph:
          '<path d="M18 82h84l-10-28H42L18 82z" /><path d="M44 54V38h36l12 16" /><line x1="26" y1="94" x2="96" y2="94" />'
      })
    },
    {
      id: "ae-induction-cooktop",
      sku: "AE-AP-402",
      title: "2000W Touch Glass Induction Cooktop",
      category: "Appliances",
      price: 3290,
      description:
        "Micro-crystal glass induction stove featuring 8 Indian cooking presets, digital LED timer, automatic pan detection, and high-voltage surge protection.",
      highlights: [
        "2000W copper coil with feather-touch control panel",
        "Auto shut-off & voltage fluctuation safeguard",
        "Easy-clean shockproof crystal glass surface"
      ],
      image: createPlaceholderImage({
        bg: "#f4efe9",
        accent: "#6b4f3b",
        label: "Appliances / Cooktop",
        glyph:
          '<rect x="14" y="22" width="92" height="76" rx="8" /><circle cx="60" cy="54" r="20" /><circle cx="60" cy="54" r="9" /><line x1="34" y1="86" x2="86" y2="86" />'
      })
    }
  ];

  // State
  const state = {
    searchQuery: "",
    activeCategory: "All",
    activeProductId: null,
    modalQuantity: 1,
    cart: new Map() // productId -> quantity
  };

  // DOM References
  const productGrid = document.getElementById("product-grid");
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

  function formatPrice(amount) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount);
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

    return PRODUCTS.filter((product) => {
      const matchesCategory =
        state.activeCategory === "All" || product.category === state.activeCategory;

      if (!matchesCategory) return false;
      if (!query) return true;

      const searchableText = [
        product.title,
        product.category,
        product.description,
        product.sku,
        ...product.highlights
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }

  function renderProducts() {
    const filtered = getFilteredProducts();
    productGrid.innerHTML = "";

    if (filtered.length === 0) {
      emptyState.hidden = false;
      resultsStatus.textContent = `Showing 0 of ${PRODUCTS.length} products`;
      return;
    }

    emptyState.hidden = true;
    const categoryLabel =
      state.activeCategory === "All" ? "all categories" : state.activeCategory;
    resultsStatus.textContent = `Showing ${filtered.length} of ${PRODUCTS.length} products in ${categoryLabel}`;

    const fragment = document.createDocumentFragment();

    filtered.forEach((product) => {
      const card = document.createElement("article");
      card.className = "product-card";

      const inCartQty = state.cart.get(product.id) || 0;
      const badgeHtml =
        inCartQty > 0
          ? `<span class="card-cart-indicator">${inCartQty} in inquiry</span>`
          : "";

      card.innerHTML = `
        <div class="product-media">
          <img src="${product.image}" alt="${product.title}" loading="lazy" />
          ${badgeHtml}
        </div>
        <div class="product-content">
          <span class="category-tag">${product.category}</span>
          <h2 class="product-title">${product.title}</h2>
          <div class="product-footer">
            <p class="product-price">${formatPrice(product.price)}</p>
            <button type="button" class="btn btn-primary view-details-btn" data-product-id="${product.id}">
              View Details
            </button>
          </div>
        </div>
      `;

      fragment.appendChild(card);
    });

    productGrid.appendChild(fragment);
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
    if (!state.activeProductId) return;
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
    const product = PRODUCTS.find((item) => item.id === productId);
    if (!product) return;

    lastFocusedElement = triggerEl || document.activeElement;
    state.activeProductId = product.id;
    state.modalQuantity = 1;

    modalImage.src = product.image;
    modalImage.alt = product.title;
    modalCategory.textContent = product.category;
    modalSku.textContent = product.sku;
    modalTitle.textContent = product.title;
    modalPrice.textContent = formatPrice(product.price);
    modalDescription.textContent = product.description;

    modalHighlights.innerHTML = "";
    product.highlights.forEach((point) => {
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
    if (!state.activeProductId) return;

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
      const product = PRODUCTS.find((p) => p.id === productId);
      if (!product || qty <= 0) continue;

      totalQty += qty;
      totalAmount += product.price * qty;

      const li = document.createElement("li");
      li.className = "cart-item-row";
      li.innerHTML = `
        <div class="cart-item-info">
          <p class="cart-item-name">${product.title}</p>
          <p class="cart-item-meta">${qty} &times; ${formatPrice(product.price)} = ${formatPrice(product.price * qty)}</p>
        </div>
        <button type="button" class="cart-item-remove" data-remove-id="${product.id}" aria-label="Remove ${product.title}">
          Remove
        </button>
      `;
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

    state.cart.delete(removeBtn.dataset.removeId);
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
  renderProducts();
})();
