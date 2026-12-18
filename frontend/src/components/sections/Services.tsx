"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useSettings } from "@/context/SettingsProvider";
import {
  ArrowUpRight,
  BarChart3,
  BrainCircuit,
  Code2,
  Database,
  Eye,
  Globe,
  Server,
  Sparkles,
  X,
} from "lucide-react";

type Service = {
  title: string;
  category: string;
  priceINR: number;
  description: string;
  icon: typeof Globe;
  features: string[];
};

const services: Service[] = [
  {
    title: "Landing Page Development",
    category: "Website Development",
    priceINR: 4000,
    description: "Modern, responsive landing pages designed to present your product and convert visitors.",
    icon: Globe,
    features: ["Responsive design", "CTA sections", "Contact form UI", "SEO basics"],
  },
  {
    title: "Business / Portfolio Website",
    category: "Website Development",
    priceINR: 8000,
    description: "Professional multi-page websites for businesses, professionals and personal brands.",
    icon: Code2,
    features: ["Multi-page layout", "Responsive UI", "Contact integration", "Modern interactions"],
  },
  {
    title: "Full-Stack Web Application",
    category: "Full-Stack & Backend",
    priceINR: 20000,
    description: "Complete web applications combining frontend, backend, databases and user workflows.",
    icon: Database,
    features: ["Frontend development", "Backend integration", "Database design", "Authentication"],
  },
  {
    title: "Backend & REST API Development",
    category: "Full-Stack & Backend",
    priceINR: 8000,
    description: "Structured backend services and APIs built to power web and software applications.",
    icon: Server,
    features: ["Python / FastAPI / Flask", "REST API development", "Database integration", "Authentication"],
  },
  {
    title: "Machine Learning Solutions",
    category: "AI & Machine Learning",
    priceINR: 10000,
    description: "Practical machine learning workflows for prediction, classification and data-driven problems.",
    icon: BrainCircuit,
    features: ["Data preprocessing", "Model training", "Model evaluation", "Prediction workflows"],
  },
  {
    title: "Computer Vision & Deep Learning",
    category: "AI & Machine Learning",
    priceINR: 15000,
    description: "Computer vision solutions for image understanding, detection and visual intelligence.",
    icon: Eye,
    features: ["Image classification", "Object detection", "Face recognition", "Deep learning prototypes"],
  },
  {
    title: "AI Chatbot & RAG Applications",
    category: "AI & Machine Learning",
    priceINR: 20000,
    description: "AI-powered applications that answer questions using LLMs and your own knowledge sources.",
    icon: Sparkles,
    features: ["LLM integration", "Document Q&A", "Semantic search", "RAG workflows"],
  },
  {
    title: "Power BI Dashboard Development",
    category: "Data Analytics & BI",
    priceINR: 5000,
    description: "Interactive dashboards that turn business data into useful insights and reports.",
    icon: BarChart3,
    features: ["Interactive dashboards", "KPI reporting", "DAX measures", "Data visualization"],
  },
  {
    title: "Data Analysis & Visualization",
    category: "Data Analytics & BI",
    priceINR: 3000,
    description: "Data cleaning, exploration and visualization to uncover meaningful patterns and insights.",
    icon: Database,
    features: ["Excel and SQL", "Python analysis", "Exploratory analysis", "Visual reporting"],
  },
];

const categories = [
  "All Services",
  "Website Development",
  "Full-Stack & Backend",
  "AI & Machine Learning",
  "Data Analytics & BI",
];

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
).replace(/\/$/, "");

export default function Services() {
  const { currency, setCurrency, formatPrice } = useSettings();
  const [activeCategory, setActiveCategory] = useState("All Services");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionMessage, setSubmissionMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const visibleServices =
    activeCategory === "All Services"
      ? services
      : services.filter((service) => service.category === activeCategory);

  useEffect(() => {
    if (!selectedService) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedService(null);
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [selectedService]);

  async function handleInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedService || isSubmitting) return;

    const form = event.currentTarget;
    const formData = new FormData(form);

    const payload = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      service: selectedService.title,
      budget: String(formData.get("budget") || "").trim(),
      details: String(formData.get("details") || "").trim(),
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
        let message = "Unable to submit your inquiry. Please try again.";

        try {
          const errorData = await response.json();

          if (typeof errorData.detail === "string") {
            message = errorData.detail;
          } else if (Array.isArray(errorData.detail)) {
            message = errorData.detail
              .map((item: { msg?: string }) => item.msg || "Invalid form data")
              .join(". ");
          }
        } catch {
          // Keep the default error message if the response is not JSON.
        }

        throw new Error(message);
      }

      const result = await response.json();

      setSubmissionMessage({
        type: "success",
        text: `Your inquiry has been submitted successfully! Reference ID: #${result.id}. I'll review your project details.`,
      });

      form.reset();
    } catch (error) {
      setSubmissionMessage({
        type: "error",
        text:
          error instanceof TypeError
            ? "Could not connect to the server. Please ensure the portfolio backend is running and try again."
            : error instanceof Error
              ? error.message
              : "Something went wrong. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="services-section container" id="services">
      <div className="services-heading">
        <div>
          <span className="section-eyebrow">WHAT I CAN BUILD</span>
          <h2>
            Services built around{" "}
            <span className="gradient-text">your ideas.</span>
          </h2>
          <p className="services-intro">
            From websites and backend systems to AI-powered applications and
            analytics, let&apos;s build something useful.
          </p>
        </div>
                <div className="services-heading-side">
          <div className="services-currency-control" aria-label="Select service pricing currency">
            
            <div className="services-currency-options" role="group" aria-label="Pricing currency">
              <button
                type="button"
                className={`services-currency-button ${currency === "INR" ? "active" : ""}`}
                aria-pressed={currency === "INR"}
                onClick={() => setCurrency("INR")}
              >
                INR ₹
              </button>
              <button
                type="button"
                className={`services-currency-button ${currency === "USD" ? "active" : ""}`}
                aria-pressed={currency === "USD"}
                onClick={() => setCurrency("USD")}
              >
                USD $
              </button>
            </div>
          </div>
          
        </div>
      </div>

      <div className="service-filters" aria-label="Filter services">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            className={`service-filter ${activeCategory === category ? "active" : ""}`}
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="service-grid">
        {visibleServices.map((service) => {
          const Icon = service.icon;

          return (
            <article className="service-card" key={service.title}>
              <div className="service-card-top">
                <span className="service-icon">
                  <Icon size={21} />
                </span>
                <span className="service-category">{service.category}</span>
              </div>

              <h3>{service.title}</h3>
              <p className="service-description">{service.description}</p>

              <ul className="service-features">
                {service.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>

              <div className="service-card-bottom">
                <div>
                  <span className="service-price-label">STARTING AT</span>
                  <strong>{formatPrice(service.priceINR, true)}</strong>
                </div>
                <button
                  type="button"
                  className="service-action"
                  onClick={() => {
                    setSubmissionMessage(null);
                    setSelectedService(service);
                  }}
                  aria-label={`Discuss ${service.title}`}
                >
                  Discuss This Project <ArrowUpRight size={16} />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {selectedService && (
        <div
          className="inquiry-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedService(null);
          }}
        >
          <div
            className="inquiry-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inquiry-title"
          >
            <div className="inquiry-header">
              <div>
                <span className="section-eyebrow">LET&apos;S DISCUSS</span>
                <h2 id="inquiry-title">Tell me about your project.</h2>
                <p>
                  Share a few details and I&apos;ll get a clearer understanding
                  of what you need.
                </p>
              </div>
              <button
                type="button"
                className="inquiry-close"
                onClick={() => setSelectedService(null)}
                aria-label="Close inquiry form"
              >
                <X size={20} />
              </button>
            </div>

            <div className="selected-service">
              <span>SELECTED SERVICE</span>
              <strong>{selectedService.title}</strong>
              <b>{formatPrice(selectedService.priceINR, true)}</b>
            </div>

            <form className="inquiry-form" onSubmit={handleInquiry}>
              <div className="inquiry-field-row">
                <label>
                  Your name
                  <input name="name" type="text" placeholder="Full name" required />
                </label>
                <label>
                  Email address
                  <input name="email" type="email" placeholder="you@example.com" required />
                </label>
              </div>

              <label>
                Estimated project budget
                <select name="budget" defaultValue="" required>
                  <option value="" disabled>Select your budget</option>
                  <option value={`Below ${formatPrice(5000)}`}>Below {formatPrice(5000)}</option>
                  <option value={`${formatPrice(5000)} – ${formatPrice(10000)}`}>{formatPrice(5000)} – {formatPrice(10000)}</option>
                  <option value={`${formatPrice(10000)} – ${formatPrice(25000)}`}>{formatPrice(10000)} – {formatPrice(25000)}</option>
                  <option value={`${formatPrice(25000)} – ${formatPrice(50000)}`}>{formatPrice(25000)} – {formatPrice(50000)}</option>
                  <option value={`${formatPrice(50000)}+`}>{formatPrice(50000)}+</option>
                  <option value="Not decided yet">Not decided yet</option>
                </select>
              </label>

              <label>
                Project details
                <textarea
                  name="details"
                  rows={4}
                  placeholder="Describe your idea, requirements and what you want to achieve..."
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
                {isSubmitting ? "Submitting..." : "Submit Project Inquiry"}
                {!isSubmitting && <ArrowUpRight size={17} />}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}







