(async function () {
  const app = window.VenomApp;
  const admin = await app.requireAdmin();
  if (!admin) return;

  const client = app.client;
  const form = document.getElementById("lessonForm");
  const message = document.getElementById("lessonMessage");
  const lessonList = document.getElementById("adminLessonList");

  async function loadLessons() {
    lessonList.textContent = "Loading lessons...";

    const { data, error } = await client
      .from("lessons")
      .select("id, title, description, category, price_vc, duration_hours, is_published")
      .order("created_at", { ascending: false });

    if (error) {
      lessonList.textContent = "Could not load lessons: " + error.message;
      return;
    }

    lessonList.innerHTML = "";

    if (!data || !data.length) {
      lessonList.textContent = "No lessons have been created yet.";
      return;
    }

    data.forEach(lesson => {
      const card = document.createElement("article");
      card.className = "lesson-card";

      const title = document.createElement("h3");
      title.textContent = lesson.title;

      const details = document.createElement("p");
      details.textContent =
        `${lesson.category} | ${lesson.price_vc} VC | ${lesson.duration_hours} hours`;

      const status = document.createElement("p");
      status.textContent = lesson.is_published ? "Published" : "Unpublished";

      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.textContent = lesson.is_published ? "Unpublish" : "Publish";

      toggle.addEventListener("click", async () => {
        toggle.disabled = true;

        const { error: updateError } = await client
          .from("lessons")
          .update({ is_published: !lesson.is_published })
          .eq("id", lesson.id);

        if (updateError) {
          app.showMessage(updateError.message, "error");
          toggle.disabled = false;
          return;
        }

        await loadLessons();
      });

      card.append(title, details, status, toggle);
      lessonList.appendChild(card);
    });
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    message.textContent = "Creating lesson...";

    const lesson = {
      title: document.getElementById("lessonTitle").value.trim(),
      description: document.getElementById("lessonDescription").value.trim(),
      category: document.getElementById("lessonCategory").value.trim(),
      price_vc: Number(document.getElementById("lessonPrice").value),
      duration_hours: Number(document.getElementById("lessonDuration").value),
      is_published: document.getElementById("lessonPublished").checked,
      created_by: admin.id
    };

    if (
      !lesson.title ||
      !lesson.category ||
      !Number.isInteger(lesson.price_vc) ||
      lesson.price_vc < 0 ||
      !Number.isInteger(lesson.duration_hours) ||
      lesson.duration_hours < 1
    ) {
      message.textContent = "Please check the lesson details.";
      return;
    }

    const { error } = await client
      .from("lessons")
      .insert(lesson);

    if (error) {
      message.textContent = "Could not create lesson: " + error.message;
      return;
    }

    form.reset();
    document.getElementById("lessonPrice").value = 10;
    document.getElementById("lessonDuration").value = 5;

    message.textContent = "Lesson created successfully.";
    await loadLessons();
  });

  await loadLessons();
})();
