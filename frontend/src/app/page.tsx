import Navbar from "@/components/layout/Navbar";
import Hero from "@/components/sections/Hero";
import Skills from "@/components/sections/Skills";
import Certificates from "@/components/sections/Certificates";
import Projects from "@/components/sections/Projects";
import Services from "@/components/sections/Services";
import ContactForm from "@/components/sections/ContactForm";

export default function Home() {
  return (
    <>
      <Navbar />

      <main>
        <Hero />

        <section className="intro-section container" id="about">
          <p className="section-eyebrow">A LITTLE ABOUT ME</p>
          <h2>
            Curious mind.{" "}
            <span className="gradient-text">Builder&apos;s mindset.</span>
          </h2>

          <p className="intro-copy">
            I&apos;m Ritesh Kumar Mandal, a Computer Science and Engineering
            student specializing in Artificial Intelligence at Purnea College
            of Engineering. I enjoy building practical applications with
            machine learning, exploring computer vision, analyzing data and
            developing full-stack solutions. I&apos;m continuously learning and
            applying technology to real-world problems.
          </p>

          <div className="education-highlight">
            <div>
              <span className="education-label">EDUCATION</span>
              <h3>B.Tech — Computer Science & Engineering (AI)</h3>
              <p>Purnea College of Engineering, Purnea</p>
            </div>
            <div className="education-meta">
              <span>2023 – 2027</span>
              <span>Current CGPA: 7.67</span>
            </div>
          </div>
        </section>

        <Skills />
        <Certificates />
        <Projects />
        <Services />

        <section className="contact-section container" id="contact">
        <span className="section-eyebrow">HAVE AN IDEA?</span>
        <h2>
          Let&apos;s make something{" "}
          <span className="gradient-text">meaningful.</span>
        </h2>
        <p className="contact-description">
          Have a question, project idea, collaboration or opportunity in mind?
          Send me a message. I&apos;d love to hear from you.
        </p>

        <ContactForm />

        <div className="contact-details">
          <span>Madhubani, Bihar, India</span>
        </div>

        <div className="social-links">
          <a href="https://www.linkedin.com/in/ritesh-mandal-b74b0b302/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="https://github.com/ritesh-mandal-ui" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="https://leetcode.com/u/Ritesh_mandal28/" target="_blank" rel="noopener noreferrer">LeetCode</a>
        </div>
      </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <a href="#home" className="brand" aria-label="RiteshHub home">
            <svg
              className="brand-symbol"
              viewBox="0 0 40 40"
              width="32"
              height="32"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="riteshhub-footer-gradient" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#7667FF" />
                </linearGradient>
              </defs>
              <rect x="1" y="1" width="38" height="38" rx="11" fill="currentColor" opacity=".08" />
              <rect x="1" y="1" width="38" height="38" rx="11" fill="none" stroke="url(#riteshhub-footer-gradient)" strokeOpacity=".55" />
              <path
                d="M11 29V11h10.2c5.2 0 8.1 2.7 8.1 7.1 0 3.3-1.8 5.5-5 6.4L30 29h-7l-4.8-6.1H17V29h-6Zm6-11h4.1c1.6 0 2.3-.6 2.3-1.8s-.7-1.8-2.3-1.8H17V18Z"
                fill="url(#riteshhub-footer-gradient)"
              />
            </svg>
            <span className="brand-wordmark">
              Ritesh<span className="brand-wordmark-accent">Hub</span>
            </span>
          </a>
          <p>Designed with curiosity. Built with purpose.</p>
          <span>© 2026 Ritesh Kumar Mandal</span>
          <a href="/admin/login" className="footer-admin-link">
            Admin Login
          </a>
        </div>
      </footer>
    </>
  );
}


