"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Search, RefreshCw, Plus, Pencil, Trash2, X, BriefcaseBusiness,
  Eye, EyeOff, LoaderCircle, FileText,
} from "lucide-react";

import AdminShell from "@/components/admin/AdminShell";
import { API_BASE_URL } from "@/lib/api";

type Internship = {
  id: number;
  organization: string;
  role: string;
  start_date: string;
  end_date: string | null;
  location: string | null;
  description: string;
  technologies: string[];
  supporting_file_url: string | null;
  supporting_file_type: string | null;
  supporting_file_name: string | null;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

type InternshipForm = {
  organization: string;
  role: string;
  start_date: string;
  end_date: string;
  location: string;
  description: string;
  technologies: string;
  is_published: boolean;
  display_order: number;
};

const EMPTY_FORM: InternshipForm = {
  organization: "",
  role: "",
  start_date: "",
  end_date: "",
  location: "",
  description: "",
  technologies: "",
  is_published: true,
  display_order: 0,
};

function splitLines(value: string) {
  return value.split("\n").map((item) => item.trim()).filter(Boolean);
}

function toForm(internship: Internship): InternshipForm {
  return {
    organization: internship.organization,
    role: internship.role,
    start_date: internship.start_date,
    end_date: internship.end_date ?? "",
    location: internship.location ?? "",
    description: internship.description,
    technologies: (internship.technologies ?? []).join("\n"),
    is_published: internship.is_published,
    display_order: internship.display_order,
  };
}

function toPayload(form: InternshipForm) {
  return {
    organization: form.organization.trim(),
    role: form.role.trim(),
    start_date: form.start_date,
    end_date: form.end_date || null,
    location: form.location.trim() || null,
    description: form.description.trim(),
    technologies: splitLines(form.technologies),
    is_published: form.is_published,
    display_order: form.display_order,
  };
}

function formatDate(value: string | null) {
  if (!value) return "Present";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function InternshipManagementContent() {
  const router = useRouter();

  const [internships, setInternships] = useState<Internship[]>([]);
  const [search, setSearch] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingInternship, setEditingInternship] =
    useState<Internship | null>(null);
  const [form, setForm] = useState<InternshipForm>(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isRemovingFile, setIsRemovingFile] = useState(false);

  const loadInternships = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/internships/admin/list`,
        { credentials: "include", cache: "no-store" }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load internships. Please try again.");
      }

      const data: Internship[] = await response.json();
      setInternships(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load internships."
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadInternships(), 0);
    return () => window.clearTimeout(timer);
  }, [loadInternships]);

  const filteredInternships = useMemo(() => {
    const query = search.trim().toLowerCase();

    return internships.filter((internship) => {
      const matchesSearch =
        !query ||
        internship.organization.toLowerCase().includes(query) ||
        internship.role.toLowerCase().includes(query) ||
        (internship.location ?? "").toLowerCase().includes(query);

      const matchesVisibility =
        !visibilityFilter ||
        (visibilityFilter === "published" && internship.is_published) ||
        (visibilityFilter === "unpublished" && !internship.is_published);

      return matchesSearch && matchesVisibility;
    });
  }, [internships, search, visibilityFilter]);

  function openCreateModal() {
    setEditingInternship(null);
    setForm({
      ...EMPTY_FORM,
      display_order: internships.length + 1,
    });
    setSelectedFile(null);
    setActionError("");
    setModalOpen(true);
  }

  function openEditModal(internship: Internship) {
    setEditingInternship(internship);
    setForm(toForm(internship));
    setSelectedFile(null);
    setActionError("");
    setModalOpen(true);
  }

  function updateField<K extends keyof InternshipForm>(
    key: K,
    value: InternshipForm[K]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveInternship(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (selectedFile && selectedFile.size > 10 * 1024 * 1024) {
      setActionError("File size must not exceed 10 MB.");
      return;
    }

    if (form.end_date && form.end_date < form.start_date) {
      setActionError("End date cannot be earlier than start date.");
      return;
    }

    setIsSaving(true);
    setActionError("");

    const isEditing = editingInternship !== null;
    const url = isEditing
      ? `${API_BASE_URL}/api/v1/internships/admin/${editingInternship.id}`
      : `${API_BASE_URL}/api/v1/internships`;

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
        throw new Error(
          typeof result?.detail === "string"
            ? result.detail
            : "Unable to save internship. Please check the entered information."
        );
      }

      const savedInternship = result as Internship;

      if (selectedFile) {
        const uploadData = new FormData();
        uploadData.append("file", selectedFile);

        const uploadResponse = await fetch(
          `${API_BASE_URL}/api/v1/internships/admin/${savedInternship.id}/file`,
          {
            method: "POST",
            credentials: "include",
            body: uploadData,
          }
        );

        if (uploadResponse.status === 401) {
          router.replace("/admin/login");
          return;
        }

        if (!uploadResponse.ok) {
          const uploadResult = await uploadResponse.json().catch(() => null);
          const message =
            typeof uploadResult?.detail === "string"
              ? uploadResult.detail
              : "Internship saved, but supporting file upload failed. Please retry.";

          setEditingInternship(savedInternship);
          await loadInternships();
          throw new Error(message);
        }
      }

      setSelectedFile(null);
      setModalOpen(false);
      setEditingInternship(null);
      await loadInternships();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Internship save failed."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function removeSupportingFile() {
    if (!editingInternship) return;

    const confirmed = window.confirm(
      "Remove the uploaded supporting file? This will not delete the internship record."
    );

    if (!confirmed) return;

    setIsRemovingFile(true);
    setActionError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/internships/admin/${editingInternship.id}/file`,
        { method: "DELETE", credentials: "include" }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof result?.detail === "string"
            ? result.detail
            : "Unable to remove supporting file."
        );
      }

      setEditingInternship(result as Internship);
      setSelectedFile(null);
      await loadInternships();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "File removal failed."
      );
    } finally {
      setIsRemovingFile(false);
    }
  }

  async function deleteInternship(internship: Internship) {
    const confirmed = window.confirm(
      `Permanently delete "${internship.organization} — ${internship.role}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(internship.id);
    setActionError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/internships/admin/${internship.id}`,
        { method: "DELETE", credentials: "include" }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to delete this internship.");
      }

      await loadInternships();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Internship deletion failed."
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function toggleVisibility(internship: Internship) {
    setActionError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/internships/admin/${internship.id}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            is_published: !internship.is_published,
          }),
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          typeof result?.detail === "string"
            ? result.detail
            : "Unable to update internship visibility."
        );
      }

      const updated = result as Internship;

      setInternships((current) =>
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
          <h1>Internships<span>.</span></h1>
          <p>Manage your professional training, internship experience and supporting documents.</p>
        </div>

        <div className="projects-heading-actions">
          <button
            className="admin-refresh-button"
            onClick={() => {
              setIsRefreshing(true);
              void loadInternships();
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
            Add Internship
          </button>
        </div>
      </section>

      <section className="projects-summary">
        <div className="projects-summary-icon">
          <BriefcaseBusiness size={21} />
        </div>
        <div>
          <strong>{isLoading ? "—" : internships.length}</strong>
          <span>Total internships</span>
        </div>
        <div className="projects-summary-divider" />
        <div>
          <strong>
            {isLoading ? "—" : internships.filter((item) => item.is_published).length}
          </strong>
          <span>Published</span>
        </div>
        <div className="projects-summary-divider" />
        <div>
          <strong>
            {isLoading ? "—" : internships.filter((item) => !item.is_published).length}
          </strong>
          <span>Drafts</span>
        </div>
      </section>

      {error && (
        <div className="admin-data-error" role="alert">
          {error}
          <button onClick={() => void loadInternships()}>Try again</button>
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
            <h2>All Internships</h2>
            <p>Manage organizations, roles, experience details and publication.</p>
          </div>
          <span className="inquiries-total-chip">
            {filteredInternships.length}{" "}
            {filteredInternships.length === 1 ? "internship" : "internships"}
          </span>
        </div>

        <div className="inquiries-toolbar projects-toolbar">
          <label className="inquiries-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search organization, role or location..."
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
              Loading internships...
            </div>
          ) : filteredInternships.length === 0 ? (
            <div className="projects-state">
              <BriefcaseBusiness size={30} />
              <strong>No internships found</strong>
              <span>Try another search or add an internship.</span>
            </div>
          ) : (
            filteredInternships.map((internship) => (
              <article className="projects-item" key={internship.id}>
                <div className="projects-item-main">
                  <div className="projects-item-icon">
                    <BriefcaseBusiness size={20} />
                  </div>

                  <div className="projects-item-info">
                    <div className="projects-item-title">
                      <h3>{internship.organization}</h3>
                    </div>
                    <p>{internship.role}</p>
                    <div className="projects-item-meta">
                      <span>
                        {formatDate(internship.start_date)} – {formatDate(internship.end_date)}
                      </span>
                      {internship.location && (
                        <span>{internship.location}</span>
                      )}
                      <span>Order: {internship.display_order}</span>
                      <span className={internship.is_published ? "is-published" : "is-draft"}>
                        {internship.is_published ? "Published" : "Draft"}
                      </span>
                      {internship.supporting_file_name && (
                        <span>File attached</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="projects-item-actions">
                  <button
                    type="button"
                    title={internship.is_published ? "Unpublish" : "Publish"}
                    aria-label={internship.is_published ? "Unpublish internship" : "Publish internship"}
                    onClick={() => void toggleVisibility(internship)}
                  >
                    {internship.is_published ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>

                  <button
                    type="button"
                    title="Edit internship"
                    aria-label={`Edit ${internship.organization}`}
                    onClick={() => openEditModal(internship)}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    type="button"
                    className="projects-delete-button"
                    title="Delete internship"
                    aria-label={`Delete ${internship.organization}`}
                    disabled={deletingId === internship.id}
                    onClick={() => void deleteInternship(internship)}
                  >
                    {deletingId === internship.id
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
            if (event.target === event.currentTarget && !isSaving && !isRemovingFile) {
              setModalOpen(false);
            }
          }}
        >
          <section
            className="projects-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="internship-modal-title"
          >
            <header className="projects-modal-header">
              <div>
                <span className="admin-eyebrow">INTERNSHIP CONTENT</span>
                <h2 id="internship-modal-title">
                  {editingInternship ? "Edit Internship" : "Add New Internship"}
                </h2>
                <p>Maintain your professional experience displayed on the portfolio.</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={isSaving || isRemovingFile}
                aria-label="Close internship form"
              >
                <X size={20} />
              </button>
            </header>

            <form className="projects-form" onSubmit={saveInternship}>
              {actionError && (
                <div className="admin-inline-error" role="alert">
                  {actionError}
                </div>
              )}

              <div className="projects-form-section">
                <h3>Internship Information</h3>
                <div className="projects-form-grid">
                  <label className="projects-field">
                    <span>Organization *</span>
                    <input
                      required
                      minLength={2}
                      maxLength={200}
                      value={form.organization}
                      onChange={(e) => updateField("organization", e.target.value)}
                      placeholder="e.g. East Central Railway"
                    />
                  </label>

                  <label className="projects-field">
                    <span>Role / Designation *</span>
                    <input
                      required
                      minLength={2}
                      maxLength={200}
                      value={form.role}
                      onChange={(e) => updateField("role", e.target.value)}
                      placeholder="e.g. Technical Intern"
                    />
                  </label>

                  <label className="projects-field">
                    <span>Start date *</span>
                    <input
                      required
                      type="date"
                      value={form.start_date}
                      onChange={(e) => updateField("start_date", e.target.value)}
                    />
                  </label>

                  <label className="projects-field">
                    <span>End date</span>
                    <input
                      type="date"
                      min={form.start_date || undefined}
                      value={form.end_date}
                      onChange={(e) => updateField("end_date", e.target.value)}
                    />
                    <small>Leave empty if the internship is ongoing.</small>
                  </label>

                  <label className="projects-field projects-field-full">
                    <span>Location</span>
                    <input
                      maxLength={200}
                      value={form.location}
                      onChange={(e) => updateField("location", e.target.value)}
                      placeholder="e.g. Muzaffarpur, Bihar (optional)"
                    />
                  </label>

                  <label className="projects-field projects-field-full">
                    <span>Description *</span>
                    <textarea
                      required
                      minLength={2}
                      rows={5}
                      value={form.description}
                      onChange={(e) => updateField("description", e.target.value)}
                      placeholder="Describe your responsibilities, training and key learning outcomes..."
                    />
                  </label>

                  <label className="projects-field projects-field-full">
                    <span>Technologies / Skills</span>
                    <textarea
                      rows={3}
                      value={form.technologies}
                      onChange={(e) => updateField("technologies", e.target.value)}
                      placeholder={"Enter one skill per line (optional)\nExample: LAN\nWAN\nNetwork Topology"}
                    />
                    <small>Optional. Each line will appear as a separate tag on the portfolio.</small>
                  </label>
                </div>
              </div>

              <div className="projects-form-section">
                <h3>Supporting Document</h3>
                <div className="projects-form-grid">
                  <label className="projects-field projects-field-full">
                    <span>Internship Certificate / Supporting File</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;

                        if (file && file.size > 10 * 1024 * 1024) {
                          setActionError("File size must not exceed 10 MB.");
                          e.target.value = "";
                          setSelectedFile(null);
                          return;
                        }

                        setActionError("");
                        setSelectedFile(file);
                      }}
                    />
                    <small>Optional. PDF, JPG, PNG or WebP. Maximum file size: 10 MB.</small>

                    {selectedFile && (
                      <small>Selected file: {selectedFile.name}</small>
                    )}

                    {!selectedFile && editingInternship?.supporting_file_name && (
                      <>
                        <small>
                          Current file: {editingInternship.supporting_file_name}
                        </small>
                        <a
                          href={`${API_BASE_URL}/api/v1/internships/admin/${editingInternship.id}/file`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="admin-button admin-button-secondary"
                        >
                          <FileText size={15} />
                          View Current File
                        </a>
                      </>
                    )}

                    {editingInternship?.supporting_file_name && (
                      <button
                        type="button"
                        className="admin-button admin-button-secondary"
                        disabled={isSaving || isRemovingFile}
                        onClick={() => void removeSupportingFile()}
                      >
                        {isRemovingFile ? "Removing..." : "Remove current file"}
                      </button>
                    )}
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
                      onChange={(e) =>
                        updateField("display_order", Math.max(0, Number(e.target.value)))
                      }
                    />
                  </label>

                  <div className="projects-toggle-group">
                    <label>
                      <input
                        type="checkbox"
                        checked={form.is_published}
                        onChange={(e) => updateField("is_published", e.target.checked)}
                      />
                      <span>
                        <strong>Published</strong>
                        <small>Make this internship visible publicly.</small>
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
                  disabled={isSaving || isRemovingFile}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="projects-primary-button"
                  disabled={isSaving || isRemovingFile}
                >
                  {isSaving
                    ? <LoaderCircle size={16} className="admin-spin" />
                    : <Plus size={16} />}
                  {isSaving
                    ? "Saving..."
                    : editingInternship
                      ? "Save Changes"
                      : "Create Internship"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default function AdminInternshipsPage() {
  return (
    <AdminShell>
      <InternshipManagementContent />
    </AdminShell>
  );
}
