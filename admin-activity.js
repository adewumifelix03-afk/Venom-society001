(async function () {
  const app = window.VenomApp;
  const admin = await app.requireAdmin();
  if (!admin) return;

  const client = app.client;
  const table = document.getElementById("activityTable");
  const filter = document.getElementById("activityFilter");
  const message = document.getElementById("activityMessage");

  let activities = [];

  async function loadActivity() {
    message.textContent = "Loading activity...";

    const [transactionsResult, accessResult] = await Promise.all([
      client
        .from("credit_transactions")
        .select("user_id, amount, description, created_at")
        .order("created_at", { ascending: false })
        .limit(100),

      client
        .from("lesson_access")
        .select("user_id, lesson_id, purchased_at, expires_at")
        .order("purchased_at", { ascending: false })
        .limit(100)
    ]);

    if (transactionsResult.error || accessResult.error) {
      message.textContent =
        "Could not load activity. Check admin permissions and table policies.";
      console.error(
        transactionsResult.error || accessResult.error
      );
      return;
    }

    activities = [];

    (transactionsResult.data || []).forEach(item => {
      activities.push({
        userId: item.user_id,
        type: "VC transaction",
        details: `${item.amount} VC — ${item.description || "Transaction"}`,
        date: item.created_at,
        category: "credits"
      });
    });

    (accessResult.data || []).forEach(item => {
      activities.push({
        userId: item.user_id,
        type: "Lesson purchase",
        details: `Lesson ID: ${item.lesson_id}`,
        date: item.purchased_at,
        category: "lessons"
      });
    });

    activities.sort(
      (a, b) => new Date(b.date) - new Date(a.date)
    );

    renderActivity();
    message.textContent =
      `${activities.length} recorded activities loaded.`;
  }

  function renderActivity() {
    const selected = filter.value;

    const visible = activities.filter(item =>
      selected === "all" || item.category === selected
    );

    table.innerHTML = "";

    if (!visible.length) {
      table.innerHTML =
        '<tr><td colspan="4">No recorded activity found.</td></tr>';
      return;
    }

    visible.forEach(item => {
      const row = document.createElement("tr");

      [
        item.userId,
        item.type,
        item.details,
        app.formatDate(item.date)
      ].forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value || "—";
        row.appendChild(cell);
      });

      table.appendChild(row);
    });
  }

  filter.addEventListener("change", renderActivity);

  await loadActivity();
})();
