(async function () {
  const app = window.VenomApp;

  const admin = await app.requireAdmin();
  if (!admin) return;

  const client = app.client;
  const table = document.getElementById("usersTable");
  const search = document.getElementById("userSearch");
  const message = document.getElementById("userMessage");

  let members = [];

  async function loadMembers() {
    message.textContent = "Loading members...";

    const { data, error } = await client
      .from("profiles")
      .select("id, full_name, username, credits, role, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      message.textContent = "Could not load members: " + error.message;
      return;
    }

    members = data || [];
    renderMembers(members);
    message.textContent = members.length + " member(s) found.";
  }

  function renderMembers(list) {
    table.innerHTML = "";

    if (!list.length) {
      table.innerHTML =
        '<tr><td colspan="6">No members found.</td></tr>';
      return;
    }

    list.forEach(member => {
      const row = document.createElement("tr");

      const values = [
        member.full_name || "Unnamed",
        member.username || "—",
        member.credits ?? 0,
        member.role || "member",
        app.formatDate(member.created_at),
        member.id
      ];

      values.forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });

      table.appendChild(row);
    });
  }

  search.addEventListener("input", () => {
    const term = search.value.trim().toLowerCase();

    const filtered = members.filter(member =>
      (member.full_name || "").toLowerCase().includes(term) ||
      (member.username || "").toLowerCase().includes(term) ||
      member.id.toLowerCase().includes(term)
    );

    renderMembers(filtered);
    message.textContent = filtered.length + " matching member(s).";
  });

  await loadMembers();
})();
