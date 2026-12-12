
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
    alert("Lesson ID is missing.");
    return;
  }

  let lesson = null;
  let busy = false;
  let countdownInterval = null;

  function message(text, success = false) {
    if (messageEl) {
      messageEl.textContent = text;
      messageEl.style.color = success ? "#00d68f" : "#ff5555";
    } else {
      console.log(text);
    }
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
        "padding:15px;margin:15px 0;border:1px solid #00d68f;" +
        "border-radius:10px;color:#00d68f;font-weight:bold;";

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

        timer.textContent = "Lesson access has expired.";

        if (contentEl) {
          contentEl.textContent = "Your lesson access has expired.";
        }

        if (buyButton) {
          buyButton.disabled = false;
          buyButton.textContent = "Purchase Again";
        }

        return;
      }

      const totalSeconds = Math.floor(remaining / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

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
      console.error("Video URL error:", error);
      return;
    }

    container.appendChild(videoBox);
  }

  async function loadContent() {
    const { data, error } = await client.rpc(
      "get_lesson_content",
      { p_lesson_id: lessonId }
    );

    if (error) {
      console.error("Lesson content error:", error);
      message("Access granted, but content could not load: " + error.message);
      return false;
    }

    const lessonContent = Array.isArray(data) ? data[0] : data;

    if (!lessonContent) {
      if (contentEl) {
        contentEl.textContent =
          "Your access is active, but no lesson content has been added yet.";
      }
      return false;
    }

    if (contentEl) {
      contentEl.replaceChildren();

      const text = document.createElement("div");
      text.textContent =
        lessonContent.content || "No written lesson content available.";

      text.style.whiteSpace = "pre-wrap";
      contentEl.appendChild(text);

      displayVideo(lessonContent.video_url, contentEl);
    }

    if (buyButton) {
      buyButton.disabled = true;
      buyButton.textContent = "Lesson Unlocked";
    }

    return true;
  }

  async function checkAccess() {
    const { data, error } = await client
      .from("lesson_access")
      .select("expires_at")
      .eq("user_id", user.id)
      .eq("lesson_id", lessonId)
      .gt("expires_at", new Date().toISOString())
      .order("expires_at", { ascending: false })
      .limit(1);

    if (error) {
      console.error("Access timer error:", error);
      message("Could not load access timer: " + error.message);
      return;
    }

    if (!data || data.length === 0) {
      if (contentEl) {
        contentEl.textContent =
          "Purchase this lesson to access its content.";
      }

      if (buyButton) {
        buyButton.disabled = false;
        buyButton.textContent = "Purchase Lesson";
      }

      return;
    }

    startCountdown(data[0].expires_at);
    await loadContent();
  }

  async function purchaseLesson() {
    if (busy || !lesson) return;

    busy = true;

    if (buyButton) {
      buyButton.disabled = true;
      buyButton.textContent = "Processing...";
    }

    message("Processing your purchase...");

    try {
      const { data, error } = await client.rpc(
        "purchase_lesson",
        { p_lesson_id: lessonId }
      );

      if (error) throw error;

      const purchase = Array.isArray(data) ? data[0] : data;

      if (!purchase || !purchase.expires_at) {
        throw new Error("Purchase details were not returned. Check your VC balance before trying again.");
      }

      // Update balance using the value returned by Supabase.
      if (balanceEl && purchase.remaining_vc !== undefined) {
        balanceEl.textContent = Number(purchase.remaining_vc) + " VC";
      }

      // Start the countdown immediately.
      startCountdown(purchase.expires_at);

      // Load the purchased lesson directly.
      const loaded = await loadContent();

      if (buyButton) {
        buyButton.disabled = true;
        buyButton.textContent = "Lesson Unlocked";
      }

      if (loaded) {
        message("Purchase successful! Your lesson is now unlocked.", true);
      } else {
        message("Purchase successful! Your access is active, but lesson content needs attention.");
      }

    } catch (error) {
      console.error("Purchase error:", error);

      message("Purchase error: " + error.message);

      if (buyButton) {
        buyButton.disabled = false;
        buyButton.textContent = "Check Purchase / Try Again";
      }

    } finally {
      busy = false;
    }
  }

  async function loadLesson() {
    const { data, error } = await client
      .from("lessons")
      .select(
        "id,title,description,category,price_vc,duration_hours,is_published"
      )
      .eq("id", lessonId)
      .single();

    if (error || !data) {
      message("Could not load lesson: " + (error?.message || "Not found."));
      return;
    }

    lesson = data;

    if (!lesson.is_published) {
      message("This lesson is not available.");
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
      
