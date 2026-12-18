"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowDown,
  ArrowUpRight,
  BrainCircuit,
  Code2,
  Database,
  Sparkles,
  FileDown,
} from "lucide-react";
import { API_BASE_URL } from "@/lib/api";


const focusAreas = [
  { label: "AI / ML", icon: BrainCircuit },
  { label: "Python", icon: Code2 },
  { label: "Data Analytics", icon: Database },
];

export default function Hero() {
  const [resumeAvailable, setResumeAvailable] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function checkResume() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/resume`,
          { cache: "no-store" }
        );

        if (!response.ok) return;

        const data = await response.json();

        if (active) {
          setResumeAvailable(data.available === true);
        }
      } catch {
        if (active) {
          setResumeAvailable(false);
        }
      }
    }

    void checkResume();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProfileImage() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/media/public`,
          { cache: "no-store" }
        );

        if (!response.ok) return;

        const assets: {
          key: string;
          url: string;
          updated_at: string | null;
        }[] = await response.json();

        const profile = assets.find(
          (asset) => asset.key === "profile-photo"
        );

        if (active && profile) {
          const version = encodeURIComponent(
            profile.updated_at ?? String(Date.now())
          );

          setProfileImage(
            `${API_BASE_URL}${profile.url}?v=${version}`
          );
        }
      } catch {
        if (active) setProfileImage(null);
      }
    }

    void loadProfileImage();

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="hero-section" id="home">
      <div className="hero-grid container">
        <div className="hero-content">
          <motion.div
            className="availability-pill"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="availability-dot" />
            <span>AI/ML · Data Analytics · Development</span>
          </motion.div>

          <motion.p
            className="hero-kicker"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            HELLO, I&apos;M RITESH KUMAR MANDAL
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.15 }}
          >
            Building intelligent solutions and turning
            <span className="gradient-text"> data into insights.</span>
          </motion.h1>

          <motion.p
            className="hero-description"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.3 }}
          >
            I&apos;m an aspiring AI/ML and Full-Stack Developer with an
            interest in Data Analytics. I build machine learning
            applications, analyze data using Python, SQL, Excel and
            Power BI, and develop modern web solutions to solve
            real-world problems.
          </motion.p>

          <motion.div
            className="hero-actions"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.4 }}
          >
            <a href="#projects" className="button button-primary">
              Explore my work <ArrowUpRight size={17} />
            </a>
            <a href="#contact" className="button button-secondary">
              Let&apos;s connect
            </a>
            {resumeAvailable && (
              <a
                href={`${API_BASE_URL}/api/v1/resume/download`}
                className="button button-secondary"
                aria-label="Download my resume as PDF"
              >
                Download CV/Resume <FileDown size={17} />
              </a>
            )}
          </motion.div>

          <motion.a
            href="#about"
            className="scroll-indicator"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            <span className="scroll-icon">
              <ArrowDown size={15} />
            </span>
            Scroll to explore
          </motion.a>
        </div>

        <motion.div
          className="hero-visual hero-portrait-stage"
          initial={{ opacity: 0, scale: 0.92, x: 25 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.25 }}
        >
          <div className="portrait-glow" />
          <div className="portrait-orbit portrait-orbit-one" />
          <div className="portrait-orbit portrait-orbit-two" />

          <div className="portrait-frame">

            <div className="portrait-image-area">
              {profileImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profileImage}
                  alt="Ritesh Kumar Mandal"
                  className="portrait-image"
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
              ) : (
                <div className="portrait-placeholder">
                  <div className="portrait-initials">RK</div>
                  <span className="portrait-placeholder-label">
                    YOUR PHOTO GOES HERE
                  </span>
                  <span className="portrait-placeholder-note">
                    Profile image coming soon
                  </span>
                </div>
              )}
            </div>

            <div className="portrait-caption">
              <div>
                <span className="portrait-caption-label">CREATIVE MIND</span>
                <h3>Ritesh Kumar Mandal</h3>
                <p>AI/ML & Full-Stack Developer</p>
              </div>
              <div className="portrait-caption-icon">
                <Code2 size={20} />
              </div>
            </div>
          </div>

          <motion.div
            className="portrait-floating-chip portrait-chip-top"
            animate={{ y: [0, -9, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          >
            <Sparkles size={16} />
            Building with AI
          </motion.div>

          <motion.div
            className="portrait-floating-chip portrait-chip-bottom"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          >
            <BrainCircuit size={16} />
            Learning · Building · Growing
          </motion.div>

          <div className="portrait-focus-list">
            {focusAreas.map(({ label, icon: Icon }) => (
              <span key={label}>
                <Icon size={14} />
                {label}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
