
(async function () {
  "use strict";

  const app = window.VenomApp;

  if (!app) {
    console.error("VENOM SOCIETY app is not initialized.");
    return;
  }

  const admin = await app.requireAdmin();
  if (!admin) return;

  const client = app.client;

  const form = document.getElementById("promoForm");
  const message = document.getElementById("promoMessage");
  const promoList = document.getElementById("promoList");

  const codeInput = document.getElementById("promoCode");
  const bonusInput = document.getElementById("promoBonus");
  const limitInput = document.getElementById("promoLimit");

  if (
    !form || !message || !promoList ||
    !codeInput || !bonusInput || !limitInput
  ) {
    console.error("Promo page HTML element IDs do not match.");
    return;
  }

  function showMessage(text, success = false) {
    message.textContent = text;
    message.style.color = success ? "#16a34a" : "#ff5555";
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  async function loadPromos() {
    promoList.textContent = "Loading promo codes...";

    const { data, error } = await client
      .from("promo_codes")
      .select("id, code, bonus_vc, usage_limit, usage_count, is_active, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      promoList.textContent =
        "Could not load promo codes: " + error.message;
      console.error(error);
      return;
    }

    promoList.innerHTML = "";

    if (!data || data.length === 0) {
      promoList.textContent = "No promo codes created yet.";
      return;
    }

    data.forEach(promo => {
      const card = document.createElement("div");
      card.className = "lesson-card";

      const heading = document.createElement("h3");
      heading.textContent = promo.code;

      const details = document.createElement("p");
      details.textContent =
        "Bonus: " + promo.bonus_vc + " VC | Uses: " +
        promo.usage_count + " / " +
        (promo.usage_limit ?? "Unlimited");

      const status = document.createElement("p");
      status.textContent = promo.is_active ? "Active" : "Inactive";
      status.style.color = promo.is_active ? "#16a34a" : "#ff5555";

      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.textContent = promo.is_active
        ? "Deactivate"
        : "Activate";

      toggle.addEventListener("click", async () => {
        toggle.disabled = true;

        const { error: updateError } = await client
          .from("promo_codes")
          .update({ is_active: !promo.is_active })
          .eq("id", promo.id);

        if (updateError) {
          showMessage(updateError.message);
          toggle.disabled = false;
          return;
        }

        showMessage("Promo status updated.", true);
        await loadPromos();
      });

      card.append(heading, details, status, toggle);
      promoList.appendChild(card);
    });
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const code = codeInput.value.trim().toUpperCase();
    const bonus = Number(bonusInput.value);
    const limit = Number(limitInput.value);

    if (!code || !/^[A-Z0-9_-]+$/.test(code)) {
      showMessage("Use letters, numbers, underscores or hyphens.");
      return;
    }

    if (!Number.isSafeInteger(bonus) || bonus < 1) {
      showMessage("Enter a valid VC bonus.");
      return;
    }

    if (!Number.isSafeInteger(limit) || limit < 1) {
      showMessage("Enter a valid maximum usage limit.");
      return;
    }

    const submitButton = form.querySelector(
      'button[type="submit"], input[type="submit"]'
    );

    if (submitButton) submitButton.disabled = true;

    showMessage("Creating promo code...");

    const { error } = await client
      .from("promo_codes")
      .insert({
        code: code,
        bonus_vc: bonus,
        usage_limit: limit,
        usage_count: 0,
        is_active: true
      });

    if (submitButton) submitButton.disabled = false;

    if (error) {
      showMessage("Could not create promo: " + error.message);
      console.error("Promo creation error:", error);
      return;
    }

    showMessage("Promo code created successfully!", true);

    form.reset();
    bonusInput.value = 490;
    limitInput.value = 10;

    await loadPromos();
  });

  await loadPromos();
})();
