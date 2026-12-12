
(async function () {
  "use strict";

  const app = window.VenomApp;

  if (!app) {
    console.error("VENOM SOCIETY has not initialized.");
    return;
  }

  const user = await app.requireLogin();
  if (!user) return;

  const client = app.client;

  const params = new URLSearchParams(window.location.search);
  const lessonId = params.get("id");

  const getElement = (...ids) => {
    for (const id of ids) {
      const element = document.getElementById(id);
      if (element) return element;
    }
    return null;
  };

  const titleEl = getElement("lessonTitle", "title");
  const descriptionEl = getElement("lessonDescription", "description");
  const categoryEl = getElement("lessonCategory", "category");
  const priceEl = getElement("lessonPrice", "price");
  const durationEl = getElement("lessonDuration", "duration");
  const balanceEl = getElement("userCredits", "credits");
  const contentEl = getElement("lessonContent", "content");
  const buyButton = getElement("buyButton", "purchaseButton");
  const messageEl = getElement("lessonMessage", "message");

  function showMessage(message, success = false) {
    if (messageEl) {
      messageEl.textContent = message;
      messageEl.style.color = success ? "#00d68f" : "#ff5555";
    } else {
      alert(message);
    }
  }

  if (!lessonId) {
    showMessage("Lesson ID is missing.");
    return;
  }

  let lesson = null;
  let busy = false;

  async function loadBalance() {
    const { data, error } = await client
      .from("profiles")
      .select("credits")
      .eq("id", user.id)
      .single();

    if (error) {
      console.error("Balance error:", error);
      return;
    }

    if (balanceEl) {
      balanceEl.textContent = Number(data.credits || 0) + " VC";
    }
  }

  async function loadLesson() {
    if (titleEl) titleEl.textContent = "Loading lesson...";

    const { data, error } = await client
      .from("lessons")
      .select(
        "id, title, description, category, price_vc, duration_hours, is_published"
      )
      .eq("id", lessonId)
      .single();

    if (error || !data) {
      showMessage("Could not load lesson: " + (error?.message || "Not found."));
      return;
    }

    lesson = data;

    if (!lesson.is_published) {
      showMessage("This lesson is not currently available.");
      return;
    }

    if (titleEl) titleEl.textContent = lesson.title;
    if (descriptionEl) descriptionEl.textContent = lesson.description || "";
    if (categoryEl) categoryEl.textContent = lesson.category || "";
    if (priceEl) priceEl.textContent = lesson.price_vc + " VC";
    if (durationEl) {
      durationEl.textContent = lesson.duration_hours + " hours";
    }

    await loadBalance();
    await checkAccess();
  }

  async function checkAccess() {
    const { data, error } = await client.rpc(
      "has_lesson_access",
      { p_lesson_id: lessonId }
    );

    if (error) {
      console.error("Access check error:", error);
      showMessage("Could not check lesson access: " + error.message);
      return;
    }

    if (data === true) {
      await loadContent();
    } else {
      if (contentEl) {
        contentEl.textContent = "Purchase this lesson to access its content.";
      }

      if (buyButton) {
        buyButton.disabled = false;
        buyButton.textContent = "Purchase Lesson";
      }
    }
  }

  async function loadContent() {
    const { data, error } = await client.rpc(
      "get_lesson_content",
      { p_lesson_id: lessonId }
    );

    if (error) {
      console.error("Content error:", error);
      showMessage("Could not load lesson content: " + error.message);
      return;
    }

    if (contentEl) {
      contentEl.textContent =
        typeof data === "string"
          ? data
          : data?.content || "No lesson content has been added yet.";
    }

    if (buyButton) {
      buyButton.disabled = true;
      buyButton.textContent = "Lesson Unlocked";
    }

    showMessage("Lesson access confirmed.", true);
  }

  async function purchaseLesson() {
    if (busy || !lesson) return;

    busy = true;

    if (buyButton) {
      buyButton.disabled = true;
      buyButton.textContent = "Processing...";
    }

    showMessage("Processing your purchase...");

    const { error } = await client.rpc(
      "purchase_lesson",
      { p_lesson_id: lessonId }
    );

    if (error) {
      console.error("Purchase error:", error);
      showMessage("Purchase failed: " + error.message);

      if (buyButton) {
        buyButton.disabled = false;
        buyButton.textContent = "Try Again";
      }

      busy = false;
      return;
    }

    showMessage("Purchase successful! Your lesson is unlocked.", true);

    await loadBalance();
    await loadContent();

    busy = false;
  }

  if (buyButton) {
    buyButton.addEventListener("click", purchaseLesson);
  } else {
    console.warn("Purchase button was not found on this page.");
  }

  await loadLesson();
})();
          
