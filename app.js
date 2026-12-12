
(() => {
  const config = window.VENOM_CONFIG;

  if (!config || !config.SUPABASE_URL || !config.SUPABASE_ANON_KEY) {
    console.error("VENOM SOCIETY: Supabase configuration is missing.");
    return;
  }

  if (!window.supabase) {
    console.error("VENOM SOCIETY: Supabase library is missing.");
    return;
  }

  window.venomSupabase = window.supabase.createClient(
    config.SUPABASE_URL,
    config.SUPABASE_ANON_KEY
  );

  window.VenomApp = {
    client: window.venomSupabase,

    async getUser() {
      const { data, error } = await this.client.auth.getUser();

      if (error) return null;
      return data.user || null;
    },

    async requireLogin() {
      const user = await this.getUser();

      if (!user) {
        window.location.href = "login.html";
        return null;
      }

      return user;
    },

    async requireAdmin() {
      const user = await this.requireLogin();

      if (!user) return null;

      const { data, error } = await this.client
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (error || data?.role !== "admin") {
        alert("Access denied. Administrator permission required.");
        window.location.href = "dashboard.html";
        return null;
      }

      return user;
    },

    async logout() {
      await this.client.auth.signOut();
      window.location.href = "login.html";
    },

    showMessage(element, message, type = "error") {
      if (!element) return;

      element.textContent = message;
      element.className = `auth-message ${type}`;
    },

    formatDate(date) {
      return new Date(date).toLocaleString();
    }
  };

  console.log("VENOM SOCIETY initialized.");
})();
