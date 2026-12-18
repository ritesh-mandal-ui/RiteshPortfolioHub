"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Search, RefreshCw, Plus, Pencil, Trash2, X, FolderKanban,
  ExternalLink, Eye, EyeOff, Star, LoaderCircle,
} from "lucide-react";

import AdminShell from "@/components/admin/AdminShell";
import { API_BASE_URL } from "@/lib/api";

type ProjectStatus = "In Progress" | "Completed" | "On Hold";
type ProjectCategory = "AI / ML" | "Data Analytics" | "Full Stack";

type Project = {
  id: number;
  slug: string;
  title: string;
  category: ProjectCategory;
  status: ProjectStatus;
  tagline: string;
  description: string;
  overview: string;
  problem: string;
  solution: string;
  features: string[];
  workflow: string[];
  technologies: string[];
  screenshots: string[];
  github_url: string | null;
  live_demo_url: string | null;
  thumbnail_url: string | null;
  featured: boolean;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

type ProjectForm = {
  slug: string;
  title: string;
  category: ProjectCategory;
  status: ProjectStatus;
  tagline: string;
  description: string;
  overview: string;
  problem: string;
  solution: string;
  features: string;
  workflow: string;
  technologies: string;
  screenshots: string;
  github_url: string;
  live_demo_url: string;
  thumbnail_url: string;
  featured: boolean;
  is_published: boolean;
  display_order: number;
};

const EMPTY_FORM: ProjectForm = {
  slug: "",
  title: "",
  category: "AI / ML",
  status: "In Progress",
  tagline: "",
  description: "",
  overview: "",
  problem: "",
  solution: "",
  features: "",
  workflow: "",
  technologies: "",
  screenshots: "",
  github_url: "",
  live_demo_url: "",
  thumbnail_url: "",
  featured: false,
  is_published: true,
  display_order: 0,
};

const CATEGORIES: ProjectCategory[] = [
  "AI / ML", "Data Analytics", "Full Stack",
];

const STATUSES: ProjectStatus[] = [
  "In Progress", "Completed", "On Hold",
];

function splitLines(value: string) {
  return value.split("\n").map((item) => item.trim()).filter(Boolean);
}

function toForm(project: Project): ProjectForm {
  return {
    slug: project.slug,
    title: project.title,
    category: project.category,
    status: project.status,
    tagline: project.tagline,
    description: project.description,
    overview: project.overview,
    problem: project.problem,
    solution: project.solution,
    features: project.features.join("\n"),
    workflow: project.workflow.join("\n"),
    technologies: project.technologies.join("\n"),
    screenshots: project.screenshots.join("\n"),
    github_url: project.github_url ?? "",
    live_demo_url: project.live_demo_url ?? "",
    thumbnail_url: project.thumbnail_url ?? "",
    featured: project.featured,
    is_published: project.is_published,
    display_order: project.display_order,
  };
}

function toPayload(form: ProjectForm) {
  return {
    ...form,
    features: splitLines(form.features),
    workflow: splitLines(form.workflow),
    technologies: splitLines(form.technologies),
    screenshots: splitLines(form.screenshots),
    github_url: form.github_url.trim() || null,
    live_demo_url: form.live_demo_url.trim() || null,
    thumbnail_url: form.thumbnail_url.trim() || null,
  };
}

function ProjectManagementContent() {
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectForm>(EMPTY_FORM);

  const loadProjects = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/projects/admin/list`,
        { credentials: "include", cache: "no-store" }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load projects. Please try again.");
      }

      const data: Project[] = await response.json();
      setProjects(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load projects."
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadProjects(), 0);
    return () => window.clearTimeout(timer);
  }, [loadProjects]);

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    return projects.filter((project) => {
      const matchesSearch =
        !query ||
        project.title.toLowerCase().includes(query) ||
        project.slug.toLowerCase().includes(query);

      const matchesCategory =
        !categoryFilter || project.category === categoryFilter;

      const matchesStatus =
        !statusFilter || project.status === statusFilter;

      const matchesVisibility =
        !visibilityFilter ||
        (visibilityFilter === "published" && project.is_published) ||
        (visibilityFilter === "unpublished" && !project.is_published);

      return (
        matchesSearch &&
        matchesCategory &&
        matchesStatus &&
        matchesVisibility
      );
    });
  }, [projects, search, categoryFilter, statusFilter, visibilityFilter]);

  function openCreateModal() {
    setEditingProject(null);
    setForm({
      ...EMPTY_FORM,
      display_order: projects.length + 1,
    });
    setActionError("");
    setModalOpen(true);
  }

  function openEditModal(project: Project) {
    setEditingProject(project);
    setForm(toForm(project));
    setActionError("");
    setModalOpen(true);
  }

  function updateField<K extends keyof ProjectForm>(
    key: K,
    value: ProjectForm[K]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setActionError("");

    const isEditing = editingProject !== null;
    const url = isEditing
      ? `${API_BASE_URL}/api/v1/projects/admin/${editingProject.id}`
      : `${API_BASE_URL}/api/v1/projects`;

    try {
      const response = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toPayload(form)),
      });

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          typeof result?.detail === "string"
            ? result.detail
            : "Unable to save project. Please check the entered information.";
        throw new Error(message);
      }

      setModalOpen(false);
      setEditingProject(null);
      await loadProjects();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Project save failed."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteProject(project: Project) {
    const confirmed = window.confirm(
      `Permanently delete "${project.title}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(project.id);
    setActionError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/projects/admin/${project.id}`,
        { method: "DELETE", credentials: "include" }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to delete this project.");
      }

      await loadProjects();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Project deletion failed."
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function toggleVisibility(project: Project) {
    setActionError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/projects/admin/${project.id}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_published: !project.is_published }),
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to update project visibility.");
      }

      const updated: Project = await response.json();
      setProjects((current) =>
        current.map((item) => item.id === updated.id ? updated : item)
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Visibility update failed."
      );
    }
  }

  return (
    <div className="admin-content">
      <section className="admin-page-heading projects-heading">
        <div>
          <span className="admin-eyebrow">PORTFOLIO CONTENT</span>
          <h1>Projects<span>.</span></h1>
          <p>Create, update and publish your portfolio case studies.</p>
        </div>

        <div className="projects-heading-actions">
          <button
            className="admin-refresh-button"
            onClick={() => {
              setIsRefreshing(true);
              void loadProjects();
            }}
            disabled={isLoading || isRefreshing}
          >
            <RefreshCw
              size={15}
              className={isRefreshing ? "admin-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            className="projects-primary-button"
            onClick={openCreateModal}
          >
            <Plus size={17} />
            Add Project
          </button>
        </div>
      </section>

      <section className="projects-summary">
        <div className="projects-summary-icon">
          <FolderKanban size={21} />
        </div>
        <div>
          <strong>{isLoading ? "—" : projects.length}</strong>
          <span>Total projects in workspace</span>
        </div>
        <div className="projects-summary-divider" />
        <div>
          <strong>
            {isLoading ? "—" : projects.filter((p) => p.is_published).length}
          </strong>
          <span>Published</span>
        </div>
        <div className="projects-summary-divider" />
        <div>
          <strong>
            {isLoading ? "—" : projects.filter((p) => !p.is_published).length}
          </strong>
          <span>Drafts</span>
        </div>
      </section>

      {error && (
        <div className="admin-data-error" role="alert">
          {error}
          <button onClick={() => void loadProjects()}>Try again</button>
        </div>
      )}

      {actionError && !modalOpen && (
        <div className="admin-inline-error" role="alert">
          {actionError}
          <button type="button" onClick={() => setActionError("")}>
            <X size={15} />
          </button>
        </div>
      )}

      <section className="inquiries-panel projects-panel">
        <div className="inquiries-panel-heading">
          <div>
            <h2>All Projects</h2>
            <p>Manage project details, publication and display order.</p>
          </div>
          <span className="inquiries-total-chip">
            {filteredProjects.length}{" "}
            {filteredProjects.length === 1 ? "project" : "projects"}
          </span>
        </div>

        <div className="inquiries-toolbar projects-toolbar">
          <label className="inquiries-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search project title or slug..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </label>

          <label className="inquiries-filter">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="">All categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>

          <label className="inquiries-filter">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="">All statuses</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>

          <label className="inquiries-filter">
            <select
              aria-label="Filter by visibility"
              value={visibilityFilter}
              onChange={(event) => setVisibilityFilter(event.target.value)}
            >
              <option value="">All visibility</option>
              <option value="published">Published</option>
              <option value="unpublished">Drafts</option>
            </select>
          </label>
        </div>

        <div className="projects-list">
          {isLoading ? (
            <div className="projects-state">
              <LoaderCircle size={23} className="admin-spin" />
              Loading projects...
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="projects-state">
              <FolderKanban size={30} />
              <strong>No projects found</strong>
              <span>Try another search or add a new project.</span>
            </div>
          ) : (
            filteredProjects.map((project) => (
              <article className="projects-item" key={project.id}>
                <div className="projects-item-main">
                  <div className="projects-item-icon">
                    <FolderKanban size={20} />
                  </div>

                  <div className="projects-item-info">
                    <div className="projects-item-title">
                      <h3>{project.title}</h3>
                      {project.featured && (
                        <span className="projects-featured-label">
                          <Star size={12} /> Featured
                        </span>
                      )}
                    </div>
                    <p>{project.tagline}</p>
                    <div className="projects-item-meta">
                      <span>{project.category}</span>
                      <span>{project.status}</span>
                      <span>Order: {project.display_order}</span>
                      <span className={project.is_published ? "is-published" : "is-draft"}>
                        {project.is_published ? "Published" : "Draft"}
                      </span>
                    </div>
                    <small>/{project.slug}</small>
                  </div>
                </div>

                <div className="projects-item-actions">
                  {project.github_url && (
                    <a
                      href={project.github_url}
                      target="_blank"
                      rel="noreferrer"
                      title="Open GitHub"
                      aria-label={`Open ${project.title} GitHub`}
                    >
                      <ExternalLink size={16} />
                    </a>
                  )}

                  <button
                    type="button"
                    title={project.is_published ? "Unpublish" : "Publish"}
                    aria-label={project.is_published ? "Unpublish project" : "Publish project"}
                    onClick={() => void toggleVisibility(project)}
                  >
                    {project.is_published ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>

                  <button
                    type="button"
                    title="Edit project"
                    aria-label={`Edit ${project.title}`}
                    onClick={() => openEditModal(project)}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    type="button"
                    className="projects-delete-button"
                    title="Delete project"
                    aria-label={`Delete ${project.title}`}
                    disabled={deletingId === project.id}
                    onClick={() => void deleteProject(project)}
                  >
                    {deletingId === project.id
                      ? <LoaderCircle size={16} className="admin-spin" />
                      : <Trash2 size={16} />}
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {modalOpen && (
        <div
          className="projects-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) {
              setModalOpen(false);
            }
          }}
        >
          <section
            className="projects-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="projects-modal-title"
          >
            <header className="projects-modal-header">
              <div>
                <span className="admin-eyebrow">PROJECT CONTENT</span>
                <h2 id="projects-modal-title">
                  {editingProject ? "Edit Project" : "Add New Project"}
                </h2>
                <p>
                  Maintain the project details displayed on your portfolio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={isSaving}
                aria-label="Close project form"
              >
                <X size={20} />
              </button>
            </header>

            <form className="projects-form" onSubmit={saveProject}>
              {actionError && (
                <div className="admin-inline-error" role="alert">
                  {actionError}
                </div>
              )}

              <div className="projects-form-section">
                <h3>Basic Information</h3>
                <div className="projects-form-grid">
                  <label className="projects-field">
                    <span>Project title *</span>
                    <input
                      required
                      minLength={2}
                      maxLength={200}
                      value={form.title}
                      onChange={(e) => updateField("title", e.target.value)}
                      placeholder="e.g. LearnVision AI"
                    />
                  </label>

                  <label className="projects-field">
                    <span>URL slug *</span>
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      value={form.slug}
                      onChange={(e) => updateField("slug", e.target.value)}
                      placeholder="learnvision-ai"
                    />
                    <small>Lowercase letters, numbers and hyphens only.</small>
                  </label>

                  <label className="projects-field">
                    <span>Category *</span>
                    <select
                      value={form.category}
                      onChange={(e) => updateField("category", e.target.value as ProjectCategory)}
                    >
                      {CATEGORIES.map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </label>

                  <label className="projects-field">
                    <span>Development status *</span>
                    <select
                      value={form.status}
                      onChange={(e) => updateField("status", e.target.value as ProjectStatus)}
                    >
                      {STATUSES.map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </label>

                  <label className="projects-field projects-field-full">
                    <span>Tagline *</span>
                    <input
                      required
                      minLength={2}
                      maxLength={300}
                      value={form.tagline}
                      onChange={(e) => updateField("tagline", e.target.value)}
                      placeholder="A concise description of the project"
                    />
                  </label>

                  <label className="projects-field projects-field-full">
                    <span>Short description *</span>
                    <textarea
                      required
                      minLength={2}
                      maxLength={5000}
                      rows={3}
                      value={form.description}
                      onChange={(e) => updateField("description", e.target.value)}
                    />
                  </label>
                </div>
              </div>

              <div className="projects-form-section">
                <h3>Case Study</h3>
                <div className="projects-form-grid">
                  {([
                    ["overview", "Project overview", 4],
                    ["problem", "Problem statement", 4],
                    ["solution", "Solution", 4],
                  ] as const).map(([key, label, rows]) => (
                    <label className="projects-field projects-field-full" key={key}>
                      <span>{label} *</span>
                      <textarea
                        required
                        minLength={2}
                        rows={rows}
                        value={form[key]}
                        onChange={(e) => updateField(key, e.target.value)}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="projects-form-section">
                <h3>Lists & Technologies</h3>
                <p className="projects-form-hint">
                  Enter one item per line. Empty lines are ignored.
                </p>
                <div className="projects-form-grid">
                  <label className="projects-field">
                    <span>Key features</span>
                    <textarea
                      rows={5}
                      value={form.features}
                      onChange={(e) => updateField("features", e.target.value)}
                      placeholder={"Face recognition\nVoice verification"}
                    />
                  </label>

                  <label className="projects-field">
                    <span>Workflow steps</span>
                    <textarea
                      rows={5}
                      value={form.workflow}
                      onChange={(e) => updateField("workflow", e.target.value)}
                      placeholder={"Data input\nProcessing\nOutput"}
                    />
                  </label>

                  <label className="projects-field projects-field-full">
                    <span>Technologies</span>
                    <textarea
                      rows={3}
                      value={form.technologies}
                      onChange={(e) => updateField("technologies", e.target.value)}
                      placeholder={"Python\nFastAPI\nPostgreSQL"}
                    />
                  </label>
                </div>
              </div>

              <div className="projects-form-section">
                <h3>Links & Media</h3>
                <div className="projects-form-grid">
                  <label className="projects-field">
                    <span>GitHub URL</span>
                    <input
                      type="url"
                      value={form.github_url}
                      onChange={(e) => updateField("github_url", e.target.value)}
                      placeholder="https://github.com/..."
                    />
                  </label>

                  <label className="projects-field">
                    <span>Live demo URL</span>
                    <input
                      type="url"
                      value={form.live_demo_url}
                      onChange={(e) => updateField("live_demo_url", e.target.value)}
                      placeholder="https://..."
                    />
                  </label>

                  <label className="projects-field projects-field-full">
                    <span>Thumbnail image URL</span>
                    <input
                      type="url"
                      value={form.thumbnail_url}
                      onChange={(e) => updateField("thumbnail_url", e.target.value)}
                      placeholder="https://..."
                    />
                  </label>

                  <label className="projects-field projects-field-full">
                    <span>Screenshot image URLs</span>
                    <textarea
                      rows={3}
                      value={form.screenshots}
                      onChange={(e) => updateField("screenshots", e.target.value)}
                      placeholder={"https://example.com/screenshot-1.png\nhttps://example.com/screenshot-2.png"}
                    />
                  </label>
                </div>
              </div>

              <div className="projects-form-section">
                <h3>Publishing & Display</h3>
                <div className="projects-form-grid">
                  <label className="projects-field">
                    <span>Display order</span>
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={form.display_order}
                      onChange={(e) => updateField("display_order", Math.max(0, Number(e.target.value)))}
                    />
                  </label>

                  <div className="projects-toggle-group">
                    <label>
                      <input
                        type="checkbox"
                        checked={form.featured}
                        onChange={(e) => updateField("featured", e.target.checked)}
                      />
                      <span>
                        <strong>Featured project</strong>
                        <small>Highlight this project on the portfolio.</small>
                      </span>
                    </label>

                    <label>
                      <input
                        type="checkbox"
                        checked={form.is_published}
                        onChange={(e) => updateField("is_published", e.target.checked)}
                      />
                      <span>
                        <strong>Published</strong>
                        <small>Make this project visible publicly.</small>
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              <footer className="projects-form-footer">
                <button
                  type="button"
                  className="projects-cancel-button"
                  onClick={() => setModalOpen(false)}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="projects-primary-button"
                  disabled={isSaving}
                >
                  {isSaving
                    ? <LoaderCircle size={16} className="admin-spin" />
                    : <Plus size={16} />}
                  {isSaving ? "Saving..." : editingProject ? "Save Changes" : "Create Project"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default function AdminProjectsPage() {
  return (
    <AdminShell>
      <ProjectManagementContent />
    </AdminShell>
  );
}

