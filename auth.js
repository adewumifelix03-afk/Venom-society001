
document.addEventListener("DOMContentLoaded", () => {
  const client = window.VenomApp?.client;

  if (!client) {
    console.error("Supabase is not initialized.");
    return;
  }

  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");

  const showMessage = (message, type = "error") => {
    const box = document.getElementById("authMessage");

    if (!box) return;

    box.textContent = message;
    box.className = `auth-message ${type}`;
  };

  if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      const button = loginForm.querySelector("button[type='submit']");

      button.disabled = true;
      button.textContent = "Logging in...";

      try {
        const { error } = await client.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        showMessage("Login successful. Redirecting...", "success");

        window.location.href = "dashboard.html";
      } catch (error) {
        showMessage(error.message);
      } finally {
        button.disabled = false;
        button.textContent = "Login";
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const fullName = document.getElementById("fullName").value.trim();
      const username = document.getElementById("username").value.trim();
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      const promoCode =
        document.getElementById("promoCode")?.value.trim() || "";

      const button = registerForm.querySelector("button[type='submit']");

      if (password.length < 8) {
        showMessage("Password must contain at least 8 characters.");
        return;
      }

      button.disabled = true;
      button.textContent = "Creating account...";

      try {
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              username: username,
              promo_code: promoCode
            }
          }
        });

        if (error) throw error;

        if (data.session) {
          showMessage("Account created successfully!", "success");
          window.location.href = "dashboard.html";
        } else {
          showMessage(
            "Account created. Check your email to confirm your address before logging in.",
            "success"
          );
        }
      } catch (error) {
        showMessage(error.message);
      } finally {
        button.disabled = false;
        button.textContent = "Create Account";
      }
    });
  }
});
