
document.addEventListener("DOMContentLoaded", async () => {
  const app = window.VenomApp;

  if (!app) {
    alert("VENOM SOCIETY could not initialize.");
    return;
  }

  const user = await app.requireLogin();
  if (!user) return;

  const client = app.client;
  const lessonId = new URLSearchParams(window.location.search).get("id");

  const purchaseButton = document.getElementById("purchaseButton");
  const message = document.getElementById("lessonMessage");
  const timerBox = document.getElementById("lessonTimerBox");

  let timerInterval = null;

  function showMessage(text, type = "error") {
    message.textContent = text;
    message.className = `auth-message ${type}`;
  }

  function startTimer(expiry) {
    clearInterval(timerInterval);

    const expiryTime = new Date(expiry).getTime();

    if (!Number.isFinite(expiryTime)) return;

    timerBox.hidden = false;

    function updateTimer() {
      const remaining = Math.max(0, expiryTime - Date.now());

      const hours = Math.floor(remaining / 3600000);
      const minutes = Math.floor((remaining % 3600000) / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);

      document.getElementById("lessonTimer").textContent =
        `${String(hours).padStart(2, "0")}:` +
        `${String(minutes).padStart(2, "0")}:` +
        `${String(seconds).padStart(2, "0")}`;

      document.getElementById("lessonExpiry").textContent =
        remaining > 0
          ? `Access expires: ${new Date(expiry).toLocaleString()}`
          : "Your lesson access has expired.";

      if (remaining <= 0) {
        clearInterval(timerInterval);
        document.getElementById("lessonContentSection").hidden = true;
        purchaseButton.disabled = false;
        purchaseButton.textContent = "Purchase Again";
      }
    }

    updateTimer();
    timerInterval = setInterval(updateTimer, 1000);
  }

  async function loadLessonContent() {
    const { data, error } = await client.rpc("get_lesson_content", {
      target_lesson: lessonId
    });

    if (error) throw error;

    const content = Array.isArray(data) ? data[0] : data;

    if (!content) {
      throw new Error("Lesson content is unavailable.");
    }

    const contentElement = document.getElementById("lessonContent");
    contentElement.textContent = content.content || "";

    const videoElement = document.getElementById("lessonVideo");
    videoElement.replaceChildren();

    if (content.video_url) {
      try {
        const videoUrl = new URL(content.video_url);

        if (videoUrl.protocol === "https:" || videoUrl.protocol === "http:") {
          const link = document.createElement("a");
          link.href = videoUrl.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "Open lesson video";
          link.className = "btn btn-outline";
          videoElement.appendChild(link);
        }
      } catch {
        console.warn("Invalid lesson video URL.");
      }
    }

    document.getElementById("lessonContentSection").hidden = false;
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

    if (error) throw error;

    if (data && data.length > 0) {
      purchaseButton.textContent = "Access Active";
      startTimer(data[0].expires_at);
      await loadLessonContent();
      return true;
    }

    return false;
  }

  async function loadPage() {
    if (!lessonId) {
      showMessage("No lesson was selected.");
      purchaseButton.disabled = true;
      return;
    }

    try {
      const { data: lesson, error } = await client
        .from("lessons")
        .select("id, title, description, category, price_vc, duration_hours")
        .eq("id", lessonId)
        .eq("is_published", true)
        .single();

      if (error) throw error;

      document.getElementById("lessonTitle").textContent = lesson.title;
      document.getElementById("lessonDescription").textContent =
        lesson.description || "";
      document.getElementById("lessonCategory").textContent =
        lesson.category || "VENOM ACADEMY";
      document.getElementById("lessonPrice").textContent = lesson.price_vc;
      document.getElementById("lessonDuration").textContent =
        lesson.duration_hours;

      const { data: profile, error: profileError } = await client
        .from("profiles")
        .select("credits")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;

      document.getElementById("lessonBalance").textContent =
        profile.credits ?? 0;

      const hasAccess = await checkAccess();

      if (!hasAccess) {
        purchaseButton.disabled = false;
        purchaseButton.textContent = "Purchase Lesson";
      }

    } catch (error) {
      console.error(error);
      showMessage(error.message || "Unable to load this lesson.");
    }
  }

  purchaseButton.addEventListener("click", async () => {
    purchaseButton.disabled = true;
    purchaseButton.textContent = "Processing...";

    try {
      const { data, error } = await client.rpc("purchase_lesson", {
        target_lesson: lessonId
      });

      if (error) throw error;

      showMessage("Purchase request completed. Checking your access...", "success");

      await loadPage();

      if (!document.getElementById("lessonContentSection").hidden) {
        showMessage("Lesson access is active.", "success");
      }

    } catch (error) {
      console.error(error);
      showMessage(error.message || "Purchase failed.");
      purchaseButton.disabled = false;
      purchaseButton.textContent = "Try Again";
    }
  });

  document.getElementById("logoutButton")
    ?.addEventListener("click", async (event) => {
      event.preventDefault();
      await app.logout();
    });

  loadPage();
});
        
