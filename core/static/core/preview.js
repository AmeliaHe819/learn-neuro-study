const leadForm = document.getElementById("studentLeadForm");
const leadName = document.getElementById("leadName");
const leadSchool = document.getElementById("leadSchool");
const leadRegion = document.getElementById("leadRegion");
const leadEmail = document.getElementById("leadEmail");
const leadPassword = document.getElementById("leadPassword");
const leadGoal = document.getElementById("leadGoal");
const leadConsent = document.getElementById("leadMarketingConsent");
const leadMessage = document.getElementById("leadMessage");
const leadSubmit = document.getElementById("leadSubmit");
const leadCaptureOnly = document.getElementById("leadCaptureOnly");

const STORAGE_PREVIEW_EMAIL = "learn-neuro-preview-email";

function setLeadMessage(text, isError = false) {
  if (!leadMessage) return;
  leadMessage.textContent = text;
  leadMessage.className = `small-note ${isError ? "status-error" : "status-ok"}`;
}

function buildPayload() {
  return {
    name: leadName.value.trim(),
    school: leadSchool.value.trim(),
    region: leadRegion.value || "CA",
    email: leadEmail.value.trim().toLowerCase(),
    password: leadPassword.value,
    goal: leadGoal.value.trim(),
    consentMarketing: leadConsent.checked,
    source: "preview",
  };
}

function getSignupErrorMessage(error) {
  const message = String(error?.message || "").toLowerCase();
  if (message.includes("already exists")) {
    return "Account exists. Please sign in from the student portal.";
  }
  if (message.includes("required")) {
    return "Please check required fields and try again.";
  }
  return error.message || "Unable to complete this action.";
}

function redirectToStudentPortal(email) {
  const safeEmail = encodeURIComponent(email || "");
  window.location.href = `/student?email=${safeEmail}&justSignedUp=1#studentAuthCard`;
}

async function captureOnly() {
  const payload = buildPayload();
  if (!payload.email) {
    setLeadMessage("Email is required to capture a lead.", true);
    return;
  }
  leadCaptureOnly.disabled = true;
  leadSubmit.disabled = true;

  try {
    const response = await fetch("/api/preview/lead", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Could not capture lead.");
    }
    window.localStorage.setItem(STORAGE_PREVIEW_EMAIL, payload.email);
    setLeadMessage("Thanks — we captured your email. Use it to sign in for the full student workspace.");
  } catch (error) {
    setLeadMessage(error.message || "Lead capture failed.", true);
  } finally {
    leadCaptureOnly.disabled = false;
    leadSubmit.disabled = false;
  }
}

async function createAccount(event) {
  event?.preventDefault();
  const payload = buildPayload();

  if (!payload.name || !payload.email || !payload.password || payload.password.length < 6) {
    setLeadMessage("Name, email and password (min 6 chars) are required.", true);
    return;
  }

  leadSubmit.disabled = true;
  leadCaptureOnly.disabled = true;
  setLeadMessage("Creating your account...");

  try {
    const response = await fetch("/api/student/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Could not create account.");
    }

    if (data.token) {
      window.localStorage.setItem("learn-neuro-student-session", JSON.stringify({
        email: data.student?.email || payload.email,
        name: data.student?.name || payload.name,
        token: data.token,
      }));
    }
    window.localStorage.setItem("learn-neuro-student-token", data.token || "");
    window.localStorage.setItem(STORAGE_PREVIEW_EMAIL, payload.email);
    setLeadMessage("Account created. Entering your student workspace...");
    redirectToStudentPortal(payload.email);
  } catch (error) {
    setLeadMessage(getSignupErrorMessage(error), true);
  } finally {
    leadSubmit.disabled = false;
    leadCaptureOnly.disabled = false;
  }
}

leadCaptureOnly?.addEventListener("click", captureOnly);
leadForm?.addEventListener("submit", createAccount);
