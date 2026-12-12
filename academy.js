
document.addEventListener("DOMContentLoaded", async () => {
  const app = window.VenomApp;

  if (!app) {
    alert("VENOM SOCIETY failed to initialize. Please refresh.");
    return;
  }

  const user = await app.requireLogin();
  if (!user) return;

  const client = app.client;
  const lessonGrid = document.getElementById("lessonGrid");
  const balanceElement = document.getElementById("academyBalance");

  document.getElementById("logoutButton")
    ?.addEventListener("click", async (event) => {
      event.preventDefault();
      await app.logout();
    });

  try {
    const { data: profile, error: profileError } = await client
      .from("profiles")
      .select("credits")
      .eq("id", user.id)
      .single();

    if (profileError) throw profileError;

    balanceElement.textContent = profile.credits ?? 0;

    const { data: lessons, error: lessonError } = await client
      .from("lessons")
      .select("id, title, description, category, price_vc, duration_hours")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (lessonError) throw lessonError;

    lessonGrid.replaceChildren();

    if (!lessons || lessons.length === 0) {
      const empty = document.createElement("article");
      empty.className = "feature-card";
      empty.textContent = "No published lessons are available yet.";
      lessonGrid.appendChild(empty);
      return;
    }

    lessons.forEach((lesson) => {
      const card = document.createElement("article");
      card.className = "feature-card";

      const category = document.createElement("span");
      category.className = "feature-number";
      category.textContent = lesson.category || "GENERAL";

      const title = document.createElement("h3");
      title.textContent = lesson.title;

      const description = document.createElement("p");
      description.textContent =
        lesson.description || "Explore this learning material.";

      const price = document.createElement("p");
      price.style.marginTop = "15px";
      price.style.color = "#00e676";
      price.textContent = `${lesson.price_vc} VC`;

      const duration = document.createElement("p");
      duration.textContent =
        `Access duration: ${lesson.duration_hours} hours`;

      const button = document.createElement("a");
      button.className = "btn btn-primary";
      button.style.marginTop = "18px";
      button.href = `lesson.html?id=${encodeURIComponent(lesson.id)}`;
      button.textContent = "View Lesson";

      card.append(category, title, description, price, duration, button);
      lessonGrid.appendChild(card);
    });

  } catch (error) {
    console.error("Academy loading error:", error);

    lessonGrid.textContent =
      "Unable to load lessons. Please refresh the page.";
  }
});
