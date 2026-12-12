
(async function () {
  "use strict";

  const app = window.VenomApp;

  if (!app) {
    console.error("VENOM SOCIETY not initialized.");
    return;
  }

  const user = await app.requireLogin();
  if (!user) return;

  const client = app.client;
  const params = new URLSearchParams(location.search);
  const lessonId = params.get("id");

  const el = (...ids) => {
    for (const id of ids) {
      const found = document.getElementById(id);
      if (found) return found;
    }
    return null;
  };

  const titleEl = el("lessonTitle", "title");
  const descriptionEl = el("lessonDescription", "description");
  const categoryEl = el("lessonCategory", "category");
  const priceEl = el("lessonPrice", "price");
  const durationEl = el("lessonDuration", "duration");
  const balanceEl = el("userCredits", "credits");
  const contentEl = el("lessonContent", "content");
  const buyButton = el("buyButton", "purchaseButton");
  const messageEl = el("lessonMessage", "message");

  if (!lessonId) {
    message("Lesson ID is missing.");
    return;
  }

  let lesson = null;
  let busy = false;
  let countdownInterval = null;
  let hasAccess = false;

  function message(text, success = false) {
    if (messageEl) {
      messageEl.textContent = text;
      messageEl.style.color = success ? "#00d68f" : "#ff5555";
    } else {
      console.log(text);
    }
  }

  function setButton(text, disabled) {
    if (!buyButton) return;
    buyButton.textContent = text;
    buyButton.disabled = disabled;
  }

  function showLocked() {
    hasAccess = false;

    if (contentEl) {
      contentEl.textContent =
        "This lesson is locked. Purchase it to unlock the lesson content.";
    }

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
    let timer = el("lessonTimer");

    if (!timer) {
      timer = document.createElement("div");
      timer.id = "lessonTimer";

      timer.style.cssText =
        "padding:15px;margin:15px 0;" +
        "border:1px solid #00d68f;" +
        "border-radius:10px;" +
        "color:#00d68f;" +
        "font-weight:bold;";

      if (contentEl && contentEl.parentNode) {
        contentEl.parentNode.insertBefore(timer, contentEl);
      } else {
        document.body.appendChild(timer);
      }
    }

    if (countdownInterval) {
      clearInterval(countdownInterval);
    }

    const expiryTime = new Date(expiry).getTime();

    function updateTimer() {
      const remaining = expiryTime - Date.now();

      if (remaining <= 0) {
        clearInterval(countdownInterval);
        countdownInterval = null;

        timer.textContent = "Lesson access expired.";

        if (contentEl) {
          contentEl.textContent =
            "Your lesson access has expired. Purchase again to continue.";
        }

        hasAccess = false;
        setButton("Purchase Again", false);
        return;
      }

      const total = Math.floor(remaining / 1000);

      const days = Math.floor(total / 86400);
      const hours = Math.floor((total % 86400) / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const seconds = total % 60;

      timer.textContent =
        "TIME REMAINING: " +
        days + "d " +
        hours + "h " +
        minutes + "m " +
        seconds + "s";
    }

    updateTimer();
    countdownInterval = setInterval(updateTimer, 1000);
  }

  function displayVideo(url, container) {
    if (!url) return;

    const videoBox = document.createElement("div");
    videoBox.style.margin = "20px 0";

    try {
      const parsed = new URL(url);
      let embedUrl = null;

      if (parsed.hostname.includes("youtube.com")) {
        const videoId = parsed.searchParams.get("v");

        if (videoId) {
          embedUrl =
            "https://www.youtube.com/embed/" +
            encodeURIComponent(videoId);
        }
      } else if (parsed.hostname === "youtu.be") {
        embedUrl =
          "https://www.youtube.com/embed/" +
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

        videoBox.appendChild(frame);

      } else if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.href)) {
        const video = document.createElement("video");

        video.src = parsed.href;
        video.controls = true;
        video.playsInline = true;
        video.style.width = "100%";

        videoBox.appendChild(video);

      } else {
        const link = document.createElement("a");

        link.href = parsed.href;
        link.textContent = "Open lesson video";
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        videoBox.appendChild(link);
      }
    } catch (error) {
      console.error("Video error:", error);
      return;
    }

    container.appendChild(videoBox);
  }

  async function loadContent() {
    if (!hasAccess) return false;

    const { data, error } = await client.rpc(
      "get_lesson_content",
      { p_lesson_id: lessonId }
    );

    if (error) {
      console.error("Content error:", error);
      message("Access confirmed, but content could not load: " + error.message);
      return false;
    }

    const item = Array.isArray(data) ? data[0] : data;

    if (!item) {
      if (contentEl) {
        contentEl.textContent =
          "Your access is active, but the administrator has not added lesson content yet.";
      }

      return false;
    }

    if (contentEl) {
      contentEl.replaceChildren();

      const text = document.createElement("div");
      text.textContent =
        item.content || "No written content available.";

      text.style.whiteSpace = "pre-wrap";

      contentEl.appendChild(text);
      displayVideo(item.video_url, contentEl);
    }

    setButton("Lesson Unlocked", true);
    return true;
  }

  async function checkAccess() {
    const { data, error } = await client.rpc(
      "has_lesson_access",
      { p_lesson_id: lessonId }
    );

    if (error) {
      console.error("Access check error:", error);
      message("Could not verify lesson access: " + error.message);
      showLocked();
      return;
    }

    const allowed = data === true;

    if (!allowed) {
      showLocked();
      return;
    }

    // Access is confirmed by the database.
    hasAccess = true;

    const { data: accessData, error: accessError } = await client
      .from("lesson_access")
      .select("expires_at")
      .eq("user_id", user.id)
      .eq("lesson_id", lessonId)
      .gt("expires_at", new Date().toISOString())
      .order("expires_at", { ascending: false })
      .limit(1);

    if (accessError) {
      console.error("Expiry lookup error:", accessError);
      message("Access is active, but the countdown could not load.");
      await loadContent();
      return;
    }

    if (accessData && accessData.length > 0) {
      startCountdown(accessData[0].expires_at);
    }

    await loadContent();
  }

  async function purchaseLesson() {
    if (busy || hasAccess || !lesson) return;

    busy = true;
    setButton("Processing...", true);
    message("Checking your purchase...");

    let purchaseConfirmed = false;

    try {
      const purchaseRequest = client.rpc(
        "purchase_lesson",
        { p_lesson_id: lessonId }
      );

      let timeoutId;

      const timeoutRequest = new Promise((resolve, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error(
            "The purchase request timed out. Do not retry until your purchase status has been checked."
          ));
        }, 30000);
      });

      let result;

      try {
        result = await Promise.race([
          purchaseRequest,
          timeoutRequest
        ]);
      } finally {
        clearTimeout(timeoutId);
      }

      if (result.error) {
        throw result.error;
      }

      const purchase = Array.isArray(result.data)
        ? result.data[0]
        : result.data;

      if (!purchase || !purchase.expires_at) {
        throw new Error(
          "The server did not return purchase confirmation. Check your purchase status before trying again."
        );
      }

      purchaseConfirmed = true;
      hasAccess = true;

      if (balanceEl && purchase.remaining_vc !== undefined) {
        balanceEl.textContent =
          Number(purchase.remaining_vc) + " VC";
      }

      startCountdown(purchase.expires_at);

      const loaded = await loadContent();

      if (loaded) {
        message("Payment successful! Lesson unlocked.", true);
      } else {
        message(
          "Payment successful! Your access is active, but lesson content needs attention."
        );
      }

    } catch (error) {
      console.error("Purchase error:", error);

      if (purchaseConfirmed) {
        message(
          "Payment was confirmed, but there was a problem displaying the lesson."
        );
      } else {
        message(
          "Purchase could not be confirmed: " + error.message
        );

        // Verify access before allowing another attempt.
        try {
          await checkAccess();
        } catch (checkError) {
          console.error("Verification error:", checkError);
          message(
            "Purchase status is uncertain. Please contact the administrator before retrying."
          );
          setButton("Checking Purchase...", true);
        }
      }

    } finally {
      busy = false;
    }
  }

  async function loadLesson() {
    showLocked();

    const { data, error } = await client
      .from("lessons")
      .select(
        "id,title,description,category,price_vc,duration_hours,is_published"
      )
      .eq("id", lessonId)
      .single();

    if (error || !data) {
      message("Could not load lesson: " + (error?.message || "Not found."));
      setButton("Unavailable", true);
      return;
    }

    lesson = data;

    if (!lesson.is_published) {
      message("This lesson is not available.");
      setButton("Unavailable", true);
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

  if (buyButton) {
    buyButton.addEventListener("click", purchaseLesson);
  }

  await loadLesson();

})();
        
