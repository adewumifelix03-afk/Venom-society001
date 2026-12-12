(async function () {
  const app = window.VenomApp;
  const admin = await app.requireAdmin();
  if (!admin) return;

  const client = app.client;
  const form = document.getElementById("promoForm");
  const message = document.getElementById("promoMessage");
  const promoList = document.getElementById("promoList");

  async function loadPromos() {
    promoList.textContent = "Loading promo codes...";

    const { data, error } = await client
      .from("promo_codes")
      .select("code, bonus_vc, usage_limit, usage_count, is_active")
      .order("code");

    if (error) {
      promoList.textContent = "Could not load promo codes: " + error.message;
      return;
    }

    promoList.innerHTML = "";

    if (!data || !data.length) {
      promoList.textContent = "No promo codes created yet.";
      return;
    }

    data.forEach(promo => {
      const card = document.createElement("article");
      card.className = "lesson-card";

      const heading = document.createElement("h3");
      heading.textContent = promo.code;

      const details = document.createElement("p");
      details.textContent =
        `${promo.bonus_vc} bonus VC | ` +
        `${promo.usage_count}/${promo.usage_limit} uses`;

      const status = document.createElement("p");
      status.textContent = promo.is_active ? "Active" : "Inactive";

      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.textContent = promo.is_active ? "Deactivate" : "Activate";

      toggle.addEventListener("click", async () => {
        toggle.disabled = true;

        const { error: updateError } = await client
          .from("promo_codes")
          .update({ active: !promo.is_active })
          .eq("code", promo.code);

        if (updateError) {
          app.showMessage(updateError.message, "error");
          toggle.disabled = false;
          return;
        }

        await loadPromos();
      });

      card.append(heading, details, status, toggle);
      promoList.appendChild(card);
    });
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const code = document
      .getElementById("promoCode")
      .value.trim()
      .toUpperCase();

    const bonus = Number(
      document.getElementById("promoBonus").value
    );

    const limit = Number(
      document.getElementById("promoLimit").value
    );

    if (
      !/^[A-Z0-9_-]{3,30}$/.test(code) ||
      !Number.isSafeInteger(bonus) ||
      bonus < 1 ||
      !Number.isSafeInteger(limit) ||
      limit < 1
    ) {
      message.textContent = "Please enter valid promo details.";
      return;
    }

    message.textContent = "Creating promo code...";

    const { error } = await client
      .from("promo_codes")
      .insert({
        code,
        bonus_vc: bonus,
        usage_limit: limit,
        usage_count: 0,
        is_active: true
      });

    if (error) {
      message.textContent = "Could not create promo: " + error.message;
      return;
    }

    message.textContent = "Promo code created successfully.";
    form.reset();
    document.getElementById("promoBonus").value = 490;

    await loadPromos();
  });

  await loadPromos();
})();
