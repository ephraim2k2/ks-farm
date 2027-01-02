import { useEffect, useRef, useState } from "react";
import { INTEREST_OPTIONS } from "../data/farmData";

export default function ContactForm({ selectedInterest, onInterestChange, onMessageSaved, onOpenDashboard }) {
  const formRef = useRef(null);
  const announcerRef = useRef(null);
  const flaggedRef = useRef(new WeakSet());
  const announcedRef = useRef(new WeakSet());
  const timerRef = useRef(null);
  const announcedFieldRef = useRef(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState(null); // { ok: boolean, text: string, waUrl: string }

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    const supportsUserInvalid = CSS.supports("selector(:user-invalid)");

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      copy
        .querySelectorAll('[role="img"][aria-label]')
        .forEach((n) => n.replaceWith(`${n.getAttribute("aria-label")}: `));
      return copy.textContent.replace(/\s+/g, " ").trim();
    };

    const announceError = (el) => {
      const error = document.getElementById(el.dataset.error);
      const announcer = announcerRef.current;
      if (!error || !announcer) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : "";
      clearTimeout(timerRef.current);
      announcer.textContent = "";
      announcedFieldRef.current = el;
      timerRef.current = setTimeout(() => {
        announcer.textContent = label + spokenText(error);
      }, 500);
    };

    const syncAria = (el, announce = false) => {
      if (!el.matches?.("input, select, textarea")) return;
      const invalid = supportsUserInvalid
        ? el.matches(":user-invalid")
        : el.classList.contains("user-invalid-fallback");

      if (invalid) {
        if (announce && !announcedRef.current.has(el)) {
          announceError(el);
          announcedRef.current.add(el);
        }
        el.setAttribute("aria-invalid", "true");
        linkError(el, true);
        flaggedRef.current.add(el);
      } else if (flaggedRef.current.has(el) || el.getAttribute("aria-invalid") !== "true") {
        el.setAttribute("aria-invalid", "false");
        linkError(el, false);
        flaggedRef.current.delete(el);
        announcedRef.current.delete(el);
        if (announcedFieldRef.current === el && announcerRef.current) {
          clearTimeout(timerRef.current);
          announcerRef.current.textContent = "";
        }
      }
    };

    form.querySelectorAll("input, select, textarea").forEach((el) => syncAria(el));

    const handleBlur = (e) => {
      if (!supportsUserInvalid && e.target.checkValidity && e.target.value !== "") {
        e.target.classList.toggle("user-invalid-fallback", !e.target.validity.valid);
      }
      syncAria(e.target, true);
    };

    const handleInput = (e) => {
      if (!supportsUserInvalid && e.target.classList.contains("user-invalid-fallback")) {
        e.target.classList.toggle("user-invalid-fallback", !e.target.validity.valid);
      }
      if (e.target.hasAttribute("aria-invalid")) syncAria(e.target);
    };

    const handleChange = (e) => {
      if (e.target.name === "interest") {
        form.querySelectorAll('input[name="interest"]').forEach((r) => {
          r.classList.remove("user-invalid-fallback");
          syncAria(r);
        });
      } else {
        syncAria(e.target, true);
      }
    };

    const handleInvalid = (e) => {
      if (!supportsUserInvalid) {
        e.target.classList.add("user-invalid-fallback");
      }
      announcedRef.current.add(e.target);
      syncAria(e.target);
    };

    form.addEventListener("blur", handleBlur, true);
    form.addEventListener("input", handleInput);
    form.addEventListener("change", handleChange, true);
    form.addEventListener("invalid", handleInvalid, true);

    return () => {
      clearTimeout(timerRef.current);
      form.removeEventListener("blur", handleBlur, true);
      form.removeEventListener("input", handleInput);
      form.removeEventListener("change", handleChange, true);
      form.removeEventListener("invalid", handleInvalid, true);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = formRef.current;
    if (!form || isSubmitting) return;

    if (!form.checkValidity()) {
      const firstInvalid = form.querySelector(":invalid");
      firstInvalid?.focus();
      return;
    }

    const data = new FormData(form);
    const name = data.get("full_name");
    const phone = data.get("phone_number");
    const interest = data.get("interest");
    const message = data.get("message");

    const waText = encodeURIComponent(
      `Hello K's Farm,\nName: ${name}\nPhone: ${phone}\nInterest: ${interest}\nMessage: ${message}`
    );
    const waUrl = `https://wa.me/2349015423056?text=${waText}`;
    const mailSubject = encodeURIComponent(`New K's Farm Enquiry — ${interest}`);
    const mailUrl = `mailto:Khalitos250@gmail.com?subject=${mailSubject}&body=${waText}`;

    // Save locally to the Messages Dashboard
    onMessageSaved?.({
      id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      name: String(name),
      phone: String(phone),
      interest: String(interest),
      message: String(message),
      status: "new",
      createdAt: new Date().toISOString()
    });

    setIsSubmitting(true);
    setSubmitState(null);

    try {
      const response = await fetch("https://formsubmit.co/ajax/Khalitos250@gmail.com", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          _subject: `New K's Farm Enquiry — ${interest}`,
          _template: "table",
          _honey: data.get("_honey") || "",
          full_name: name,
          phone_number: phone,
          interest,
          message
        })
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success === "false" || result.success === false) {
        throw new Error(result.message || "Submission failed");
      }

      setSubmitState({
        ok: true,
        text: `Thank you, ${name}. Your enquiry has been saved and sent to K's Farm.`,
        waUrl,
        mailUrl
      });
    } catch {
      setSubmitState({
        ok: false,
        text: `Thank you, ${name}. Your enquiry is saved in the dashboard — you can also send it directly:`,
        waUrl,
        mailUrl
      });
    } finally {
      form.reset();
      onInterestChange?.("");
      setTimeout(() => {
        [...form.elements].forEach((el) => {
          el.classList.remove("user-invalid-fallback");
          if (el.matches?.("input, select, textarea")) {
            el.setAttribute("aria-invalid", "false");
          }
        });
      });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="contact-form-card reveal">
      <div ref={announcerRef} aria-live="polite" className="visually-hidden" />
      <form
        ref={formRef}
        id="contact-form"
        action="https://formsubmit.co/Khalitos250@gmail.com"
        method="POST"
        aria-labelledby="contact-heading"
        noValidate
        onSubmit={handleSubmit}
      >
        <input type="hidden" name="_subject" value="New K's Farm Enquiry" />
        <input type="hidden" name="_template" value="table" />
        <input
          type="text"
          name="_honey"
          className="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="off"
        />
        <div className="field">
          <label htmlFor="full-name">
            Full Name <span className="req" aria-hidden="true">*</span>
          </label>
          <input
            type="text"
            id="full-name"
            name="full_name"
            autoComplete="name"
            required
            minLength={2}
            data-error="full-name-error"
            enterKeyHint="next"
          />
          <div id="full-name-error" className="error-msg">
            <span role="img" aria-label="Error">!</span> Please enter your full name (at least 2 characters).
          </div>
        </div>

        <div className="field">
          <label htmlFor="phone-number">
            Phone Number <span className="req" aria-hidden="true">*</span>
          </label>
          <span id="phone-hint" className="hint">
            Include country or area code if messaging from abroad.
          </span>
          <input
            type="tel"
            id="phone-number"
            name="phone_number"
            autoComplete="tel"
            inputMode="tel"
            required
            minLength={7}
            aria-describedby="phone-hint"
            data-error="phone-error"
            enterKeyHint="next"
          />
          <div id="phone-error" className="error-msg">
            <span role="img" aria-label="Error">!</span> Please enter a valid phone number (at least 7 digits).
          </div>
        </div>

        <fieldset className="field-group">
          <legend>
            What are you interested in? <span className="req" aria-hidden="true">*</span>
          </legend>
          <div className="radio-grid">
            {INTEREST_OPTIONS.map((option, idx) => {
              const id = `int-${idx}`;
              return (
                <div className="radio-option" key={option}>
                  <input
                    type="radio"
                    id={id}
                    name="interest"
                    value={option}
                    required={idx === 0}
                    checked={selectedInterest === option}
                    onChange={(e) => onInterestChange?.(e.target.value)}
                    data-error={idx === 0 ? "interest-error" : undefined}
                  />
                  <label htmlFor={id}>{option}</label>
                </div>
              );
            })}
          </div>
          <div id="interest-error" className="error-msg">
            <span role="img" aria-label="Error">!</span> Please select what you are interested in.
          </div>
        </fieldset>

        <div className="field">
          <label htmlFor="message">
            Message <span className="req" aria-hidden="true">*</span>
          </label>
          <span id="message-hint" className="hint">
            Tell us whether you are interested in rabbits, goats, catfish, or chickens.
          </span>
          <textarea
            id="message"
            name="message"
            rows={4}
            required
            minLength={10}
            aria-describedby="message-hint"
            data-error="message-error"
            enterKeyHint="done"
          />
          <div id="message-error" className="error-msg">
            <span role="img" aria-label="Error">!</span> Please enter a brief message (at least 10 characters).
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-full" disabled={isSubmitting}>
          {isSubmitting ? "Sending..." : "Send Enquiry"}
        </button>

        {submitState && (
          <div id="form-status" className="form-status" role="status" aria-live="polite">
            {submitState.text}{" "}
            <a href={submitState.waUrl} target="_blank" rel="noopener noreferrer">
              Send on WhatsApp (+234 901 542 3056)
            </a>
            {!submitState.ok && (
              <>
                {" "}·{" "}
                <a href={submitState.mailUrl}>
                  Send via Email (Khalitos250@gmail.com)
                </a>
              </>
            )}
            {onOpenDashboard && (
              <>
                {" "}·{" "}
                <button type="button" className="status-link-btn" onClick={onOpenDashboard}>
                  View in Dashboard
                </button>
              </>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
