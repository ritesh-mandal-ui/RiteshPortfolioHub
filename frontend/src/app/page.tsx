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
          <a href="#home" className="brand">
            <span className="brand-mark">R</span>
            <span>ritesh<span className="brand-dot">.</span></span>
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


