(() => {
  "use strict";

  const phoneDisplay = "(573) 910-3606";
  const formEndpoint = "https://formsubmit.co/ajax/dyerg005@gmail.com";
  const steps = [
    "Tell us about the vehicle",
    "What kind of help are you looking for?",
    "Describe its condition and scheduling needs",
    "How should G.D. Detailing reach you?",
  ];
  const serviceQueryMap = {
    interior: "Interior detailing",
    exterior: "Exterior detailing",
    complete: "Interior + exterior detailing",
  };

  const cleanValue = (value) => value.replace(/[<>]/g, "").trim();

  function initializeNavigation() {
    const button = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".primary-nav");
    if (!button || !nav) return;

    const setOpen = (open) => {
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
      nav.classList.toggle("is-open", open);
      document.body.classList.toggle("menu-open", open);
    };

    button.addEventListener("click", () => {
      setOpen(button.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        button.focus();
      }
    });
    window.addEventListener("resize", () => {
      if (window.matchMedia("(min-width: 860px)").matches) setOpen(false);
    });
  }

  function initializeMotion() {
    const elements = [...document.querySelectorAll("[data-reveal]")];
    document.documentElement.classList.add("motion-ready");

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    elements.forEach((element) => observer.observe(element));
  }

  function initializeQuoteForm(form) {
    const panels = [...form.querySelectorAll("[data-form-step]")];
    const progress = [...form.querySelectorAll("[data-progress-step]")];
    const heading = form.querySelector("[data-form-heading]");
    const count = form.querySelector("[data-step-count]");
    const backButton = form.querySelector("[data-form-back]");
    const nextButton = form.querySelector("[data-form-next]");
    const submitButton = form.querySelector('[type="submit"]');
    const status = form.querySelector(".form-status");
    let currentStep = 0;

    const preferredDate = form.elements.preferredDate;
    if (preferredDate) preferredDate.min = new Date().toISOString().slice(0, 10);

    const queryService = new URLSearchParams(window.location.search).get("service");
    if (queryService && serviceQueryMap[queryService] && form.elements.requestedService) {
      form.elements.requestedService.value = serviceQueryMap[queryService];
    }

    function clearError(field) {
      if (!field || !field.name) return;
      field.removeAttribute("aria-invalid");
      const error = form.querySelector(`[data-error-for="${field.name}"]`);
      if (error) {
        error.textContent = "";
        error.hidden = true;
      }
    }

    function setError(name, message) {
      const field = form.elements[name];
      if (!field) return;
      field.setAttribute("aria-invalid", "true");
      const error = form.querySelector(`[data-error-for="${name}"]`);
      if (error) {
        error.textContent = message;
        error.hidden = false;
        field.setAttribute("aria-describedby", error.id);
      }
    }

    function clearStepErrors(step) {
      panels[step].querySelectorAll("input, select, textarea").forEach(clearError);
    }

    function validateStep(step) {
      clearStepErrors(step);
      const value = (name) => cleanValue(form.elements[name]?.value || "");
      const errors = {};

      if (step === 0) {
        if (!/^\d{4}$/.test(value("vehicleYear"))) errors.vehicleYear = "Enter a 4-digit vehicle year.";
        if (!value("vehicleMake")) errors.vehicleMake = "Enter the vehicle make.";
        if (!value("vehicleModel")) errors.vehicleModel = "Enter the vehicle model.";
        if (!value("vehicleType")) errors.vehicleType = "Choose a vehicle type.";
        if (!/^\d{5}$/.test(value("zipCode"))) errors.zipCode = "Enter a 5-digit ZIP code.";
      }
      if (step === 1) {
        if (!value("requestedService")) errors.requestedService = "Choose a service request.";
        if (!value("interiorCondition")) errors.interiorCondition = "Choose an interior condition.";
        if (!value("exteriorCondition")) errors.exteriorCondition = "Choose an exterior condition.";
      }
      if (step === 2) {
        if (!value("petHair")) errors.petHair = "Choose a pet-hair option.";
        if (!value("stainsOdors")) errors.stainsOdors = "Choose a stains or odors option.";
        if (!value("serviceLocation")) errors.serviceLocation = "Choose a service-location preference.";
      }
      if (step === 3) {
        if (value("name").length < 2) errors.name = "Enter your name.";
        if (!/^[0-9+().\-\s]{7,20}$/.test(value("phone"))) errors.phone = "Enter a valid phone number.";
        if (value("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value("email"))) {
          errors.email = "Enter a valid email address.";
        }
        if (value("preferredContact") === "Email" && !value("email")) {
          errors.email = "Email is required when it is your preferred contact method.";
        }
      }

      Object.entries(errors).forEach(([name, message]) => setError(name, message));
      const firstInvalid = panels[step].querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      return Object.keys(errors).length === 0;
    }

    function showStep(step, shouldFocus = true) {
      currentStep = Math.max(0, Math.min(step, panels.length - 1));
      panels.forEach((panel, index) => {
        panel.hidden = index !== currentStep;
      });
      progress.forEach((item, index) => {
        item.classList.toggle("is-current", index === currentStep);
        item.classList.toggle("is-complete", index < currentStep);
        if (index === currentStep) item.setAttribute("aria-current", "step");
        else item.removeAttribute("aria-current");
      });
      count.textContent = `Step ${currentStep + 1} of ${panels.length}`;
      heading.textContent = steps[currentStep];
      backButton.hidden = currentStep === 0;
      nextButton.hidden = currentStep === panels.length - 1;
      submitButton.hidden = currentStep !== panels.length - 1;
      if (shouldFocus) heading.focus();
    }

    form.addEventListener("input", (event) => clearError(event.target));
    form.addEventListener("change", (event) => clearError(event.target));
    nextButton.addEventListener("click", () => {
      if (validateStep(currentStep)) showStep(currentStep + 1);
    });
    backButton.addEventListener("click", () => showStep(currentStep - 1));

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!validateStep(3)) return;

      submitButton.disabled = true;
      submitButton.textContent = "Sending…";
      status.className = "form-status";
      status.textContent = "Checking your request…";

      const payload = {};
      new FormData(form).forEach((rawValue, key) => {
        if (key !== "website") payload[key] = cleanValue(String(rawValue));
      });
      payload._subject = `Quote request — ${payload.vehicleYear} ${payload.vehicleMake} ${payload.vehicleModel}`;
      payload._template = "table";
      payload._honey = cleanValue(form.elements.website?.value || "");

      try {
        const response = await fetch(formEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
        const result = await response.json();
        if (!response.ok || result.success === false || result.success === "false") {
          throw new Error(result.message || `Online requests are unavailable. Call ${phoneDisplay}.`);
        }
        status.className = "form-status form-status-success";
        status.textContent =
          "Your request was accepted for email delivery. G.D. Detailing will follow up using your preferred contact method.";
      } catch (error) {
        status.className = "form-status form-status-error";
        const message =
          error instanceof Error && error.message
            ? error.message
            : `Online requests are unavailable. Call ${phoneDisplay}.`;
        status.textContent = `${message} `;
        const callLink = document.createElement("a");
        callLink.href = "tel:+15739103606";
        callLink.textContent = `Call ${phoneDisplay}`;
        status.append(callLink, ".");
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Send quote request";
      }
    });

    showStep(0, false);
  }

  document.querySelectorAll("[data-current-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });
  initializeNavigation();
  initializeMotion();
  document.querySelectorAll(".quote-form").forEach(initializeQuoteForm);
})();
