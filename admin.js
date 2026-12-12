(async function () {
  const app = window.VenomApp;

  const user = await app.requireAdmin();
  if (!user) return;

  const client = app.client;

  const loadAdminInfo = async () => {
    const { data: profiles, error } = await client
      .from("profiles")
      .select("id, full_name, username, credits, role, created_at")
      .order("created_at", { ascending: false })
      .limit(5);

    if (error) {
      console.error("Admin data error:", error.message);
      app.showMessage("Unable to load admin information.", "error");
      return;
    }

    console.log("Latest registered members:", profiles || []);
  };

  await loadAdminInfo();

  const logoutButton = document.getElementById("logoutButton");

  if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
      await app.logout();
    });
  }
})();
