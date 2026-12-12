
document.addEventListener("DOMContentLoaded", async () => {
  const app = window.VenomApp;

  if (!app) {
    alert("VENOM SOCIETY could not initialize. Please refresh.");
    return;
  }

  const user = await app.requireLogin();
  if (!user) return;

  const client = app.client;

  const nameElement = document.getElementById("memberName");
  const balanceElement = document.getElementById("creditBalance");
  const statusElement = document.getElementById("accountStatus");
  const idElement = document.getElementById("memberId");
  const transactionList = document.getElementById("transactionList");

  try {
    const { data: profile, error } = await client
      .from("profiles")
      .select("id, full_name, username, credits, role, created_at")
      .eq("id", user.id)
      .single();

    if (error) throw error;

    nameElement.textContent =
      profile.full_name || profile.username || "MEMBER";

    balanceElement.textContent = profile.credits ?? 0;
    statusElement.textContent = "Active";
    idElement.textContent = user.id.slice(0, 8).toUpperCase();

    if (profile.role === "admin") {
      document.getElementById("adminLink").hidden = false;
      document.getElementById("adminDashboardButton").hidden = false;
    }

    const { data: transactions, error: transactionError } =
      await client
        .from("credit_transactions")
        .select("amount, description, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10);

    if (transactionError) throw transactionError;

    transactionList.innerHTML = "";

    if (!transactions || transactions.length === 0) {
      transactionList.innerHTML = `
        <article class="feature-card">
          <p>No transactions yet.</p>
        </article>
      `;
    } else {
      transactions.forEach((transaction) => {
        const card = document.createElement("article");
        card.className = "feature-card";

        const amount = document.createElement("h3");
        amount.textContent =
          `${transaction.amount > 0 ? "+" : ""}${transaction.amount} VC`;

        const description = document.createElement("p");
        description.textContent = transaction.description || "VC transaction";

        const date = document.createElement("small");
        date.textContent = app.formatDate(transaction.created_at);

        card.append(amount, description, date);
        transactionList.appendChild(card);
      });
    }

  } catch (error) {
    console.error("Dashboard error:", error);
    statusElement.textContent = "Unable to load";
    transactionList.textContent =
      "Could not load your transactions. Please refresh.";
  }

  document.getElementById("logoutButton")
    ?.addEventListener("click", async (event) => {
      event.preventDefault();
      await app.logout();
    });
});
