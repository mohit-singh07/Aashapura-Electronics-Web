(() => {
  "use strict";

  const { getClient } = window.AppSupabase;
  const supabase = getClient();

  // DOM References
  const clientSignedInBox = document.getElementById("client-signed-in-box");
  const clientSignedInIdentity = document.getElementById("client-signed-in-identity");
  const clientSignoutBtn = document.getElementById("client-signout-btn");
  const clientAuthBox = document.getElementById("client-auth-box");

  const clientTabLogin = document.getElementById("client-tab-login");
  const clientTabSignup = document.getElementById("client-tab-signup");
  const clientLoginForm = document.getElementById("client-login-form");
  const clientSignupForm = document.getElementById("client-signup-form");

  const clientLoginEmail = document.getElementById("client-login-email");
  const clientLoginPassword = document.getElementById("client-login-password");
  const clientLoginBtn = document.getElementById("client-login-btn");
  const clientLoginFeedback = document.getElementById("client-login-feedback");

  const clientSignupName = document.getElementById("client-signup-name");
  const clientSignupPhone = document.getElementById("client-signup-phone");
  const clientSignupEmail = document.getElementById("client-signup-email");
  const clientSignupPassword = document.getElementById("client-signup-password");
  const clientSignupBtn = document.getElementById("client-signup-btn");
  const clientSignupFeedback = document.getElementById("client-signup-feedback");

  const adminSignedInBox = document.getElementById("admin-signed-in-box");
  const adminSignedInEmail = document.getElementById("admin-signed-in-email");
  const adminSignoutBtn = document.getElementById("admin-signout-btn");
  const adminLoginForm = document.getElementById("admin-login-form");
  const adminLoginEmail = document.getElementById("admin-login-email");
  const adminLoginPassword = document.getElementById("admin-login-password");
  const adminLoginBtn = document.getElementById("admin-login-btn");
  const adminLoginFeedback = document.getElementById("admin-login-feedback");

  function isAdminUser(user) {
    return Boolean(user && user.app_metadata && user.app_metadata.role === "admin");
  }

  function showFeedback(el, message, type) {
    if (!message) {
      el.hidden = true;
      el.textContent = "";
      el.className = "form-feedback";
      return;
    }

    el.textContent = message;
    el.className = `form-feedback ${
      type === "success" ? "form-feedback--success" : "form-feedback--error"
    }`;
    el.hidden = false;
  }

  function setClientMode(mode) {
    const isLogin = mode === "login";
    clientTabLogin.classList.toggle("is-active", isLogin);
    clientTabLogin.setAttribute("aria-selected", String(isLogin));
    clientTabSignup.classList.toggle("is-active", !isLogin);
    clientTabSignup.setAttribute("aria-selected", String(!isLogin));

    clientLoginForm.hidden = !isLogin;
    clientSignupForm.hidden = isLogin;

    showFeedback(clientLoginFeedback, "", "");
    showFeedback(clientSignupFeedback, "", "");
  }

  async function ensureClientProfile(user, fallbackName, fallbackPhone) {
    if (!user) return;
    const meta = user.user_metadata || {};
    const fullName = (fallbackName || meta.full_name || "").trim();
    const phone = (fallbackPhone || meta.phone || "").trim();

    await supabase.from("profiles").upsert(
      {
        id: user.id,
        email: user.email || "",
        full_name: fullName,
        phone
      },
      { onConflict: "id" }
    );
  }

  function syncSessionView(session) {
    const user = session && session.user;
    if (!user) {
      clientSignedInBox.hidden = true;
      clientAuthBox.hidden = false;
      adminSignedInBox.hidden = true;
      adminLoginForm.hidden = false;
      return;
    }

    if (isAdminUser(user)) {
      clientSignedInBox.hidden = true;
      clientAuthBox.hidden = false;
      adminSignedInBox.hidden = false;
      adminSignedInEmail.textContent = user.email || "Administrator";
      adminLoginForm.hidden = true;
    } else {
      const displayName =
        (user.user_metadata && user.user_metadata.full_name) || user.email || "Client";
      clientSignedInIdentity.textContent =
        displayName !== user.email && user.email
          ? `${displayName} (${user.email})`
          : displayName;
      clientSignedInBox.hidden = false;
      clientAuthBox.hidden = true;
      adminSignedInBox.hidden = true;
      adminLoginForm.hidden = false;
    }
  }

  // Client Tab Switching
  clientTabLogin.addEventListener("click", () => setClientMode("login"));
  clientTabSignup.addEventListener("click", () => setClientMode("signup"));

  // Client Log In
  clientLoginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showFeedback(clientLoginFeedback, "", "");

    const email = clientLoginEmail.value.trim();
    const password = clientLoginPassword.value;

    if (!email || !password) {
      showFeedback(clientLoginFeedback, "Please enter your email and password.", "error");
      return;
    }

    clientLoginBtn.disabled = true;
    clientLoginBtn.textContent = "Logging In...";

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      await ensureClientProfile(data.user);
      window.location.href = "index.html";
    } catch (err) {
      showFeedback(
        clientLoginFeedback,
        (err && err.message) || "Unable to log in. Please check your credentials.",
        "error"
      );
      clientLoginBtn.disabled = false;
      clientLoginBtn.textContent = "Client Log In";
    }
  });

  // Client Sign Up
  clientSignupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showFeedback(clientSignupFeedback, "", "");

    const fullName = clientSignupName.value.trim();
    const phone = clientSignupPhone.value.trim();
    const email = clientSignupEmail.value.trim();
    const password = clientSignupPassword.value;

    if (!fullName || !email || !password) {
      showFeedback(
        clientSignupFeedback,
        "Please fill in your full name, email address, and password.",
        "error"
      );
      return;
    }

    if (password.length < 6) {
      showFeedback(
        clientSignupFeedback,
        "Password must be at least 6 characters long.",
        "error"
      );
      return;
    }

    clientSignupBtn.disabled = true;
    clientSignupBtn.textContent = "Creating Account...";

    try {
      const redirectUrl = new URL("index.html", window.location.href).href;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: fullName,
            phone
          }
        }
      });

      if (error) throw error;

      if (data.session && data.user) {
        await ensureClientProfile(data.user, fullName, phone);
        window.location.href = "index.html";
        return;
      }

      // Email confirmation required by Supabase Auth
      clientSignupForm.reset();
      showFeedback(
        clientSignupFeedback,
        "Account created! Please check your email inbox to confirm your address, then log in to save and view your cart.",
        "success"
      );
    } catch (err) {
      showFeedback(
        clientSignupFeedback,
        (err && err.message) || "Unable to create account. Please try again.",
        "error"
      );
    } finally {
      clientSignupBtn.disabled = false;
      clientSignupBtn.textContent = "Create Client Account";
    }
  });

  // Admin Log In (Strictly granted accounts only — NO public sign up)
  adminLoginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showFeedback(adminLoginFeedback, "", "");

    const email = adminLoginEmail.value.trim();
    const password = adminLoginPassword.value;

    if (!email || !password) {
      showFeedback(adminLoginFeedback, "Please enter your admin email and password.", "error");
      return;
    }

    adminLoginBtn.disabled = true;
    adminLoginBtn.textContent = "Verifying Admin...";

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      if (!isAdminUser(data.user)) {
        await supabase.auth.signOut();
        showFeedback(
          adminLoginFeedback,
          "Access denied: This account has not been granted the admin role in Supabase.",
          "error"
        );
        adminLoginBtn.disabled = false;
        adminLoginBtn.textContent = "Admin Log In";
        return;
      }

      window.location.href = "admin.html";
    } catch (err) {
      showFeedback(
        adminLoginFeedback,
        (err && err.message) || "Invalid admin credentials.",
        "error"
      );
      adminLoginBtn.disabled = false;
      adminLoginBtn.textContent = "Admin Log In";
    }
  });

  // Sign Out buttons
  async function handleSignOut() {
    await supabase.auth.signOut();
    syncSessionView(null);
  }

  clientSignoutBtn.addEventListener("click", handleSignOut);
  adminSignoutBtn.addEventListener("click", handleSignOut);

  supabase.auth.onAuthStateChange((_event, session) => {
    syncSessionView(session);
  });

  // Initial check
  (async () => {
    const { data } = await supabase.auth.getSession();
    syncSessionView(data.session);
  })();
})();
