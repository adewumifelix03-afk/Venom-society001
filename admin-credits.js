(async function () {
  const app = window.VenomApp;
  const admin = await app.requireAdmin();
  if (!admin) return;

  const form = document.getElementById("creditForm");
  const message = document.getElementById("creditMessage");

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const targetUser = document.getElementById("targetUser").value.trim();
    const amount = Number(document.getElementById("creditAmount").value);
    const reason = document.getElementById("creditReason").value.trim();

    if (
      !targetUser ||
      !Number.isSafeInteger(amount) ||
      amount < 1 ||
      !reason
    ) {
      message.textContent = "Please enter valid credit details.";
      return;
    }

    message.textContent = "Processing credit grant...";

    // The RPC argument names must match your existing
    // admin_grant_credits function in Supabase.
    const { error } = await app.client.rpc("admin_grant_credits", {
      
  p_user_id: targetUser,
  p_amount: amount,
  p_reason: reason
    
    });

    if (error) {
      message.textContent = "Credit grant failed: " + error.message;
      return;
    }

    message.textContent = "Credits granted successfully.";
    form.reset();
  });
})();
