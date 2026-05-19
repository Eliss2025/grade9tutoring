const state = {
  currentUser: null,
  submissions: [],
};

const form = document.querySelector("#markForm");
const loginForm = document.querySelector("#loginForm");
const feedback = document.querySelector("#feedback");
const userBadge = document.querySelector("#userBadge");
const signOutButton = document.querySelector("#signOutButton");
const markButton = document.querySelector("#markButton");
const paymentStatus = document.querySelector("#paymentStatus");

const aoOutput = document.querySelector("#aoOutput");
const wwwOutput = document.querySelector("#wwwOutput");
const ebiOutput = document.querySelector("#ebiOutput");
const levelOutput = document.querySelector("#levelOutput");
const gradeOutput = document.querySelector("#gradeOutput");
const targetOutput = document.querySelector("#targetOutput");
const upgradeOutput = document.querySelector("#upgradeOutput");
const feedbackTitle = document.querySelector("#feedbackTitle");
const historyRows = document.querySelector("#historyRows");
const totalSubmissions = document.querySelector("#totalSubmissions");
const ao2Weakness = document.querySelector("#ao2Weakness");
const ao3Weakness = document.querySelector("#ao3Weakness");
const classFeedback = document.querySelector("#classFeedback");

function listItems(target, items) {
  target.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    target.append(li);
  });
}

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("g9-user"));
  } catch {
    return null;
  }
}

function setUser(user) {
  state.currentUser = user;
  if (user) {
    localStorage.setItem("g9-user", JSON.stringify(user));
    userBadge.textContent = `${user.name} (${user.role})`;
    signOutButton.hidden = false;
  } else {
    localStorage.removeItem("g9-user");
    userBadge.textContent = "Not signed in";
    signOutButton.hidden = true;
  }
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error || "Something went wrong.");
  }

  return payload;
}

function createDemoFeedback({ examBoard, questionType, question, answer }) {
  const taskLabel = questionType.startsWith(examBoard) ? questionType : `${examBoard} ${questionType}`;
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const hasQuotes = /["']/.test(answer);
  const mentionsMethod =
    /(metaphor|simile|imagery|structure|contrast|verb|adjective|noun|semantic field|form|tone|symbolism)/i.test(
      answer,
    );
  const mentionsContext =
    /(jacobean|victorian|shakespeare|dickens|shelley|priestley|context|audience|society|patriarchal|class|religion)/i.test(
      answer,
    );

  let indicativeLevel = "Level 3";
  let indicativeGradeRange = "4-5";

  if (wordCount > 170 && hasQuotes && mentionsMethod) {
    indicativeLevel = "Level 4";
    indicativeGradeRange = "6-7";
  }

  if (wordCount > 260 && hasQuotes && mentionsMethod && mentionsContext) {
    indicativeLevel = "Level 5";
    indicativeGradeRange = "7-8";
  }

  return {
    source: "demo",
    indicative_level: indicativeLevel,
    indicative_grade_range: indicativeGradeRange,
    ao_breakdown: {
      AO1: `You show ${wordCount > 160 ? "clear" : "some"} understanding and keep mostly focused on the task.`,
      AO2: mentionsMethod
        ? "You refer to writer's methods. To move higher, analyse individual words more closely."
        : "You need clearer language, structure, or form analysis using accurate subject terminology.",
      AO3: mentionsContext
        ? "Context is relevant, but it should be linked more sharply to writer's purpose."
        : "Add relevant context only where it helps explain meaning or writer's intention.",
      AO4: "Expression is mostly clear in this prototype check.",
      AO5: "The argument has a clear direction but could be shaped more deliberately across paragraphs.",
      AO6: "Check sentence control, punctuation, and academic phrasing before submitting.",
    },
    www: [
      hasQuotes ? "You use textual evidence to support your argument." : "You keep a clear focus on the question.",
      "You explain meaning rather than simply retelling the text.",
    ],
    ebi: [
      hasQuotes ? "Zoom in on one key word after each quotation." : "Add short embedded quotations.",
      mentionsMethod ? "Explain why the writer chose the method." : "Name methods such as metaphor, contrast, imagery, structure, or tone.",
      mentionsContext ? "Tie context to writer's intention." : "Add one precise contextual link where relevant.",
    ],
    next_target: hasQuotes ? "Zoom in on one key word in every paragraph." : "Use one short embedded quotation in every paragraph.",
    upgraded_paragraph: `A stronger ${taskLabel} paragraph would make a precise argument, embed evidence, analyse method, and link back to the question. For example: Shakespeare presents ambition as both tempting and destructive. The phrase "vaulting ambition" uses a metaphor of dangerous movement, suggesting Macbeth understands that his desire for power may overreach itself. This makes the audience see ambition as unstable because it pushes Macbeth beyond moral and natural limits, linking to the question: ${question}.`,
  };
}

function normaliseReport(report) {
  const fallback = createDemoFeedback({
    examBoard: document.querySelector("#examBoard").value,
    questionType: document.querySelector("#questionType").value,
    question: document.querySelector("#question").value,
    answer: document.querySelector("#answer").value,
  });

  return {
    ...fallback,
    ...report,
    ao_breakdown: { ...fallback.ao_breakdown, ...(report.ao_breakdown || {}) },
    www: report.www || fallback.www,
    ebi: report.ebi || fallback.ebi,
  };
}

function renderFeedback(submission) {
  const report = normaliseReport(submission.feedback);
  const taskLabel = submission.questionType.startsWith(submission.examBoard)
    ? submission.questionType
    : `${submission.examBoard} ${submission.questionType}`;
  feedbackTitle.textContent = `${taskLabel} feedback`;
  levelOutput.textContent = report.indicative_level;
  gradeOutput.textContent = report.indicative_grade_range;
  targetOutput.textContent = report.next_target;
  upgradeOutput.textContent = report.upgraded_paragraph;
  listItems(
    aoOutput,
    Object.entries(report.ao_breakdown).map(([ao, text]) => `${ao}: ${text}`),
  );
  listItems(wwwOutput, report.www);
  listItems(ebiOutput, report.ebi);
  feedback.hidden = false;
}

function renderHistory() {
  historyRows.innerHTML = "";

  if (state.submissions.length === 0) {
    const row = document.createElement("tr");
    row.innerHTML = '<td colspan="5">No saved essays yet. Generate feedback to start building the dashboard.</td>';
    historyRows.append(row);
  }

  state.submissions.forEach((submission) => {
    const report = normaliseReport(submission.feedback);
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${submission.user?.name || "Student"}</td>
      <td>${submission.examBoard}</td>
      <td>${submission.questionType}</td>
      <td>${report.indicative_level}</td>
      <td>${report.next_target}</td>
    `;
    row.addEventListener("click", () => {
      renderFeedback(submission);
      feedback.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    historyRows.append(row);
  });
}

function renderTeacherDashboard() {
  const total = state.submissions.length;
  totalSubmissions.textContent = String(total);

  if (!total) {
    ao2Weakness.textContent = "0%";
    ao3Weakness.textContent = "0%";
    classFeedback.textContent = "Generate a few reports and class feedback will appear here.";
    return;
  }

  const reports = state.submissions.map((submission) => normaliseReport(submission.feedback));
  const ao2Count = reports.filter((report) =>
    `${report.ao_breakdown.AO2} ${report.ebi.join(" ")}`.toLowerCase().includes("word"),
  ).length;
  const ao3Count = reports.filter((report) =>
    `${report.ao_breakdown.AO3} ${report.ebi.join(" ")}`.toLowerCase().includes("context"),
  ).length;

  ao2Weakness.textContent = `${Math.round((ao2Count / total) * 100)}%`;
  ao3Weakness.textContent = `${Math.round((ao3Count / total) * 100)}%`;
  classFeedback.textContent =
    "Whole-class priority: practise building paragraphs that move from evidence to method analysis, then link the method to the writer's intention. Start with one quotation and one key word per paragraph.";
}

async function loadSubmissions() {
  const localSubmissions = JSON.parse(localStorage.getItem("g9-submissions") || "[]");

  try {
    const payload = await api("/api/submissions");
    const serverSubmissions = payload.submissions || [];
    const seen = new Set();
    state.submissions = [...localSubmissions, ...serverSubmissions].filter((submission) => {
      const key = submission.id || `${submission.createdAt}-${submission.question}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  } catch {
    state.submissions = localSubmissions;
  }

  renderHistory();
  renderTeacherDashboard();
}

function saveSubmissionsLocally() {
  localStorage.setItem("g9-submissions", JSON.stringify(state.submissions));
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  setUser({
    id: crypto.randomUUID(),
    name: document.querySelector("#loginName").value,
    email: document.querySelector("#loginEmail").value,
    role: document.querySelector("#loginRole").value,
  });
});

signOutButton.addEventListener("click", () => {
  setUser(null);
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const submission = {
    user: state.currentUser || { name: "Demo Student", email: "student@example.com", role: "student" },
    examBoard: document.querySelector("#examBoard").value,
    questionType: document.querySelector("#questionType").value,
    question: document.querySelector("#question").value,
    answer: document.querySelector("#answer").value,
  };

  markButton.disabled = true;
  markButton.textContent = "Generating...";

  try {
    const payload = await api("/api/feedback", {
      method: "POST",
      body: JSON.stringify(submission),
    });
    const saved = payload.submission || { ...submission, feedback: payload.feedback };
    state.submissions.unshift(saved);
    saveSubmissionsLocally();
    renderFeedback(saved);
  } catch (error) {
    const fallback = { ...submission, id: crypto.randomUUID(), createdAt: new Date().toISOString(), feedback: createDemoFeedback(submission) };
    state.submissions.unshift(fallback);
    saveSubmissionsLocally();
    renderFeedback(fallback);
  } finally {
    renderHistory();
    renderTeacherDashboard();
    markButton.disabled = false;
    markButton.textContent = "Generate feedback";
    feedback.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

document.querySelectorAll(".checkout-button").forEach((button) => {
  button.addEventListener("click", async () => {
    paymentStatus.textContent = "Creating checkout session...";
    try {
      const payload = await api("/api/create-checkout-session", {
        method: "POST",
        body: JSON.stringify({
          plan: button.dataset.plan,
          email: state.currentUser?.email || "student@example.com",
        }),
      });

      if (payload.url) {
        window.location.href = payload.url;
      } else {
        paymentStatus.textContent = payload.message || "Stripe is ready once keys and price IDs are added.";
      }
    } catch (error) {
      paymentStatus.textContent = error.message;
    }
  });
});

setUser(getStoredUser());
loadSubmissions();
