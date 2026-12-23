(() => {
  "use strict";

  const { getClient } = window.AppSupabase;
  const supabase = getClient();

  // Client DOM References
  const clientSignedInBox = document.getElementById("client-signed-in-box");
  const clientSignedInIdentity = document.getElementById("client-signed-in-identity");
  const clientSignoutBtn = document.getElementById("client-signout-btn");
  const clientAuthBox = document.getElementById("client-auth-box");

  const clientTabLogin = document.getElementById("client-tab-login");
  const clientTabSignup = document.getElementById("client-tab-signup");
  const clientLoginForm = document.getElementById("client-login-form");
  const clientForgotForm = document.getElementById("client-forgot-form");
  const clientSignupForm = document.getElementById("client-signup-form");
  const clientRecoveryForm = document.getElementById("client-recovery-form");

  const clientLoginEmail = document.getElementById("client-login-email");
  const clientLoginPassword = document.getElementById("client-login-password");
  const clientLoginBtn = document.getElementById("client-login-btn");
  const clientLoginFeedback = document.getElementById("client-login-feedback");
  const forgotPasswordBtn = document.getElementById("forgot-password-btn");

  const forgotEmail = document.getElementById("forgot-email");
  const forgotFeedback = document.getElementById("forgot-feedback");
  const forgotSubmitBtn = document.getElementById("forgot-submit-btn");
  const backToLoginBtn = document.getElementById("back-to-login-btn");

  const recoveryPassword = document.getElementById("recovery-password");
  const recoveryPasswordConfirm = document.getElementById("recovery-password-confirm");
  const recoveryFeedback = document.getElementById("recovery-feedback");
  const recoverySubmitBtn = document.getElementById("recovery-submit-btn");

  const clientSignupName = document.getElementById("client-signup-name");
  const clientSignupPhone = document.getElementById("client-signup-phone");
  const clientSignupEmail = document.getElementById("client-signup-email");
  const clientSignupPassword = document.getElementById("client-signup-password");
  const clientSignupBtn = document.getElementById("client-signup-btn");
  const clientSignupFeedback = document.getElementById("client-signup-feedback");

  // Admin Modal DOM References
  const footerAdminModalBtn = document.getElementById("footer-admin-modal-btn");
  const adminLoginModal = document.getElementById("admin-login-modal");
  const adminModalCloseBtn = document.getElementById("admin-modal-close-btn");

  const adminSignedInBox = document.getElementById("admin-signed-in-box");
  const adminSignedInEmail = document.getElementById("admin-signed-in-email");
  const adminSignoutBtn = document.getElementById("admin-signout-btn");
  const adminLoginForm = document.getElementById("admin-login-form");
  const adminLoginEmail = document.getElementById("admin-login-email");
  const adminLoginPassword = document.getElementById("admin-login-password");
  const adminLoginBtn = document.getElementById("admin-login-btn");
  const adminLoginFeedback = document.getElementById("admin-login-feedback");

  let isRecoveryMode = false;
  let lastFocusedElement = null;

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
    const isSignup = mode === "signup";
    const isForgot = mode === "forgot";

    clientTabLogin.classList.toggle("is-active", isLogin || isForgot);
    clientTabLogin.setAttribute("aria-selected", String(isLogin || isForgot));
    clientTabSignup.classList.toggle("is-active", isSignup);
    clientTabSignup.setAttribute("aria-selected", String(isSignup));

    clientLoginForm.hidden = !isLogin;
    clientForgotForm.hidden = !isForgot;
    clientSignupForm.hidden = !isSignup;

    showFeedback(clientLoginFeedback, "", "");
    showFeedback(forgotFeedback, "", "");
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
    if (isRecoveryMode) {
      clientSignedInBox.hidden = true;
      clientAuthBox.hidden = true;
      clientRecoveryForm.hidden = false;
      return;
    }

    clientRecoveryForm.hidden = true;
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

  // Admin Modal Helpers
  function openAdminModal(triggerEl) {
    lastFocusedElement = triggerEl || document.activeElement;
    showFeedback(adminLoginFeedback, "", "");
    adminLoginModal.hidden = false;
    document.body.classList.add("modal-open");

    if (!adminLoginForm.hidden) {
      adminLoginEmail.focus();
    } else {
      adminModalCloseBtn.focus();
    }
  }

  function closeAdminModal() {
    if (adminLoginModal.hidden) return;
    adminLoginModal.hidden = true;
    document.body.classList.remove("modal-open");
    showFeedback(adminLoginFeedback, "", "");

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

  // Client Tab Switching & Forgot Password
  clientTabLogin.addEventListener("click", () => setClientMode("login"));
  clientTabSignup.addEventListener("click", () => setClientMode("signup"));

  forgotPasswordBtn.addEventListener("click", () => {
    forgotEmail.value = clientLoginEmail.value.trim();
    setClientMode("forgot");
    forgotEmail.focus();
  });

  backToLoginBtn.addEventListener("click", () => {
    setClientMode("login");
    clientLoginEmail.focus();
  });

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

  // Client Forgot Password -> Send Reset Email
  clientForgotForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showFeedback(forgotFeedback, "", "");

    const email = forgotEmail.value.trim();
    if (!email) {
      showFeedback(forgotFeedback, "Please enter your registered email address.", "error");
      return;
    }

    forgotSubmitBtn.disabled = true;
    forgotSubmitBtn.textContent = "Sending Reset Link...";

    try {
      const redirectTo = new URL("login.html", window.location.href).href;
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;

      showFeedback(
        forgotFeedback,
        "Password reset link sent! Check your email inbox (and spam folder) to set a new password.",
        "success"
      );
    } catch (err) {
      showFeedback(
        forgotFeedback,
        (err && err.message) || "Unable to send reset email. Please try again.",
        "error"
      );
    } finally {
      forgotSubmitBtn.disabled = false;
      forgotSubmitBtn.textContent = "Send Reset Link";
    }
  });

  // Password Recovery Submission (when returning via email reset link)
  clientRecoveryForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showFeedback(recoveryFeedback, "", "");

    const newPassword = recoveryPassword.value;
    const confirmPassword = recoveryPasswordConfirm.value;

    if (newPassword.length < 6) {
      showFeedback(recoveryFeedback, "Password must be at least 6 characters long.", "error");
      return;
    }

    if (newPassword !== confirmPassword) {
      showFeedback(recoveryFeedback, "Passwords do not match.", "error");
      return;
    }

    recoverySubmitBtn.disabled = true;
    recoverySubmitBtn.textContent = "Updating Password...";

    try {
      const { data, error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      isRecoveryMode = false;
      showFeedback(
        recoveryFeedback,
        "Password updated! Redirecting to your storefront...",
        "success"
      );
      if (data && data.user) {
        await ensureClientProfile(data.user);
      }
      setTimeout(() => {
        window.location.href = "index.html";
      }, 1000);
    } catch (err) {
      showFeedback(
        recoveryFeedback,
        (err && err.message) || "Unable to update password. Please request a new reset link.",
        "error"
      );
      recoverySubmitBtn.disabled = false;
      recoverySubmitBtn.textContent = "Update Password";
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

  // Admin Modal Open/Close
  footerAdminModalBtn.addEventListener("click", () => openAdminModal(footerAdminModalBtn));
  adminModalCloseBtn.addEventListener("click", closeAdminModal);
  adminLoginModal.addEventListener("click", (event) => {
    if (event.target === adminLoginModal) {
      closeAdminModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!adminLoginModal.hidden) {
      if (event.key === "Escape") {
        closeAdminModal();
      } else {
        trapModalFocus(adminLoginModal, event);
      }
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
    isRecoveryMode = false;
    await supabase.auth.signOut();
    syncSessionView(null);
  }

  clientSignoutBtn.addEventListener("click", handleSignOut);
  adminSignoutBtn.addEventListener("click", handleSignOut);

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      isRecoveryMode = true;
    }
    syncSessionView(session);
  });

  // Initial check
  (async () => {
    if (window.location.hash && window.location.hash.includes("type=recovery")) {
      isRecoveryMode = true;
    }
    const { data } = await supabase.auth.getSession();
    syncSessionView(data.session);
  })();
})();
