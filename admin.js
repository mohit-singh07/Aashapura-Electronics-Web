(() => {
  "use strict";

  const {
    STORAGE_BUCKET,
    CATEGORIES,
    getClient,
    formatPrice,
    sanitizeImageUrl,
    getProductImage
  } = window.AppSupabase;

  const supabase = getClient();

  // State
  const state = {
    session: null,
    products: [],
    editingId: null,
    filterText: "",
    isSaving: false,
    objectPreviewUrl: null
  };

  // DOM Elements
  const signOutBtn = document.getElementById("sign-out-btn");
  const authLoading = document.getElementById("auth-loading");
  const authSection = document.getElementById("auth-section");
  const notAdminSection = document.getElementById("not-admin-section");
  const dashboardSection = document.getElementById("dashboard-section");

  const loginForm = document.getElementById("login-form");
  const loginEmail = document.getElementById("login-email");
  const loginPassword = document.getElementById("login-password");
  const loginSubmitBtn = document.getElementById("login-submit-btn");
  const authError = document.getElementById("auth-error");

  const nonAdminEmail = document.getElementById("non-admin-email");
  const promoteSqlPreview = document.getElementById("promote-sql-preview");
  const copySqlBtn = document.getElementById("copy-sql-btn");
  const refreshSessionBtn = document.getElementById("refresh-session-btn");
  const copySqlStatus = document.getElementById("copy-sql-status");

  const formHeading = document.getElementById("form-heading");
  const cancelEditBtn = document.getElementById("cancel-edit-btn");
  const productForm = document.getElementById("product-form");
  const productIdInput = document.getElementById("product-id");
  const titleInput = document.getElementById("product-title");
  const skuInput = document.getElementById("product-sku");
  const categorySelect = document.getElementById("product-category");
  const priceInput = document.getElementById("product-price");
  const descriptionInput = document.getElementById("product-description");
  const highlightsInput = document.getElementById("product-highlights");
  const imageFileInput = document.getElementById("product-image-file");
  const imageUrlInput = document.getElementById("product-image-url");
  const imagePreview = document.getElementById("product-image-preview");
  const imagePreviewCaption = document.getElementById("image-preview-caption");
  const formFeedback = document.getElementById("form-feedback");
  const saveProductBtn = document.getElementById("save-product-btn");

  const inventoryCount = document.getElementById("inventory-count");
  const adminSearch = document.getElementById("admin-search");
  const inventoryList = document.getElementById("inventory-list");
  const inventoryEmpty = document.getElementById("inventory-empty");

  function isAdminUser(session) {
    const user = session && session.user;
    return Boolean(user && user.app_metadata && user.app_metadata.role === "admin");
  }

  function showAuthView(view) {
    authLoading.hidden = view !== "loading";
    authSection.hidden = view !== "login";
    notAdminSection.hidden = view !== "not-admin";
    dashboardSection.hidden = view !== "dashboard";
    signOutBtn.hidden = view === "loading" || view === "login";
  }

  function setFormFeedback(message, type) {
    if (!message) {
      formFeedback.hidden = true;
      formFeedback.textContent = "";
      formFeedback.className = "form-feedback";
      return;
    }

    formFeedback.textContent = message;
    formFeedback.className = `form-feedback ${
      type === "error" ? "form-feedback--error" : "form-feedback--success"
    }`;
    formFeedback.hidden = false;
  }

  function revokePreviewUrl() {
    if (state.objectPreviewUrl) {
      URL.revokeObjectURL(state.objectPreviewUrl);
      state.objectPreviewUrl = null;
    }
  }

  function updateImagePreview() {
    const file = imageFileInput.files && imageFileInput.files[0];
    if (file) {
      revokePreviewUrl();
      state.objectPreviewUrl = URL.createObjectURL(file);
      imagePreview.src = state.objectPreviewUrl;
      imagePreviewCaption.textContent = `Selected file: ${file.name}`;
      return;
    }

    revokePreviewUrl();
    const typedUrl = sanitizeImageUrl(imageUrlInput.value);
    if (typedUrl) {
      imagePreview.src = typedUrl;
      imagePreviewCaption.textContent = "Using provided image URL.";
      return;
    }

    imagePreview.src = getProductImage({ category: categorySelect.value, image_url: "" });
    imagePreviewCaption.textContent = "Uses default category artwork if left blank.";
  }

  function resetProductForm() {
    state.editingId = null;
    productForm.reset();
    productIdInput.value = "";
    categorySelect.value = CATEGORIES[0];
    formHeading.textContent = "Add New Product";
    saveProductBtn.textContent = "Add Product";
    cancelEditBtn.hidden = true;
    setFormFeedback("", "");
    updateImagePreview();
  }

  function populateFormForEdit(product) {
    state.editingId = product.id;
    productIdInput.value = String(product.id);
    titleInput.value = product.title;
    skuInput.value = product.sku;
    categorySelect.value = product.category;
    priceInput.value = String(product.price);
    descriptionInput.value = product.description;
    highlightsInput.value = (product.highlights || []).join("\n");
    imageFileInput.value = "";
    imageUrlInput.value = product.image_url || "";

    formHeading.textContent = `Editing: ${product.title}`;
    saveProductBtn.textContent = "Update Product";
    cancelEditBtn.hidden = false;
    setFormFeedback("", "");
    updateImagePreview();

    window.scrollTo({ top: 0, behavior: "smooth" });
    titleInput.focus();
  }

  function parseHighlights(rawText) {
    return rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }

  function buildSafeFilePath(file) {
    const extension = (file.name.split(".").pop() || "png")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    const safeExt = extension || "png";
    const randomPart = Math.random().toString(36).slice(2, 10);
    return `products/${Date.now()}-${randomPart}.${safeExt}`;
  }

  async function uploadImageIfSelected() {
    const file = imageFileInput.files && imageFileInput.files[0];
    if (!file) {
      const sanitizedUrl = sanitizeImageUrl(imageUrlInput.value);
      return sanitizedUrl || null;
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Image file must be 5 MB or smaller.");
    }

    const filePath = buildSafeFilePath(file);
    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
    return data.publicUrl;
  }

  function renderInventory() {
    inventoryList.innerHTML = "";
    const query = state.filterText.trim().toLowerCase();

    const filtered = state.products.filter((product) => {
      if (!query) return true;
      return [product.title, product.sku, product.category]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });

    inventoryCount.textContent = `${state.products.length} ${
      state.products.length === 1 ? "product" : "products"
    } in catalogue`;

    inventoryEmpty.hidden = filtered.length > 0;
    if (filtered.length === 0) return;

    const fragment = document.createDocumentFragment();

    filtered.forEach((product) => {
      const row = document.createElement("article");
      row.className = "inventory-row";

      const thumb = document.createElement("img");
      thumb.className = "inventory-thumb";
      thumb.src = getProductImage(product);
      thumb.alt = product.title;
      thumb.loading = "lazy";

      const details = document.createElement("div");
      details.className = "inventory-details";

      const name = document.createElement("h3");
      name.className = "inventory-title";
      name.textContent = product.title;

      const meta = document.createElement("p");
      meta.className = "inventory-meta";
      meta.textContent = `${product.category} \u2022 ${product.sku} \u2022 ${formatPrice(product.price)}`;

      const desc = document.createElement("p");
      desc.className = "inventory-desc";
      desc.textContent = product.description;

      details.append(name, meta, desc);

      const actions = document.createElement("div");
      actions.className = "inventory-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-secondary";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => populateFormForEdit(product));

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn btn-danger";
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", () => handleDeleteProduct(product, deleteBtn));

      actions.append(editBtn, deleteBtn);
      row.append(thumb, details, actions);
      fragment.appendChild(row);
    });

    inventoryList.appendChild(fragment);
  }

  async function fetchAdminProducts() {
    inventoryCount.textContent = "Loading products...";

    const { data, error } = await supabase
      .from("products")
      .select("id, sku, title, category, price, description, highlights, image_url, created_at")
      .order("id", { ascending: false });

    if (error) {
      inventoryCount.textContent = `Failed to load inventory: ${error.message}`;
      return;
    }

    state.products = (data || []).map((row) => ({
      ...row,
      id: Number(row.id),
      price: Number(row.price),
      highlights: Array.isArray(row.highlights) ? row.highlights : []
    }));

    renderInventory();
  }

  async function handleDeleteProduct(product, btnEl) {
    const confirmed = window.confirm(
      `Delete "${product.title}" (${product.sku}) from the live catalogue?`
    );
    if (!confirmed) return;

    btnEl.disabled = true;
    btnEl.textContent = "Deleting...";

    try {
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", product.id);

      if (error) throw error;

      if (state.editingId === product.id) {
        resetProductForm();
      }

      await fetchAdminProducts();
      setFormFeedback(`Deleted "${product.title}".`, "success");
    } catch (err) {
      setFormFeedback((err && err.message) || "Failed to delete product.", "error");
      btnEl.disabled = false;
      btnEl.textContent = "Delete";
    }
  }

  async function handleSaveProduct(event) {
    event.preventDefault();
    if (state.isSaving) return;

    const title = titleInput.value.trim();
    const sku = skuInput.value.trim().toUpperCase();
    const category = categorySelect.value;
    const price = Number(priceInput.value);
    const description = descriptionInput.value.trim();
    const highlights = parseHighlights(highlightsInput.value);

    if (!title || !sku || !description) {
      setFormFeedback("Please fill in Title, SKU, and Description.", "error");
      return;
    }

    if (!CATEGORIES.includes(category)) {
      setFormFeedback("Please select a valid appliance category.", "error");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setFormFeedback("Please enter a valid non-negative price.", "error");
      return;
    }

    state.isSaving = true;
    saveProductBtn.disabled = true;
    saveProductBtn.textContent = state.editingId ? "Updating..." : "Saving...";
    setFormFeedback("", "");

    try {
      const imageUrl = await uploadImageIfSelected();
      const payload = {
        sku,
        title,
        category,
        price,
        description,
        highlights,
        image_url: imageUrl
      };

      if (state.editingId !== null) {
        const { error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", state.editingId);
        if (error) throw error;

        resetProductForm();
        setFormFeedback(`Updated "${title}" successfully.`, "success");
      } else {
        const { error } = await supabase
          .from("products")
          .insert(payload);
        if (error) throw error;

        resetProductForm();
        setFormFeedback(`Added "${title}" to the live catalogue.`, "success");
      }

      await fetchAdminProducts();
    } catch (err) {
      setFormFeedback(
        (err && err.message) || "Could not save product. Please try again.",
        "error"
      );
    } finally {
      state.isSaving = false;
      saveProductBtn.disabled = false;
      saveProductBtn.textContent = state.editingId !== null ? "Update Product" : "Add Product";
    }
  }

  async function syncSessionUI(session) {
    state.session = session;

    if (!session) {
      showAuthView("login");
      return;
    }

    if (!isAdminUser(session)) {
      const email = (session.user && session.user.email) || "your-email@example.com";
      nonAdminEmail.textContent = email;
      const escapedEmail = email.replace(/'/g, "''");
      promoteSqlPreview.textContent =
        `update auth.users\nset raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb\nwhere email = '${escapedEmail}';`;
      copySqlStatus.hidden = true;
      showAuthView("not-admin");
      return;
    }

    showAuthView("dashboard");
    updateImagePreview();
    await fetchAdminProducts();
  }

  // Event Listeners
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    authError.hidden = true;

    const email = loginEmail.value.trim();
    const password = loginPassword.value;

    if (!email || !password) {
      authError.textContent = "Please enter both email and password.";
      authError.hidden = false;
      return;
    }

    loginSubmitBtn.disabled = true;
    loginSubmitBtn.textContent = "Signing In...";

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      if (error) throw error;

      await syncSessionUI(data.session);
    } catch (err) {
      authError.textContent = (err && err.message) || "Invalid login credentials.";
      authError.hidden = false;
    } finally {
      loginSubmitBtn.disabled = false;
      loginSubmitBtn.textContent = "Sign In";
    }
  });

  signOutBtn.addEventListener("click", async () => {
    await supabase.auth.signOut();
    resetProductForm();
    await syncSessionUI(null);
  });

  copySqlBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(promoteSqlPreview.textContent);
      copySqlStatus.textContent = "SQL copied to clipboard.";
      copySqlStatus.hidden = false;
    } catch {
      copySqlStatus.textContent = "Select and copy the SQL snippet above.";
      copySqlStatus.hidden = false;
    }
  });

  refreshSessionBtn.addEventListener("click", async () => {
    refreshSessionBtn.disabled = true;
    refreshSessionBtn.textContent = "Refreshing...";
    try {
      const { data, error } = await supabase.auth.refreshSession();
      if (error) throw error;
      await syncSessionUI(data.session);
    } catch (err) {
      copySqlStatus.textContent = (err && err.message) || "Could not refresh session.";
      copySqlStatus.hidden = false;
    } finally {
      refreshSessionBtn.disabled = false;
      refreshSessionBtn.textContent = "Refresh Permissions";
    }
  });

  productForm.addEventListener("submit", handleSaveProduct);
  cancelEditBtn.addEventListener("click", resetProductForm);
  categorySelect.addEventListener("change", updateImagePreview);
  imageFileInput.addEventListener("change", updateImagePreview);
  imageUrlInput.addEventListener("input", updateImagePreview);

  adminSearch.addEventListener("input", (event) => {
    state.filterText = event.target.value;
    renderInventory();
  });

  supabase.auth.onAuthStateChange((_event, session) => {
    syncSessionUI(session);
  });

  // Boot
  (async () => {
    showAuthView("loading");
    const { data } = await supabase.auth.getSession();
    await syncSessionUI(data.session);
  })();
})();
