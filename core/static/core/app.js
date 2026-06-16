const STORAGE_KEY = "learn-neuro-user";
const STORAGE_STATS = "learn-neuro-stats";
const STUDENT_SESSION_KEY = "learn-neuro-student-session";
const STUDENT_SESSION_TOKEN_KEY = "learn-neuro-student-token";

const API_URL = "/api/topics";
const API_AUTH_URL = "/api/student/login";
const FREE_ONLY = true;
const TRIAL_CANADA_ONLY = true;

const modeButton = document.getElementById("modeButton");
const modeLabel = document.getElementById("modeLabel");
const topicGrid = document.getElementById("topicGrid");
const topicNotice = document.getElementById("topicNotice");
const appMessage = document.getElementById("appMessage");
const regionFilterSelect = document.getElementById("regionFilter");
const quizTopicSelect = document.getElementById("topicFilter");
const startQuizBtn = document.getElementById("startQuiz");
const quizArea = document.getElementById("quizArea");
const quizActions = document.getElementById("quizActions");
const submitQuizBtn = document.getElementById("submitQuiz");
const retakeQuizBtn = document.getElementById("retakeQuiz");
const quizResult = document.getElementById("quizResult");
const setQuizTopicBtn = document.getElementById("setQuizTopic");
const unlockProBtn = document.getElementById("unlockPro");
const completedCountEl = document.getElementById("completedCount");
const correctCountEl = document.getElementById("correctCount");
const streakCountEl = document.getElementById("streakCount");
const planBadge = document.getElementById("planBadge");
const studentEmailInput = document.getElementById("studentEmail");
const studentPasswordInput = document.getElementById("studentPassword");
const studentSignInBtn = document.getElementById("studentSignIn");
const studentSignOutBtn = document.getElementById("studentSignOut");
const studentAuthMessage = document.getElementById("studentAuthMessage");
const studentAuthSignedOut = document.getElementById("studentAuthSignedOut");
const studentAuthSignedIn = document.getElementById("studentAuthSignedIn");
const studentNameEl = document.getElementById("studentName");
const topicPreviewShell = document.getElementById("topicPreviewShell");
const startFromPreviewBtn = document.getElementById("startFromPreview");
const markSelectedCompleteBtn = document.getElementById("markSelectedComplete");
const workspaceTabs = Array.from(document.querySelectorAll(".workspace-tab"));
const workspacePanes = Array.from(document.querySelectorAll(".workspace-pane"));
const workspaceTabsRail = document.querySelector(".workspace-tabs");
const prefillEmailParam = new URLSearchParams(window.location.search).get("email");

function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function getStudentToken() {
  return window.localStorage.getItem(STUDENT_SESSION_TOKEN_KEY) || "";
}

function setStudentToken(token = "") {
  if (token) {
    window.localStorage.setItem(STUDENT_SESSION_TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(STUDENT_SESSION_TOKEN_KEY);
  }
}

function updateWorkspaceTabIndicator(activeTab) {
  if (!workspaceTabsRail || !activeTab) return;
  const railRect = workspaceTabsRail.getBoundingClientRect();
  const tabRect = activeTab.getBoundingClientRect();
  const left = tabRect.left - railRect.left;
  const width = tabRect.width;

  workspaceTabsRail.style.setProperty("--tab-indicator-left", `${left}px`);
  workspaceTabsRail.style.setProperty("--tab-indicator-width", `${width}px`);
}

function repositionWorkspaceIndicator() {
  const activeTab = workspaceTabs.find((button) => button.classList.contains("is-active"));
  if (!activeTab) return;
  updateWorkspaceTabIndicator(activeTab);
}

function activateWorkspaceTab(tabId) {
  if (!workspaceTabs.length || !workspacePanes.length) return;
  const target = tabId || "topics";

  workspaceTabs.forEach((button) => {
    const isActive = button.dataset.workspaceTab === target;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-selected", String(isActive));
  });

  workspacePanes.forEach((pane) => {
    const shouldShow = pane.dataset.workspacePane === target;
    pane.classList.toggle("is-active", shouldShow);
    pane.setAttribute("aria-hidden", String(!shouldShow));
  });

  const activeButton = workspaceTabs.find((button) => button.dataset.workspaceTab === target);
  if (activeButton) {
    updateWorkspaceTabIndicator(activeButton);
  }

  window.history.replaceState(null, "", `#${target}`);
}

function bootstrapWorkspaceTabListeners() {
  workspaceTabs.forEach((button) => {
    button.addEventListener("click", () => {
      const tabId = button.dataset.workspaceTab;
      activateWorkspaceTab(tabId);
    });
  });
}

function initializeWorkspaceTabFromHash() {
  const tabFromHash = window.location.hash.replace("#", "");
  if (tabFromHash && workspaceTabs.some((button) => button.dataset.workspaceTab === tabFromHash)) {
    activateWorkspaceTab(tabFromHash);
    return;
  }
  activateWorkspaceTab("topics");
}

const planText = {
  free: "Current plan: Free",
  pro: "Current plan: Pro",
};

const state = {
  isPro: false,
  isFreeOnly: FREE_ONLY,
  currentQuiz: [],
  selectedAnswers: {},
  regionFilter: "all",
  completedTopics: new Set(),
  totalCorrect: 0,
  streak: 0,
  topics: [],
  loadingError: "",
  isStudentSignedIn: false,
  studentSession: null,
  selectedPreviewTopicId: "",
};

const fallbackTopics = [
  {
    id: "motor",
    title: "Motor Tracts & Lesions",
    level: "core",
    access: "free",
    audiences: ["CA"],
    points: [
      "UMN vs LMN patterns",
      "Bradykinesia and rigidity basics",
      "Corticospinal tract localization",
    ],
    qna: [
      {
        q: "A 52-year-old has increased tone, hyperreflexia, and Babinski sign. Likely lesion class?",
        o: ["Lower motor neuron", "Upper motor neuron", "Peripheral neuropathy", "Autonomic dysfunction"],
        a: 1,
      },
      {
        q: "Spastic paresis with extensor plantar response is due to lesion in which tract?",
        o: ["Posterior column", "Corticospinal tract", "Spinocerebellar tract", "Vestibulospinal tract"],
        a: 1,
      },
      {
        q: "UMN findings usually spare which function at lesion level?",
        o: ["Reflexes", "Tone", "Cortical facial weakness", "Bladder control"],
        a: 2,
      },
    ],
  },
  {
    id: "headache",
    title: "Headache & Neuro-emergencies",
    level: "core",
    access: "free",
    audiences: ["CA"],
    points: [
      "Red flags for SAH and meningitis",
      "Thunderclap vs primary headache",
      "First-line ED evaluation sequence",
    ],
    qna: [
      {
        q: "Worst headache of life with neck stiffness and photophobia suggests:",
        o: ["Migraine aura", "Subarachnoid hemorrhage", "Tension headache", "Trigeminal neuralgia"],
        a: 1,
      },
      {
        q: "What is the first imaging for suspected thunderclap headache?",
        o: ["MRI brain", "Non-contrast CT head", "PET scan", "Carotid US only"],
        a: 1,
      },
      {
        q: "Meningeal signs plus fever and neck stiffness require:",
        o: ["Reassurance", "Delay until LP next week", "Urgent neurological emergency pathway", "Outpatient f/u"],
        a: 2,
      },
    ],
  },
];

function isStorageJson(rawValue) {
  try {
    return JSON.parse(rawValue);
  } catch {
    return null;
  }
}

function loadState() {
  const savedMode = window.localStorage.getItem(STORAGE_KEY);
  if (savedMode) {
    const parsed = isStorageJson(savedMode);
    if (parsed && typeof parsed === "object") {
      state.isPro = !!parsed.isPro && !FREE_ONLY;
    }
  }
  if (FREE_ONLY) state.isPro = false;

  const savedSession = window.localStorage.getItem(STUDENT_SESSION_KEY);
  if (savedSession) {
    const parsed = isStorageJson(savedSession);
    if (parsed && typeof parsed === "object" && parsed.email && parsed.token) {
      state.isStudentSignedIn = true;
      state.studentSession = {
        email: String(parsed.email || "").trim(),
        name: String(parsed.name || "").trim(),
        token: String(parsed.token || "").trim(),
      };
      if (!state.studentSession.name && state.studentSession.email) {
        state.studentSession.name = state.studentSession.email.split("@")[0].replace(/[._-]/g, " ");
      }
    }
  }
  const existingToken = window.localStorage.getItem(STUDENT_SESSION_TOKEN_KEY);
  if (state.studentSession && existingToken) {
    state.studentSession.token = String(existingToken).trim();
  }

  if (TRIAL_CANADA_ONLY) {
    state.regionFilter = "all";
  } else {
    state.regionFilter = "all";
  }

  const stats = window.localStorage.getItem(STORAGE_STATS);
  if (!stats) return;

  const parsedStats = isStorageJson(stats);
  if (!parsedStats || typeof parsedStats !== "object") return;
  state.totalCorrect = Number(parsedStats.totalCorrect || 0);
  state.streak = Number(parsedStats.streak || 0);
  if (Array.isArray(parsedStats.completedTopics)) {
    state.completedTopics = new Set(parsedStats.completedTopics);
  }
}

function saveState() {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      isPro: state.isPro,
    }),
  );
  window.localStorage.setItem(
    STORAGE_STATS,
    JSON.stringify({
      totalCorrect: state.totalCorrect,
      streak: state.streak,
      completedTopics: Array.from(state.completedTopics),
    }),
  );
}

function setStudentSession(session) {
  if (!session || !session.email) {
    return;
  }

  const name = String(session.name || session.email.split("@")[0]).replace(/[._-]/g, " ");
  state.isStudentSignedIn = true;
  state.studentSession = {
    email: String(session.email).trim(),
    name,
  };
  if (session.token) {
    setStudentToken(session.token);
  }
  window.localStorage.setItem(
    STUDENT_SESSION_KEY,
    JSON.stringify(state.studentSession),
  );
  syncStudentAuthState();
  renderTopics();
  updateStats();
  setAppMessage("Welcome back. You can now start prep from preview or from the quiz module.", "ok");
}

function clearStudentSession() {
  state.isStudentSignedIn = false;
  state.studentSession = null;
  state.selectedPreviewTopicId = "";
  setStudentToken("");
  window.localStorage.removeItem(STUDENT_SESSION_KEY);
  studentPasswordInput.value = "";
  syncStudentAuthState();
  clearTopicPreview();
  renderTopics();
  setAppMessage("Student session ended.", "ok");
}

function syncStudentAuthState() {
  if (studentAuthSignedOut) {
    studentAuthSignedOut.classList.toggle("hidden", state.isStudentSignedIn);
  }
  if (studentAuthSignedIn) {
    studentAuthSignedIn.classList.toggle("hidden", !state.isStudentSignedIn);
    if (studentNameEl) {
      studentNameEl.textContent = state.studentSession?.name || "Student";
    }
  }
  if (studentSignOutBtn) {
    studentSignOutBtn.classList.toggle("hidden", !state.isStudentSignedIn);
  }
  if (studentAuthMessage) {
    studentAuthMessage.textContent = "";
    studentAuthMessage.className = "small-note";
  }

  if (!state.isStudentSignedIn) {
    startFromPreviewBtn?.setAttribute("disabled", "");
    markSelectedCompleteBtn?.setAttribute("disabled", "");
  }

  if (state.isStudentSignedIn && state.selectedPreviewTopicId) {
    syncPreviewActions();
  } else {
    startFromPreviewBtn?.setAttribute("disabled", "");
    markSelectedCompleteBtn?.setAttribute("disabled", "");
  }

  if (startQuizBtn) {
    startQuizBtn.disabled = !state.isStudentSignedIn;
  }
}

function setAuthMessage(text, type = "ok") {
  if (!studentAuthMessage) return;
  studentAuthMessage.textContent = text;
  studentAuthMessage.className = `small-note ${type === "error" ? "status-error" : "status-ok"}`;
}

function setAppMessage(text, type = "ok") {
  if (!appMessage) return;
  appMessage.textContent = text;
  appMessage.className = `small-note ${type === "error" ? "status-error" : "status-ok"}`;
}

async function authenticateStudent(email, password) {
  const payload = {
    email: email.trim(),
    password,
  };
  const response = await fetch(API_AUTH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Unable to authenticate.");
  }
  return data;
}

function hydrateStudentFromURL() {
  if (!prefillEmailParam || !studentEmailInput) return;
  const sourceEmail = decodeURIComponent(prefillEmailParam || "").trim();
  if (sourceEmail) {
    studentEmailInput.value = sourceEmail;
    if (getQueryParam("justSignedUp") === "1") {
      setAuthMessage(
        "Account created from preview. Enter your password to sign in and continue your prep.",
      );
      if (studentSignInBtn) studentSignInBtn.focus();
    }
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function topicIsFree(topic) {
  return topic.access === "free";
}

function topicIsAvailable(topic) {
  if (state.isFreeOnly) {
    return topicIsFree(topic);
  }
  return topicIsFree(topic) || state.isPro;
}

function topicMatchesAudience(topic) {
  const audiences = Array.isArray(topic.audiences) && topic.audiences.length
    ? topic.audiences
    : ["CA"];
  if (TRIAL_CANADA_ONLY) {
    return audiences.includes("CA");
  }
  const region = state.regionFilter || "all";
  if (region === "all") return true;
  return audiences.includes(region);
}

function getUsableTopics() {
  return state.topics.filter((topic) => topicIsAvailable(topic) && topicMatchesAudience(topic));
}

function getVisibleTopics() {
  return state.topics.filter(topicMatchesAudience);
}

function getTopicById(topicId) {
  return state.topics.find((topic) => topic.id === topicId);
}

function refreshMode() {
  const nowMode = state.isFreeOnly ? "Free (testing)" : state.isPro ? "Pro" : "Free";
  modeLabel.textContent = `Mode: ${nowMode}`;

  if (modeButton) {
    modeButton.textContent = `Switch to ${state.isPro ? "Free" : "Pro"} demo`;
    modeButton.classList.toggle("hidden", state.isFreeOnly);
  }

  if (planBadge) {
    planBadge.textContent = state.isPro ? planText.pro : planText.free;
    planBadge.classList.toggle("plan-chip-pro", !!state.isPro);
    planBadge.classList.toggle("plan-chip-free", !state.isPro);
  }

  if (unlockProBtn && state.isFreeOnly) {
    unlockProBtn.classList.add("hidden");
  }
}

function syncPreviewActions() {
  const selectedTopic = getTopicById(state.selectedPreviewTopicId);
  const canStart = Boolean(selectedTopic && state.isStudentSignedIn);
  startFromPreviewBtn.disabled = !canStart;
  if (markSelectedCompleteBtn) {
    markSelectedCompleteBtn.disabled = !canStart || !selectedTopic || !topicIsAvailable(selectedTopic);
  }
  if (selectedTopic && !topicIsAvailable(selectedTopic)) {
    setAppMessage("This previewed topic is locked in Free trial. Sign in as Pro when we launch it later.", "error");
  }
}

function topicCompletionLabel(topic) {
  if (!state.isStudentSignedIn) {
    return "Sign in to track";
  }
  if (state.completedTopics.has(topic.id)) {
    return "Completed ✓";
  }
  return "Mark complete";
}

function clearTopicPreview() {
  if (!topicPreviewShell) return;
  topicPreviewShell.innerHTML =
    '<p class="note-box">No topic selected yet. Click <strong>Preview</strong> on a module card, then sign in to start prep.</p>';
  state.selectedPreviewTopicId = "";
  syncPreviewActions();
}

function formatAudienceLabel(audiences) {
  const normalized = Array.isArray(audiences) ? audiences.map((entry) => String(entry || "").toUpperCase()) : ["CA"];
  if (normalized.includes("US") && normalized.includes("CA")) {
    return "US + Canada";
  }
  if (normalized.includes("US")) return "US only";
  if (normalized.includes("CA")) return "Canada only";
  return normalized.join(", ") || "Canada";
}

function renderStudentPreview(topic) {
  if (!topicPreviewShell) return;
  const title = escapeHtml(topic.title || "Untitled topic");
  const points = Array.isArray(topic.points) ? topic.points : [];
  const questions = Array.isArray(topic.qna) ? topic.qna : [];
  const free = topic.access === "free";
  const access = free ? "Free" : "Pro";

  const pointsMarkup = points.length
    ? `<ul class="preview-point-list">${points
        .map((point) => `<li>${escapeHtml(point)}</li>`)
        .join("")}</ul>`
    : "<p class=\"small-note\">No learning points yet.</p>";
  const questionMarkup = questions.length
    ? questions
        .slice(0, 2)
        .map(
          (question, index) =>
            `<article class="preview-question">
              <p class="preview-question-text"><strong>Sample Q${index + 1}.</strong> ${escapeHtml(question?.q || "")}</p>
            </article>`,
        )
        .join("")
    : "<p class=\"small-note\">No questions added yet.</p>";

  topicPreviewShell.innerHTML = `<article class="preview-topic-card">
    <header class="preview-topic-header">
      <div>
        <p class="preview-eyebrow">${access}</p>
        <h3 class="preview-topic-title">${title}</h3>
        <p class="small-note">Audience: ${formatAudienceLabel(topic.audiences)}</p>
      </div>
      <span class="status-pill status-live">${access} module</span>
    </header>
    <div class="preview-chip-row">
      <span class="preview-chip">Level: ${escapeHtml(topic.level || "core")}</span>
      <span class="preview-chip">${topic.points?.length || 0} learning points</span>
      <span class="preview-chip">${questions.length} practice questions</span>
    </div>
    <section class="preview-block">
      <h4>Learning objectives</h4>
      ${pointsMarkup}
    </section>
    <section class="preview-block">
      <h4>Preview question bank</h4>
      ${questionMarkup}
    </section>
  </article>`;
}

function selectPreviewTopic(topicId) {
  const topic = getTopicById(topicId);
  if (!topic) {
    setAppMessage("Selected topic is no longer available.", "error");
    return;
  }
  state.selectedPreviewTopicId = topic.id;
  renderStudentPreview(topic);
  syncPreviewActions();
  setAppMessage("Preview loaded. Sign in to start full prep or mark complete.", "ok");

  if (!state.isStudentSignedIn) {
    studentAuthMessage.textContent = "You can preview this module, then sign in to begin practice.";
    studentAuthMessage.className = "small-note";
  }
}

function getActiveAudienceLabel() {
  if (TRIAL_CANADA_ONLY) {
    return "Canada";
  }
  return state.regionFilter === "all" ? "All regions" : state.regionFilter;
}

function buildQuestionBank(topicFilter) {
  const usableTopics = getUsableTopics();
  if (topicFilter === "all") {
    return usableTopics.flatMap((topic) => topic.qna || []);
  }
  const selected = usableTopics.find((topic) => topic.id === topicFilter);
  if (!selected) return [];
  return selected.qna || [];
}

function renderTopics() {
  topicGrid.innerHTML = "";
  const visibleTopics = getVisibleTopics();
  quizTopicSelect.innerHTML = "<option value='all'>All available modules</option>";

  if (!visibleTopics.length) {
    topicGrid.innerHTML =
      '<div class="note-box">No topics found for this audience. Adjust your audience filter or add content in the admin panel.</div>';
    topicNotice.textContent = "No visible topics.";
    return;
  }

  visibleTopics.forEach((topic) => {
    const free = topicIsFree(topic);
    const locked = !topicIsAvailable(topic);
    const card = document.createElement("article");
    card.className = `topic-card ${locked ? "locked" : ""}`;
    const topicPoints = Array.isArray(topic.points) && topic.points.length
      ? topic.points
          .map((point) => `<li>${escapeHtml(point)}</li>`)
          .join("")
      : "<li>Points will be added by admin.</li>";

    card.innerHTML = `
      <h3 class="topic-title">${escapeHtml(topic.title || "Untitled topic")}</h3>
      <p>
        <span class="badge ${free ? "free" : "pro"}">${free ? "Free" : "Pro"}</span>
        <span>${topic.level === "core" ? "Core" : "Advanced"} module</span>
      </p>
      <ul class="topic-points">${topicPoints}</ul>
      <div class="topic-actions">
        <button class="btn btn-soft preview-topic" data-id="${topic.id}" type="button">Preview</button>
        <button class="btn mark-done" data-id="${topic.id}" ${locked ? "disabled" : ""} type="button">
          ${locked ? "Unlock in Pro" : topicCompletionLabel(topic)}
        </button>
      </div>
    `;

    topicGrid.appendChild(card);

    const option = document.createElement("option");
    option.value = topic.id;
    option.textContent = `${topic.title || "Untitled topic"}${locked ? " (Pro)" : ""}`;
    option.disabled = locked;
    quizTopicSelect.appendChild(option);
  });

  if (!quizTopicSelect.value || !Array.from(quizTopicSelect.options).some((opt) => opt.value === quizTopicSelect.value)) {
    quizTopicSelect.value = "all";
  }

  topicNotice.textContent = state.loadingError
    ? `Backend warning: ${state.loadingError}`
    : `Study material loaded from backend. Audience: ${getActiveAudienceLabel()}.`;

  if (!state.topics.length) {
    setAppMessage("No topics loaded yet. Add content in admin.");
  } else if (state.isFreeOnly) {
    setAppMessage("Free trial mode: Canada learners are seeing all available free modules only.");
  } else if (!state.isPro && getUsableTopics().length < visibleTopics.length) {
    setAppMessage("You are on Free. Unlock Pro to access every topic and question bank.");
  } else {
    setAppMessage("Tip: preview modules first, then sign in to begin live preparation.");
  }

  if (state.selectedPreviewTopicId) {
    syncPreviewActions();
  }
  if (!state.selectedPreviewTopicId && visibleTopics.length) {
    // keep one clean preview anchor for first topic card in view
    if (!topicPreviewShell?.querySelector(".preview-topic-card")) {
      clearTopicPreview();
    }
  }
}

function renderQuiz(questions) {
  quizArea.innerHTML = "";
  if (!questions.length) {
    quizArea.textContent = "No available questions in this topic for your plan.";
    quizActions.classList.add("hidden");
    return;
  }

  questions.forEach((question, index) => {
    const questionWrap = document.createElement("section");
    questionWrap.className = "question";
    const optionsMarkup = (question.o || [])
      .map(
        (choice, optionIndex) =>
          `<label><input type="radio" name="q-${index}" value="${optionIndex}" /> ${escapeHtml(choice)}</label><br/>`,
      )
      .join("");

    questionWrap.innerHTML = `
      <p><strong>Q${index + 1}.</strong> ${escapeHtml(question.q)}</p>
      ${optionsMarkup}
    `;
    quizArea.appendChild(questionWrap);
  });

  state.currentQuiz = questions;
  state.selectedAnswers = {};
  quizActions.classList.remove("hidden");
  quizResult.textContent = "";
}

function gradeQuiz() {
  if (!state.currentQuiz.length) return;
  let correct = 0;
  state.currentQuiz.forEach((question, index) => {
    if (state.selectedAnswers[index] === question.a) {
      correct += 1;
    }
  });
  const score = Math.round((correct / state.currentQuiz.length) * 100);
  state.totalCorrect += correct;
  state.streak = correct === state.currentQuiz.length ? state.streak + 1 : 0;
  const statusClass = score >= 70 ? "correct" : "incorrect";
  quizResult.className = `result-text ${statusClass}`;
  quizResult.textContent = `You scored ${score}% (${correct}/${state.currentQuiz.length})`;
  updateStats();
  saveState();
}

function updateStats() {
  completedCountEl.textContent = String(state.completedTopics.size);
  correctCountEl.textContent = String(state.totalCorrect);
  streakCountEl.textContent = String(state.streak);
}

function updateCompletion(topicId) {
  const topic = state.topics.find((item) => item.id === topicId);
  if (!topic || !topicIsAvailable(topic)) return;
  if (!state.isStudentSignedIn) {
    setAuthMessage("Sign in to record completion.", "error");
    return;
  }
  state.completedTopics.add(topicId);
  saveState();
  renderTopics();
  updateStats();
}

function collectBackendTopics() {
  return fetch(API_URL)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      const topics = Array.isArray(data.topics) ? data.topics : [];
      state.topics = topics;
      state.loadingError = "";
      return topics;
    })
    .catch(() => {
      state.topics = fallbackTopics;
      state.loadingError = "Could not reach backend, using local fallback study material.";
      return fallbackTopics;
    });
}

if (!FREE_ONLY) {
  modeButton.addEventListener("click", () => {
    state.isPro = !state.isPro;
    refreshMode();
    renderTopics();
  });
}

studentSignInBtn?.addEventListener("click", () => {
  const email = studentEmailInput.value.trim();
  const password = studentPasswordInput.value;

  if (!email || !password) {
    setAuthMessage("Enter both email and password to continue.", "error");
    return;
  }

  if (password.length < 6) {
    setAuthMessage("Please use a stronger password (at least 6 characters).", "error");
    return;
  }

  const nameGuess = email.split("@")[0].replace(/[._-]/g, " ");
  setAuthMessage("Signing in...", "ok");
  authenticateStudent(email, password)
    .then((payload) => {
      const student = payload.student || { email, name: nameGuess };
      setStudentSession({
        email: student.email,
        name: student.name || nameGuess,
        token: payload.token,
      });
      studentPasswordInput.value = "";
      setAuthMessage("Welcome back. Session is now live.", "ok");
    })
    .catch((error) => {
      setAuthMessage(error.message || "Sign-in failed.", "error");
    });
});

studentSignOutBtn?.addEventListener("click", () => {
  clearStudentSession();
});

if (regionFilterSelect) {
  regionFilterSelect.addEventListener("change", () => {
    state.regionFilter = regionFilterSelect.value || "all";
    renderTopics();
    if (state.selectedPreviewTopicId && !getTopicById(state.selectedPreviewTopicId)) {
      clearTopicPreview();
    }
  });
}

topicGrid.addEventListener("click", (event) => {
  const previewButton = event.target.closest(".preview-topic");
  const markDoneButton = event.target.closest(".mark-done");
  if (previewButton) {
    const topicId = previewButton.dataset.id;
    if (topicId) {
      selectPreviewTopic(topicId);
    }
    return;
  }
  if (!markDoneButton) return;

  const topicId = markDoneButton.dataset.id;
  if (!state.isStudentSignedIn) {
    setAuthMessage("Please sign in to track completion.", "error");
    return;
  }
  if (markDoneButton.disabled) {
    setAppMessage("This topic is locked in Free trial.", "error");
    return;
  }
  updateCompletion(topicId);
  setAppMessage("Progress saved. Nice work!", "ok");
});

function startQuizFor(topicIdFilter) {
  if (!state.isStudentSignedIn) {
    setAuthMessage("Sign in to start full prep and save progress.", "error");
    return;
  }
  const questionBank = buildQuestionBank(topicIdFilter);
  const randomized = [...questionBank].sort(() => Math.random() - 0.5);
  const quizQuestions = randomized.slice(0, Math.min(5, randomized.length));
  renderQuiz(quizQuestions);
}

startQuizBtn.addEventListener("click", () => {
  const selected = quizTopicSelect.value;
  const topicBank = buildQuestionBank(selected);
  if (!topicBank.length) {
    setAppMessage(
      state.isStudentSignedIn
        ? "No unlocked questions for this topic. Add questions in admin."
        : "Sign in to access live quiz mode.",
      "error",
    );
    return;
  }
  startQuizFor(selected);
});

setQuizTopicBtn?.addEventListener("click", () => {
  if (!state.selectedPreviewTopicId) {
    setAuthMessage("Preview a topic first before selecting for quiz.", "error");
    return;
  }
  const selected = getTopicById(state.selectedPreviewTopicId);
  if (!selected) {
    setAuthMessage("Previewed topic is not available anymore.", "error");
    return;
  }
  if (!topicIsAvailable(selected)) {
    setAuthMessage("That module is not available in Free trial.", "error");
    return;
  }
  quizTopicSelect.value = selected.id;
  setAuthMessage(`Practice topic set: ${selected.title}`, "ok");
});

startFromPreviewBtn?.addEventListener("click", () => {
  if (!state.selectedPreviewTopicId) {
    setAuthMessage("Select a topic from the module cards first.", "error");
    return;
  }
  const topic = getTopicById(state.selectedPreviewTopicId);
  if (!topic) {
    setAuthMessage("Previewed topic is no longer available.", "error");
    return;
  }
  if (!topicIsAvailable(topic)) {
    setAuthMessage("Unlock Pro to start this topic.", "error");
    return;
  }
  if (!state.isStudentSignedIn) {
    setAuthMessage("Sign in to start from preview.", "error");
    return;
  }
  quizTopicSelect.value = topic.id;
  startQuizFor(topic.id);
  quizArea.scrollIntoView({ behavior: "smooth", block: "start" });
});

markSelectedCompleteBtn?.addEventListener("click", () => {
  if (!state.selectedPreviewTopicId) {
    setAuthMessage("Select a topic from the module cards first.", "error");
    return;
  }
  if (!state.isStudentSignedIn) {
    setAuthMessage("Sign in to track completion.", "error");
    return;
  }
  updateCompletion(state.selectedPreviewTopicId);
});

quizArea.addEventListener("change", (event) => {
  if (!event.target.matches("input[type='radio']")) return;
  const [, questionIndex] = event.target.name.split("-");
  state.selectedAnswers[Number(questionIndex)] = Number(event.target.value);
});

submitQuizBtn.addEventListener("click", () => {
  if (!state.isStudentSignedIn) {
    setAuthMessage("Sign in required to submit prep sessions.", "error");
    return;
  }
  gradeQuiz();
});

retakeQuizBtn.addEventListener("click", () => {
  state.currentQuiz = [];
  state.selectedAnswers = {};
  quizArea.innerHTML = "";
  quizActions.classList.add("hidden");
  quizResult.textContent = "";
});

if (!FREE_ONLY) {
  unlockProBtn.addEventListener("click", () => {
    state.isPro = true;
    refreshMode();
    renderTopics();
    setAppMessage("Pro mode enabled in this demo. Full payment flow is still pending.");
  });
}

async function initializeApp() {
  loadState();
  syncStudentAuthState();
  hydrateStudentFromURL();
  refreshMode();
  bootstrapWorkspaceTabListeners();
  initializeWorkspaceTabFromHash();
  repositionWorkspaceIndicator();
  window.addEventListener("hashchange", initializeWorkspaceTabFromHash);
  window.addEventListener("resize", repositionWorkspaceIndicator);
  await collectBackendTopics();
  if (!TRIAL_CANADA_ONLY) {
    regionFilterSelect.value = state.regionFilter || "all";
  }
  clearTopicPreview();
  renderTopics();
  updateStats();
  if (state.studentSession) {
    setAppMessage("You are signed in. Continue your prep session.");
  }

  if (state.studentSession?.token) {
    fetch("/api/student/me", {
      headers: {
        "x-student-token": state.studentSession.token,
      },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("invalid-token");
        const payload = await response.json();
        if (payload?.user?.email) {
          setStudentSession(payload.user);
          return;
        }
        throw new Error("invalid-token");
      })
      .catch(() => {
        clearStudentSession();
      });
  }
}

initializeApp();
