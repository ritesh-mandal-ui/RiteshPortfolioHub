
"use client";
import { useEffect, useState } from "react";
import Image from "next/image";

import {
  Activity,
  ArrowUpRight,
  BrainCircuit,
  Building2,
  CheckCircle2,
  Code2,
  Database,
  ExternalLink,
  FileText,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  X,
} from "lucide-react";

import { API_BASE_URL } from "@/lib/api";

type Project = {
  id: string;
  title: string;
  category: "AI / ML" | "Data Analytics" | "Full Stack";
  status: "In Progress" | "Completed" | "On Hold";
  tagline: string;
  description: string;
  overview: string;
  problem: string;
  solution: string;
  features: string[];
  workflow: string[];
  technologies: string[];
  github?: string;
  liveDemo?: string;
  thumbnail_url?: string | null;
  featured: boolean;
};

type ProjectApiResponse = {
  slug: string;
  title: string;
  category: Project["category"];
  status: Project["status"];
  tagline: string;
  description: string;
  overview: string;
  problem: string;
  solution: string;
  features: string[];
  workflow: string[];
  technologies: string[];
  github_url: string | null;
  live_demo_url: string | null;
  thumbnail_url: string | null;
  featured: boolean;
  display_order: number;
};

const filters = [
  "All",
  "AI / ML",
  "Data Analytics",
  "Full Stack",
] as const;

type Filter = (typeof filters)[number];

function ProjectPreview({ project }: { project: Project }) {
  return (
    <div className={`project-preview project-preview-${project.id}`}>
      <div className="preview-topbar">
        <div className="preview-brand">
          <span className="preview-brand-icon">
            {project.id === "snappresence" ? (
              <BrainCircuit size={15} />
            ) : project.id === "campuspulse" ? (
              <Building2 size={15} />
            ) : (
              <Activity size={15} />
            )}
          </span>
          <span>{project.title}</span>
        </div>

        <span className="preview-window-dots">
          <i />
          <i />
          <i />
        </span>
      </div>

      {project.id === "snappresence" && (
        <div className="preview-content">
          <div className="preview-welcome">
            <span>ATTENDANCE OVERVIEW</span>
            <strong>Smart Recognition</strong>
          </div>

          <div className="presence-preview-grid">
            <div className="presence-camera">
              <div className="camera-scan">
                <BrainCircuit size={35} />
                <span>FACE SCAN</span>
              </div>

              <span className="camera-status">
                <i /> Recognition ready
              </span>
            </div>

            <div className="presence-stats">
              <div>
                <Users size={15} />
                <span>Enrolled users</span>
                <strong>128</strong>
              </div>

              <div>
                <ShieldCheck size={15} />
                <span>Verification</span>
                <strong>Active</strong>
              </div>
            </div>
          </div>

          <div className="preview-bottom-line">
            <span>FACE + VOICE VERIFICATION</span>
            <span className="preview-live">SYSTEM READY</span>
          </div>
        </div>
      )}

      {project.id === "campuspulse" && (
        <div className="preview-content">
          <div className="preview-welcome">
            <span>PLACEMENT ANALYTICS</span>
            <strong>Campus Dashboard</strong>
          </div>

          <div className="campus-stat-row">
            <div>
              <span>Students</span>
              <strong>Students</strong>
              <b>Active records</b>
            </div>

            <div>
              <span>Companies</span>
              <strong>Recruiters</strong>
              <b>Company records</b>
            </div>

            <div>
              <span>Applications</span>
              <strong>Tracking</strong>
              <b>Job applications</b>
            </div>
          </div>

          <div className="campus-chart">
            <div className="campus-chart-heading">
              <span>Placement activity</span>
              <ChartBars />
            </div>

            <div className="campus-bars">
              {[35, 58, 44, 78, 54, 90, 68, 100, 75, 87].map(
                (height, index) => (
                  <i key={index} style={{ height: `${height}%` }} />
                )
              )}
            </div>
          </div>

          <div className="preview-bottom-line">
            <span>STUDENT · COMPANY · ANALYTICS</span>
            <span className="preview-live">DASHBOARD</span>
          </div>
        </div>
      )}

      {project.id === "railsage" && (
        <div className="preview-content">
          <div className="preview-welcome">
            <span>RAILWAY INTELLIGENCE</span>
            <strong>Maintenance Knowledge Hub</strong>
          </div>

          <div className="rail-preview-layout">
            <div className="rail-sidebar">
              <span>
                <Activity size={14} /> Overview
              </span>
              <span>
                <FileText size={14} /> Documents
              </span>
              <span>
                <Database size={14} /> Knowledge base
              </span>
            </div>

            <div className="rail-main">
              <div className="rail-search">
                <Sparkles size={15} />
                Ask your railway documents...
              </div>

              <div className="rail-document">
                <FileText size={17} />
                <span>
                  <strong>Maintenance Manual</strong>
                  <small>Indexed document</small>
                </span>
                <CheckCircle2 size={15} />
              </div>

              <div className="rail-document">
                <FileText size={17} />
                <span>
                  <strong>Technical Guidelines</strong>
                  <small>Knowledge source</small>
                </span>
                <CheckCircle2 size={15} />
              </div>
            </div>
          </div>

          <div className="preview-bottom-line">
            <span>DOCUMENT INTELLIGENCE · RAG</span>
            <span className="preview-live">IN PROGRESS</span>
          </div>
        </div>
      )}

      {!["snappresence", "campuspulse", "railsage"].includes(project.id) && (
        <div className="preview-content">
          {project.thumbnail_url ? (
            <Image
              src={project.thumbnail_url}
              alt={`${project.title} project preview`}
              width={800}
              height={450}
              unoptimized
              style={{
                width: "100%",
                height: 190,
                objectFit: "cover",
                borderRadius: 10,
              }}
            />
          ) : (
            <div className="preview-welcome">
              <span>PROJECT SHOWCASE</span>
              <strong>{project.title}</strong>
              <p>{project.description}</p>
            </div>
          )}

          <div className="preview-bottom-line">
            <span>{project.category.toUpperCase()}</span>
            <span className="preview-live">
              {project.status.toUpperCase()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

function ChartBars() {
  return <Activity size={15} />;
}

export default function Projects() {
  const [activeFilter, setActiveFilter] = useState<Filter>("All");
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadProjects = async () => {
      try {
        setIsLoading(true);

        const response = await fetch(
          `${API_BASE_URL}/api/v1/projects`,
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error(`Unable to load projects (${response.status}).`);
        }

        const data: ProjectApiResponse[] = await response.json();

        const mappedProjects: Project[] = data
          .sort((a, b) => a.display_order - b.display_order)
          .map((item) => ({
            id: item.slug,
            title: item.title,
            category: item.category,
            status: item.status,
            tagline: item.tagline,
            description: item.description,
            overview: item.overview,
            problem: item.problem,
            solution: item.solution,
            features: item.features ?? [],
            workflow: item.workflow ?? [],
            technologies: item.technologies ?? [],
            github: item.github_url ?? undefined,
            liveDemo: item.live_demo_url ?? undefined,
            thumbnail_url: item.thumbnail_url,
            featured: item.featured,
          }));

        if (!cancelled) {
          setProjects(mappedProjects);
        }
      } catch {
        if (!cancelled) {
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadProjects();

    return () => {
      cancelled = true;
    };
  }, []);

  // Lock background scrolling and support Escape key while modal is open.
  useEffect(() => {
    if (!selectedProject) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedProject(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedProject]);

  const filteredProjects = projects.filter(
    (project) =>
      activeFilter === "All" || project.category === activeFilter
  );

  return (
    <section className="projects-section container" id="projects">
      <div className="projects-heading">
        <p className="section-eyebrow">SELECTED WORK / 01—{String(projects.length).padStart(2, "0")}</p>

        <h2>
          Projects that turn ideas into{" "}
          <span className="gradient-text">reality.</span>
        </h2>

        <p className="projects-intro">
          A closer look at the applications, experiments and intelligent
          systems I have been building.
        </p>
      </div>

      <div className="project-filters" aria-label="Filter projects">
        {filters.map((filter) => (
          <button
            key={filter}
            type="button"
            className={`project-filter ${
              activeFilter === filter ? "active" : ""
            }`}
            onClick={() => setActiveFilter(filter)}
            aria-pressed={activeFilter === filter}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="projects-showcase-grid">
        {isLoading ? (
          <div className="projects-load-state">
            Loading projects...
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="projects-load-state">
            No published projects found in this category.
          </div>
        ) : (
          filteredProjects.map((project, index) => (
          <article
            className={`showcase-project showcase-${project.id}`}
            key={project.id}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <ProjectPreview project={project} />

            <div className="showcase-project-info">
              <div className="showcase-project-meta">
                <span>{project.category}</span>

                <span
                  className={`project-status ${
                    project.status === "In Progress" ? "in-progress" : project.status === "Completed" ? "completed" : "on-hold"
                  }`}
                >
                  <span className="status-dot" />
                  {project.status}
                </span>
              </div>

              <h3>{project.title}</h3>

              <p className="showcase-tagline">{project.tagline}</p>

              <div className="showcase-tech-list">
                {project.technologies.slice(0, 4).map((technology) => (
                  <span key={technology}>{technology}</span>
                ))}

                {project.technologies.length > 4 && (
                  <span>+{project.technologies.length - 4}</span>
                )}
              </div>

              <div className="showcase-actions">
                <button
                  type="button"
                  className="case-study-button"
                  onClick={() => setSelectedProject(project)}
                >
                  Explore case study
                  <ArrowUpRight size={16} />
                </button>

                {project.github && (
                  <a
                    href={project.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="showcase-github"
                    aria-label={`View ${project.title} on GitHub`}
                  >
                    <Code2 size={17} />
                  </a>
                )}
              </div>
            </div>
          </article>
          ))
        )}
      </div>

      <div className="projects-bottom">
        <span>More ideas. More experiments. More building.</span>

        <a
          href="https://github.com/ritesh-mandal-ui"
          target="_blank"
          rel="noopener noreferrer"
        >
          Explore GitHub <ArrowUpRight size={16} />
        </a>
      </div>

      {selectedProject && (
        <div
          className="case-study-overlay"
          onClick={() => setSelectedProject(null)}
        >
          <section
            className="case-study-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="case-study-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="case-study-header">
              <div>
                <span className="case-study-eyebrow">
                  PROJECT CASE STUDY / {selectedProject.category}
                </span>

                <h2 id="case-study-title">{selectedProject.title}</h2>

                <p>{selectedProject.tagline}</p>
              </div>

              <button
                type="button"
                className="case-study-close"
                onClick={() => setSelectedProject(null)}
                aria-label="Close case study"
              >
                <X size={21} />
              </button>
            </div>

            <div className="case-study-body">
              <div className="case-study-section">
                <span className="case-study-number">01 / OVERVIEW</span>
                <h3>About the project</h3>
                <p>{selectedProject.overview}</p>
              </div>

              <div className="case-study-two-column">
                <div className="case-study-section">
                  <span className="case-study-number">02 / PROBLEM</span>
                  <h3>The challenge</h3>
                  <p>{selectedProject.problem}</p>
                </div>

                <div className="case-study-section">
                  <span className="case-study-number">03 / SOLUTION</span>
                  <h3>My approach</h3>
                  <p>{selectedProject.solution}</p>
                </div>
              </div>

              <div className="case-study-section">
                <span className="case-study-number">04 / FEATURES</span>
                <h3>Key capabilities</h3>

                <div className="case-study-feature-grid">
                  {selectedProject.features.map((feature) => (
                    <div key={feature}>
                      <CheckCircle2 size={16} />
                      {feature}
                    </div>
                  ))}
                </div>
              </div>

              <div className="case-study-section">
                <span className="case-study-number">05 / WORKFLOW</span>
                <h3>How it works</h3>

                <div className="case-study-workflow">
                  {selectedProject.workflow.map((step, index) => (
                    <div key={step}>
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <p>{step}</p>

                      {index < selectedProject.workflow.length - 1 && (
                        <Workflow size={15} />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="case-study-section">
                <span className="case-study-number">06 / TECHNOLOGY</span>
                <h3>Technology stack</h3>

                <div className="case-study-tech">
                  {selectedProject.technologies.map((technology) => (
                    <span key={technology}>{technology}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="case-study-footer">
              <span className="case-study-status">
                <i /> {selectedProject.status}
              </span>

              <div>
                {selectedProject.github && (
                  <a
                    href={selectedProject.github}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GitHub <Code2 size={15} />
                  </a>
                )}

                {selectedProject.liveDemo && (
                  <a
                    href={selectedProject.liveDemo}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Live Demo <ExternalLink size={15} />
                  </a>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}






