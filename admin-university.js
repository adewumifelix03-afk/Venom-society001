
(async function () {
  const app = window.VenomApp;
  if (!app) {
    alert("VENOM SOCIETY could not initialize. Check app.js.");
    return;
  }

  const user = await app.requireAdmin();
  if (!user) return;

  const db = app.client;
  const main = document.querySelector("main");

  main.insertAdjacentHTML("beforeend", `
    <section class="uni-card" style="margin-top:25px">
      <h2 id="departments">Create Department</h2>
      <form id="departmentForm">
        <input id="deptName" placeholder="Department name" required>
        <input id="deptSlug" placeholder="Department slug (e.g. technology)" required>
        <textarea id="deptDescription" placeholder="Department description"></textarea>
        <input id="deptIcon" placeholder="Icon name (e.g. monitor)">
        <button class="uni-action">Create Department</button>
      </form>
      <p id="deptMessage"></p>
      <div id="departmentList"></div>
    </section>

    <section class="uni-card" style="margin-top:25px">
      <h2 id="courses">Create Course</h2>
      <form id="courseForm">
        <input id="courseTitle" placeholder="Course title" required>
        <input id="courseSlug" placeholder="Course slug" required>
        <textarea id="courseDescription" placeholder="Course description"></textarea>
        <select id="courseDepartment" required>
          <option value="">Choose department</option>
        </select>
        <input id="coursePrice" type="number" min="0" value="2000" placeholder="Price in VC" required>
        <label><input id="coursePublished" type="checkbox" checked> Publish course</label>
        <button class="uni-action">Create Course</button>
      </form>
      <p id="courseMessage"></p>
      <div id="courseList"></div>
    </section>

    <section class="uni-card" style="margin-top:25px">
      <h2 id="lessons">Add Course Lesson</h2>
      <form id="lessonForm">
        <select id="lessonCourse" required>
          <option value="">Choose course</option>
        </select>
        <input id="lessonTitle" placeholder="Lesson title" required>
        <textarea id="lessonContent" placeholder="Lesson content" required rows="7"></textarea>
        <input id="lessonVideo" type="url" placeholder="Video URL (optional)">
        <button class="uni-action">Add Lesson</button>
      </form>
      <p id="lessonMessage"></p>
    </section>

    <section class="uni-card" style="margin-top:25px">
      <h2 id="students">Student Records</h2>
      <p>Student enrolment management will be connected in the next stage.</p>
    </section>

    <section class="uni-card" style="margin-top:25px">
      <h2 id="certificates">Certificate Centre</h2>
      <p>Certificate management will be connected in the next stage.</p>
    </section>

    <section class="uni-card" style="margin-top:25px">
      <h2 id="overview">University Overview</h2>
      <div id="universityStats">Loading university statistics...</div>
    </section>
  `);

  const byId = id => document.getElementById(id);
  const message = (id, text, good = false) => {
    const el = byId(id);
    el.textContent = text;
    el.style.color = good ? "#55dc91" : "#ff7777";
  };

  let departments = [];
  let courses = [];

  async function loadDepartments() {
    const { data, error } = await db
      .from("university_departments")
      .select("*")
      .order("name");

    if (error) {
      message("deptMessage", error.message);
      return;
    }

    departments = data || [];

    byId("departmentList").innerHTML = departments.map(d => `
      <p>${escapeHTML(d.name)} — ${escapeHTML(d.slug)}</p>
    `).join("") || "No departments yet.";

    byId("courseDepartment").innerHTML =
      '<option value="">Choose department</option>' +
      departments.map(d =>
        `<option value="${d.id}">${escapeHTML(d.name)}</option>`
      ).join("");
  }

  async function loadCourses() {
    const { data, error } = await db
      .from("university_courses")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      message("courseMessage", error.message);
      return;
    }

    courses = data || [];

    byId("courseList").innerHTML = courses.map(c => `
      <p><strong>${escapeHTML(c.title)}</strong>
      — ${Number(c.price_vc)} VC
      — ${c.is_published ? "Published" : "Unpublished"}</p>
    `).join("") || "No courses created yet.";

    byId("lessonCourse").innerHTML =
      '<option value="">Choose course</option>' +
      courses.map(c =>
        `<option value="${c.id}">${escapeHTML(c.title)}</option>`
      ).join("");

    const stats = byId("universityStats");
    stats.textContent =
      departments.length + " departments · " +
      courses.length + " courses";
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  byId("departmentForm").addEventListener("submit", async event => {
    event.preventDefault();

    const { error } = await db.from("university_departments").insert({
      name: byId("deptName").value.trim(),
      slug: byId("deptSlug").value.trim().toLowerCase(),
      description: byId("deptDescription").value.trim(),
      icon: byId("deptIcon").value.trim()
    });

    if (error) {
      message("deptMessage", error.message);
      return;
    }

    event.target.reset();
    message("deptMessage", "Department created successfully.", true);
    await loadDepartments();
  });

  byId("courseForm").addEventListener("submit", async event => {
    event.preventDefault();

    const price = Number(byId("coursePrice").value);

    if (!Number.isFinite(price) || price < 0) {
      message("courseMessage", "Enter a valid VC price.");
      return;
    }

    const { error } = await db.from("university_courses").insert({
      department_id: byId("courseDepartment").value,
      title: byId("courseTitle").value.trim(),
      slug: byId("courseSlug").value.trim().toLowerCase(),
      description: byId("courseDescription").value.trim(),
      price_vc: price,
      is_published: byId("coursePublished").checked
    });

    if (error) {
      message("courseMessage", error.message);
      return;
    }

    event.target.reset();
    byId("coursePrice").value = 2000;
    byId("coursePublished").checked = true;
    message("courseMessage", "Course created successfully.", true);
    await loadCourses();
  });

  byId("lessonForm").addEventListener("submit", async event => {
    event.preventDefault();

    const { error } = await db.from("university_course_lessons").insert({
      course_id: byId("lessonCourse").value,
      title: byId("lessonTitle").value.trim(),
      content: byId("lessonContent").value.trim(),
      video_url: byId("lessonVideo").value.trim() || null
    });

    if (error) {
      message("lessonMessage", error.message);
      return;
    }

    event.target.reset();
    message("lessonMessage", "Lesson added successfully.", true);
  });

  await loadDepartments();
  await loadCourses();
})();
