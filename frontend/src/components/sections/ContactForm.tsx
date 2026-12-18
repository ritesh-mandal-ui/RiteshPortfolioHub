"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";

export default function ContactForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionMessage, setSubmissionMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    const form = event.currentTarget;
    const formData = new FormData(form);

    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const subject = String(formData.get("subject") || "").trim();
    const message = String(formData.get("message") || "").trim();

    const payload = {
      name,
      email,
      service: "General Contact",
      budget: "Not specified",
      details: `Subject: ${subject}\n\nMessage:\n${message}`,
    };

    setIsSubmitting(true);
    setSubmissionMessage(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/inquiries`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let errorMessage = "Unable to send your message. Please try again.";

        try {
          const errorData = await response.json();

          if (typeof errorData.detail === "string") {
            errorMessage = errorData.detail;
          } else if (Array.isArray(errorData.detail)) {
            errorMessage = errorData.detail
              .map((item: { msg?: string }) => item.msg || "Invalid form data")
              .join(". ");
          }
        } catch {
          // Keep the default error message.
        }

        throw new Error(errorMessage);
      }

      const result = await response.json();

      setSubmissionMessage({
        type: "success",
        text: `Your message has been sent successfully! Reference ID: #${result.id}. Thank you for reaching out.`,
      });

      form.reset();
    } catch (error) {
      setSubmissionMessage({
        type: "error",
        text:
          error instanceof TypeError
            ? "Could not connect to the server. Please try again later."
            : error instanceof Error
              ? error.message
              : "Something went wrong. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="inquiry-form contact-form" onSubmit={handleSubmit}>
      <div className="inquiry-field-row">
        <label>
          Full name
          <input
            name="name"
            type="text"
            placeholder="Your full name"
            maxLength={100}
            required
          />
        </label>

        <label>
          Email address
          <input
            name="email"
            type="email"
            placeholder="you@example.com"
            required
          />
        </label>
      </div>

      <label>
        Subject
        <input
          name="subject"
          type="text"
          placeholder="What would you like to discuss?"
          maxLength={150}
          required
        />
      </label>

      <label>
        Your message
        <textarea
          name="message"
          rows={5}
          minLength={20}
          maxLength={4500}
          placeholder="Write your question, project idea or message here..."
          required
        />
      </label>

      {submissionMessage && (
        <p
          className={`inquiry-feedback inquiry-feedback-${submissionMessage.type}`}
          role={submissionMessage.type === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          {submissionMessage.text}
        </p>
      )}

      <button
        type="submit"
        className="button button-primary inquiry-submit"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Sending..." : "Contact Me"}
        {!isSubmitting && <ArrowUpRight size={17} />}
      </button>
    </form>
  );
}
