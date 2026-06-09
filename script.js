const unlockButton = document.querySelector(".unlock-button");
const lockScreen = document.querySelector(".lock-screen");
const header = document.querySelector(".header");
const menuButton = document.querySelector(".menu-button");
const countdown = document.querySelector(".countdown");
const rsvpForm = document.querySelector("#rsvp-form");
const formStatus = document.querySelector("#form-status");
const submissionScreen = document.querySelector("#submission-screen");
const rsvpComplete = document.querySelector("#rsvp-complete");
const repeatFormButton = document.querySelector("#repeat-form-button");
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwGFUyP8Z-qd68Pr8KXg0MXyQdmkgcFJ7s8eW8NkcDAKHyHSXnO6dT5pc0KTd_WOxHD/exec";
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let isUnlocking = false;
let revealObserver;
let countdownTimer;
let rsvpSubmitted = false;

function unlockInvite() {
  if (isUnlocking) {
    return;
  }

  isUnlocking = true;
  lockScreen?.classList.add("is-unlocking");

  if (reduceMotion) {
    finishUnlock({ revealNow: true });
    return;
  }

  window.setTimeout(() => {
    finishUnlock({ revealNow: false });
    requestAnimationFrame(() => {
      document.body.classList.add("video-visible");
    });
  }, 920);

  window.setTimeout(() => {
    document.body.classList.add("content-visible");
    revealVisibleElements();
  }, 2350);
}

function finishUnlock({ revealNow = true } = {}) {
  document.body.classList.remove("locked");
  document.body.classList.add("unlocked");
  lockScreen?.setAttribute("hidden", "");
  window.scrollTo({ top: 0, left: 0 });

  if (revealNow) {
    document.body.classList.add("video-visible", "content-visible");
    revealVisibleElements();
  }
}

function setupMenu() {
  menuButton?.addEventListener("click", () => {
    const isOpen = header?.classList.toggle("nav-open") ?? false;
    document.body.classList.toggle("nav-open", isOpen);
    menuButton.setAttribute("aria-expanded", String(isOpen));
  });

  document.querySelectorAll(".header-nav a").forEach((link) => {
    link.addEventListener("click", () => {
      header?.classList.remove("nav-open");
      document.body.classList.remove("nav-open");
      menuButton?.setAttribute("aria-expanded", "false");
    });
  });
}

function setCountdownValue(selector, value) {
  const element = document.querySelector(selector);

  if (element) {
    element.textContent = String(value).padStart(2, "0");
  }
}

function updateCountdown() {
  if (!countdown) {
    return;
  }

  const deadline = new Date(countdown.dataset.deadline).getTime();
  const distance = Math.max(deadline - Date.now(), 0);
  const secondsTotal = Math.floor(distance / 1000);
  const days = Math.floor(secondsTotal / 86400);
  const hours = Math.floor((secondsTotal % 86400) / 3600);
  const minutes = Math.floor((secondsTotal % 3600) / 60);
  const seconds = secondsTotal % 60;

  setCountdownValue("[data-countdown-days]", days);
  setCountdownValue("[data-countdown-hours]", hours);
  setCountdownValue("[data-countdown-minutes]", minutes);
  setCountdownValue("[data-countdown-seconds]", seconds);

  if (distance === 0 && countdownTimer) {
    window.clearInterval(countdownTimer);
  }
}

function setupCountdown() {
  updateCountdown();
  countdownTimer = window.setInterval(updateCountdown, 1000);
}

function setFormStatus(message, type = "") {
  if (!formStatus) {
    return;
  }

  formStatus.textContent = message;
  formStatus.dataset.status = type;
}

function wait(ms) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function setFormDisabled(isDisabled) {
  rsvpForm?.querySelectorAll("input, select, textarea, button").forEach((element) => {
    element.disabled = isDisabled;
  });
}

function setSubmissionScreen(state, kicker, message) {
  if (!submissionScreen) {
    return;
  }

  submissionScreen.hidden = false;
  submissionScreen.classList.remove("is-loading", "is-success", "is-error");
  submissionScreen.classList.add(`is-${state}`);
  document.body.classList.add("submission-lock");

  const kickerElement = submissionScreen.querySelector("[data-submission-kicker]");
  const messageElement = submissionScreen.querySelector("[data-submission-message]");

  if (kickerElement) {
    kickerElement.textContent = kicker;
  }

  if (messageElement) {
    messageElement.textContent = message;
  }
}

function hideSubmissionScreen() {
  if (!submissionScreen) {
    return;
  }

  submissionScreen.hidden = true;
  submissionScreen.classList.remove("is-loading", "is-success", "is-error");
  document.body.classList.remove("submission-lock");
}

function setupRsvpForm() {
  if (!rsvpForm) {
    return;
  }

  rsvpForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (rsvpSubmitted) {
      return;
    }

    const formData = new FormData(rsvpForm);
    const params = new URLSearchParams();

    params.set("name", String(formData.get("name") || "").trim());
    params.set("presence", String(formData.get("presence") || ""));
    params.set("drinks", "");
    params.set("comment", String(formData.get("comment") || "").trim());

    setFormStatus("", "");
    rsvpForm.classList.add("is-sent-away");
    rsvpForm.setAttribute("aria-hidden", "true");
    setFormDisabled(true);
    await wait(360);
    rsvpForm.hidden = true;
    setSubmissionScreen("loading", "Отправляем ответ", "Минутку...");

    try {
      if (GOOGLE_SCRIPT_URL.includes("ВСТАВИТЬ_ССЫЛКУ")) {
        throw new Error("Google Apps Script URL is not configured");
      }

      await Promise.all([
        fetch(GOOGLE_SCRIPT_URL, {
          method: "POST",
          mode: "no-cors",
          body: params
        }),
        wait(1200)
      ]);

      rsvpSubmitted = true;
      rsvpForm.reset();
      setSubmissionScreen("success", "Все отправлено!", "Спасибо за ваш ответ");
      await wait(2200);
      hideSubmissionScreen();
      rsvpComplete?.removeAttribute("hidden");
    } catch (error) {
      setSubmissionScreen("error", "Ошибка отправки", "Попробуйте еще раз");
      await wait(1800);
      hideSubmissionScreen();
      rsvpForm.hidden = false;
      rsvpForm.classList.remove("is-sent-away");
      rsvpForm.removeAttribute("aria-hidden");
      setFormDisabled(false);
      setFormStatus("Ошибка отправки. Попробуйте еще раз", "error");
    }
  });

  repeatFormButton?.addEventListener("click", () => {
    rsvpSubmitted = false;
    rsvpComplete?.setAttribute("hidden", "");
    rsvpForm.hidden = false;
    rsvpForm.classList.remove("is-sent-away");
    rsvpForm.removeAttribute("aria-hidden");
    rsvpForm.reset();
    setFormDisabled(false);
    setFormStatus("", "");
    rsvpForm.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    rsvpForm.querySelector('input[name="name"]')?.focus({ preventScroll: true });
  });
}

function setupScrollReveal() {
  const selectors = [
    ".hero-names-image",
    ".countdown",
    ".invite-copy h2",
    ".invite-copy p",
    ".invite-copy .ornament-divider",
    ".calendar-section h2",
    ".calendar",
    ".timeline",
    ".event",
    ".place .ornament-divider",
    ".place h2",
    ".place .venue",
    ".place p:not(.venue)",
    ".outline-link",
    ".place-image",
    ".dress-code .ornament-divider",
    ".dress-code h2",
    ".dress-code p",
    ".dress-code-image",
    ".details .ornament-divider",
    ".details h2",
    ".details p",
    ".phone-link",
    ".rsvp .ornament-divider",
    ".rsvp h2",
    ".rsvp p",
    ".rsvp-form",
    ".form-button",
    ".final-mark",
    ".final p"
  ];
  const elements = [...new Set(document.querySelectorAll(selectors.join(",")))];

  if (reduceMotion) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    rootMargin: "0px 0px -8% 0px",
    threshold: 0.1
  });

  elements.forEach((element, index) => {
    element.classList.add("reveal");
    element.style.setProperty("--reveal-delay", `${Math.min((index % 4) * 70, 210)}ms`);
    revealObserver.observe(element);
  });
}

function revealVisibleElements() {
  if (reduceMotion) {
    return;
  }

  requestAnimationFrame(() => {
    document.querySelectorAll(".reveal").forEach((element) => {
      const rect = element.getBoundingClientRect();
      const isVisible = rect.top < window.innerHeight * 0.92 && rect.bottom > 0;

      if (isVisible) {
        element.classList.add("is-visible");
        revealObserver?.unobserve(element);
      }
    });
  });
}

unlockButton?.addEventListener("click", unlockInvite);
setupMenu();
setupCountdown();
setupRsvpForm();
setupScrollReveal();
