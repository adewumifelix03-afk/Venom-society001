
(function () {
  const toggle = document.getElementById("venomAiToggle");
  const panel = document.getElementById("venomAiPanel");
  const form = document.getElementById("venomAiForm");
  const input = document.getElementById("venomAiInput");
  const messages = document.getElementById("venomAiMessages");

  if (!toggle || !panel || !form || !input || !messages) return;

  toggle.addEventListener("click", () => {
    panel.classList.toggle("open");
  });

  const support =
    "For further assistance, contact VENOM SOCIETY on WhatsApp: https://wa.me/2348069031453";

  const answers = [
    {
      keywords: ["hello", "hi", "hey", "good morning", "good afternoon"],
      answer: "Welcome to VENOM SOCIETY! 🐍 I'm VENOM AI, your website assistant. What would you like to know about our platform?"
    },
    {
      keywords: ["venom society", "what is venom", "about venom", "about the website"],
      answer: "VENOM SOCIETY is an online learning and membership platform with an Academy, member dashboard, VC credits, lessons and administrative features."
    },
    {
      keywords: ["register", "registration", "sign up", "create account", "join"],
      answer: "To join VENOM SOCIETY, visit the registration page and enter the requested details. After registering, you can access your member dashboard."
    },
    {
      keywords: ["login", "log in", "sign in", "password"],
      answer: "Visit the login page and enter your registered account details. If you cannot access your account, contact our support team. Never share your password with anyone."
    },
    {
      keywords: ["dashboard", "my account", "profile"],
      answer: "Your member dashboard is where you can view your account information, VC balance and available member features."
    },
    {
      keywords: ["vc", "credits", "credit", "virtual credits", "balance"],
      answer: "VC means Virtual Credits. Members use VC to purchase lessons. The platform records credit transactions. The configured signup process awards 10 VC initially."
    },
    {
      keywords: ["promo", "promo code", "coupon", "bonus"],
      answer: "VENOM SOCIETY supports promo codes that can award bonus VC. Their availability and bonus depend on the code's settings and usage limits."
    },
    {
      keywords: ["academy", "courses", "lessons", "learning"],
      answer: "The VENOM SOCIETY Academy contains published lessons. Lessons can have descriptions, categories, VC prices and access durations."
    },
    {
      keywords: ["buy lesson", "purchase lesson", "unlock lesson", "pay for lesson"],
      answer: "Lessons can be purchased using VC when the purchase feature is available. Check the lesson's displayed price before purchasing."
    },
    {
      keywords: ["timer", "timed access", "expiry", "expire", "duration"],
      answer: "VENOM SOCIETY supports timed lesson access. After purchasing, access is controlled by an expiry time. Check the lesson duration before purchasing."
    },
    {
      keywords: ["admin", "administrator", "admin panel"],
      answer: "The administration area includes tools for managing members, lessons, credits, promo codes and recorded activity. Admin access is restricted to authorized administrators."
    },
    {
      keywords: ["community", "members community"],
      answer: "VENOM SOCIETY has a Community section. Some community functionality may still require further implementation."
    },
    {
      keywords: ["announcement", "announcements", "news"],
      answer: "VENOM SOCIETY has an Announcements section. Check the website for available announcements. Some functionality may still require further implementation."
    },
    {
      keywords: ["whatsapp", "contact", "support", "help", "phone number"],
      answer: "You can contact VENOM SOCIETY support through WhatsApp: +2348069031453. Open this link: https://wa.me/2348069031453"
    },
    {
      keywords: ["security", "safe", "privacy"],
      answer: "Keep your password and account credentials private. VENOM SOCIETY's administrative features should only be accessible to authorized administrators."
    },
    {
      keywords: ["thank you", "thanks"],
      answer: "You're welcome! Thank you for using VENOM SOCIETY. 🐍"
    }
  ];

  function getAnswer(question) {
    const q = question.toLowerCase().trim();

    for (const item of answers) {
      if (item.keywords.some(word => q.includes(word))) {
        return item.answer;
      }
    }

    return "I don't have a confirmed answer to that website question yet. Please contact our support team for assistance. " + support;
  }

  function addMessage(text, sender) {
    const message = document.createElement("div");
    message.className = "venom-ai-message";
    message.textContent = text;

    if (sender === "user") {
      message.style.background = "#17452c";
    }

    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;
  }

  form.addEventListener("submit", event => {
    event.preventDefault();

    const question = input.value.trim();

    if (!question) return;

    if (question.length > 500) {
      addMessage("Please keep your question under 500 characters.", "bot");
      return;
    }

    addMessage(question, "user");
    input.value = "";

    setTimeout(() => {
      addMessage(getAnswer(question), "bot");
    }, 400);
  });
})();
