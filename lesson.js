
(async function () {
  "use strict";

  const app = window.VenomApp;

  const get = (id) => document.getElementById(id);

  const titleEl = get("lessonTitle");
  const descriptionEl = get("lessonDescription");
  const categoryEl = get("lessonCategory");
  const priceEl = get("lessonPrice");
  const durationEl = get("lessonDuration");
  const balanceEl = get("lessonBalance");
  const contentEl = get("lessonContent");
  const contentSection = get("lessonContentSection");
  const videoEl = get("lessonVideo");
  const buyButton = get("purchaseButton");
  const messageEl = get("lessonMessage");
  const timerBox = get("lessonTimerBox");
  const timerEl = get("lessonTimer");
  const expiryEl = get("lessonExpiry");

  let user = null;
  let client = null;
  let lesson = null;
  let busy = false;
  let hasAccess = false;
  let countdownInterval = null;

  function showMessage(text, success = false) {
    if (messageEl) {
      messageEl.textContent = text;
      messageEl.style.color = success ? "#00d68f" : "#ff5555";
    }
    console.log(text);
  }

  function setButton(text, disabled) {
    if (!buyButton) return;
    buyButton.textContent = text;
    buyButton.disabled = disabled;
  }

  function lockLesson() {
    hasAccess = false;

    if (contentSection) contentSection.hidden = true;
    if (timerBox) timerBox.hidden = true;

    if (contentEl) contentEl.replaceChildren();
    if (videoEl) videoEl.replaceChildren();

    setButton("Purchase Lesson", false);
  }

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

  function startCountdown(expiry) {
    if (!expiry) return;

    const expiryTime = new Date(expiry).getTime();

    if (!Number.isFinite(expiryTime)) {
      console.error("Invalid expiry date:", expiry);
      return;
    }

    if (countdownInterval) {
      clearInterval(countdownInterval);
    }

    if (timerBox) timerBox.hidden = false;

    if (expiryEl) {
      expiryEl.textContent =
        "Expires: " + new Date(expiry).toLocaleString();
    }

    function update() {
      const remaining = expiryTime - Date.now();

      if (remaining <= 0) {
        clearInterval(countdownInterval);
        countdownInterval = null;

        hasAccess = false;
        lockLesson();

        if (timerEl) {
          timerEl.textContent = "Access expired";
        }

        if (contentEl) {
          contentEl.textContent =
            "Your lesson access has expired. Purchase again to continue.";
        }

        return;
      }

      const total = Math.floor(remaining / 1000);
      const days = Math.floor(total / 86400);
      const hours = Math.floor((total % 86400) / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const seconds = total % 60;

      if (timerEl) {
        timerEl.textContent =
          days + "d " +
          hours + "h " +
          minutes + "m " +
          seconds + "s";
      }
    }

    update();
    countdownInterval = setInterval(update, 1000);
  }

  function displayVideo(url) {
    if (!url || !videoEl) return;

    let parsed;

    try {
      parsed = new URL(url);
    } catch {
      return;
    }

    const box = document.createElement("div");
    box.style.margin = "20px 0";

    let embedUrl = null;

    if (parsed.hostname.includes("youtube.com")) {
      const id = parsed.searchParams.get("v");
      if (id) {
        embedUrl = "https://www.youtube.com/embed/" +
          encodeURIComponent(id);
      }
    } else if (parsed.hostname === "youtu.be") {
      embedUrl = "https://www.youtube.com/embed/" +
        encodeURIComponent(parsed.pathname.slice(1));
    }

    if (embedUrl) {
      const frame = document.createElement("iframe");
      frame.src = embedUrl;
      frame.width = "100%";
      frame.height = "315";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.style.border = "0";
      box.appendChild(frame);

    } else if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
      const video = document.createElement("video");
      video.src = parsed.href;
      video.controls = true;
      video.playsInline = true;
      video.style.width = "100%";
      box.appendChild(video);

    } else {
      const link = document.createElement("a");
      link.href = parsed.href;
      link.textContent = "Open lesson video";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      box.appendChild(link);
    }

    videoEl.appendChild(box);
  }

  async function loadContent() {
    const { data, error } = await client.rpc(
      "get_lesson_content",
      { p_lesson_id: lesson.id }
    );

    if (error) {
      console.error("Content error:", error);
      showMessage("Your access is active, but content failed to load: " + error.message);
      return false;
    }

    const item = Array.isArray(data) ? data[0] : data;

    if (contentEl) contentEl.replaceChildren();
    if (videoEl) videoEl.replaceChildren();

    if (!item) {
      if (contentEl) {
        contentEl.textContent =
          "Your access is active, but the administrator has not added content yet.";
      }
    } else {
      if (contentEl) {
        const text = document.createElement("div");
        text.textContent =
          item.content || "No written lesson content available.";
        text.style.whiteSpace = "pre-wrap";
        contentEl.appendChild(text);
      }

      displayVideo(item.video_url);
    }

    if (contentSection) contentSection.hidden = false;

    setButton("Lesson Unlocked", true);
    return true;
  }

  async function checkAccess() {
    const { data, error } = await client.rpc(
      "has_lesson_access",
      { p_lesson_id: lesson.id }
    );

    if (error) {
      console.error("Access check error:", error);
      lockLesson();
      showMessage("Could not verify access: " + error.message);
      return;
    }

    if (data !== true) {
      lockLesson();
      return;
    }

    hasAccess = true;

    const { data: records, error: expiryError } = await client
      .from("lesson_access")
      .select("expires_at")
      .eq("user_id", user.id)
      .eq("lesson_id", lesson.id)
      .gt("expires_at", new Date().toISOString())
      .order("expires_at", { ascending: false })
      .limit(1);

    if (expiryError) {
      console.error("Expiry error:", expiryError);
      showMessage("Access confirmed, but the countdown could not load.");
    } else if (records && records.length > 0) {
      startCountdown(records[0].expires_at);
    }

    await loadContent();
  }

  async function purchaseLesson() {
    if (busy || hasAccess || !lesson) return;

    busy = true;
    setButton("Processing...", true);
    showMessage("Processing your purchase...");

    try {
      const { data, error } = await client.rpc(
        "purchase_lesson",
        { p_lesson_id: lesson.id }
      );

      if (error) throw error;

      const purchase = Array.isArray(data) ? data[0] : data;

      if (!purchase || !purchase.expires_at) {
        throw new Error(
          "Purchase confirmation was not returned. Check your balance and access before trying again."
        );
      }

      hasAccess = true;

      if (balanceEl && purchase.remaining_vc !== undefined) {
        balanceEl.textContent =
          Number(purchase.remaining_vc) + " VC";
      } else {
        await loadBalance();
      }

      startCountdown(purchase.expires_at);

      const loaded = await loadContent();

      if (loaded) {
        showMessage("Payment successful! Your lesson is unlocked.", true);
      }

    } catch (error) {
      console.error("Purchase error:", error);

      showMessage("Purchase error: " + error.message);

      // Check whether the server actually granted access.
      try {
        await checkAccess();
      } catch (checkError) {
        console.error(checkError);
        setButton("Purchase status uncertain", true);
        showMessage(
          "We could not verify the purchase. Please check your VC balance before retrying."
        );
      }

    } finally {
      busy = false;
    }
  }

  async function loadLesson() {
    lockLesson();
    setButton("Loading...", true);

    const params = new URLSearchParams(location.search);
    const lessonId = params.get("id");

    if (!lessonId) {
      showMessage("Lesson ID is missing from the page URL.");
      setButton("Unavailable", true);
      return;
    }

    const { data, error } = await client
      .from("lessons")
      .select(
        "id,title,description,category,price_vc,duration_hours,is_published"
      )
      .eq("id", lessonId)
      .single();

    if (error || !data) {
      console.error("Lesson loading error:", error);
      showMessage("Could not load lesson: " + (error?.message || "Not found."));
      setButton("Unavailable", true);
      return;
    }

    lesson = data;

    if (!lesson.is_published) {
      showMessage("This lesson is not available.");
      setButton("Unavailable", true);
      return;
    }

    if (titleEl) titleEl.textContent = lesson.title;
    if (descriptionEl) descriptionEl.textContent = lesson.description || "";
    if (categoryEl) categoryEl.textContent = lesson.category || "";
    if (priceEl) priceEl.textContent = lesson.price_vc + " VC";
    if (durationEl) durationEl.textContent = lesson.duration_hours;

    await loadBalance();
    await checkAccess();

    if (!hasAccess) {
      setButton("Purchase Lesson", false);
      showMessage("Purchase this lesson to unlock its content.");
    }
  }

  try {
    if (!app) {
      showMessage("VENOM SOCIETY app could not initialize. Check app.js.");
      return;
    }

    user = await app.requireLogin();
    if (!user) return;

    client = app.client;

    if (buyButton) {
      buyButton.addEventListener("click", purchaseLesson);
    }

    await loadLesson();

  } catch (error) {
    console.error("Lesson page error:", error);
    showMessage("Lesson page error: " + error.message);
    setButton("Try Again", false);
  }

})();
        
