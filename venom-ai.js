
(function () {
  const toggle = document.getElementById("venomAiToggle");
  const panel = document.getElementById("venomAiPanel");
  const form = document.getElementById("venomAiForm");
  const input = document.getElementById("venomAiInput");
  const messages = document.getElementById("venomAiMessages");

  if (!toggle || !panel || !form || !input || !messages) {
    console.warn("VENOM AI elements were not found.");
    return;
  }

  // Open and close the AI chat
  toggle.addEventListener("click", () => {
    panel.classList.toggle("open");
  });

  function addMessage(text, sender) {
    const message = document.createElement("div");
    message.className = "venom-ai-message";
    message.textContent = text;

    if (sender === "user") {
      message.style.background = "#17452c";
    }

    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;
    return message;
  }

  // Send a question to the secure Supabase AI function
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const question = input.value.trim();

    if (!question) return;

    if (question.length > 500) {
      addMessage("Please keep your question under 500 characters.", "bot");
      return;
    }

    addMessage(question, "user");
    input.value = "";
    input.disabled = true;

    const sendButton = form.querySelector("button");
    if (sendButton) sendButton.disabled = true;

    const loading = addMessage("VENOM AI is thinking...", "bot");

    try {
      const client = window.VenomApp?.client;

      if (!client) {
        throw new Error("Supabase connection is unavailable.");
      }

      const { data, error } = await client.functions.invoke(
        "venom-ai",
        {
          body: {
            question: question
          }
        }
      );

      if (error) throw error;

      loading.remove();

      if (typeof data?.answer === "string" && data.answer.trim()) {
        addMessage(data.answer, "bot");
      } else {
        addMessage(
          "I couldn't prepare an answer. Please try again.",
          "bot"
        );
      }
    } catch (error) {
      loading.remove();

      console.error("VENOM AI error:", error);

      addMessage(
        "VENOM AI is temporarily unavailable. Please try again later.",
        "bot"
      );
    } finally {
      input.disabled = false;

      if (sendButton) sendButton.disabled = false;

      input.focus();
    }
  });
})();
