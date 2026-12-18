"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Search, RefreshCw, Plus, Pencil, Trash2, X, Award,
  ExternalLink, Eye, EyeOff, LoaderCircle,
} from "lucide-react";

import AdminShell from "@/components/admin/AdminShell";
import { API_BASE_URL } from "@/lib/api";

type Certificate = {
  id: number;
  title: string;
  issuer: string;
  issue_date: string;
  credential_id: string | null;
  credential_url: string | null;
  description: string | null;
  is_published: boolean;
  display_order: number;
  created_at: string;
  certificate_file_url: string | null;
  certificate_file_type: string | null;
  certificate_file_name: string | null;
  updated_at: string;
};

type CertificateForm = {
  title: string;
  issuer: string;
  issue_date: string;
  credential_id: string;
  credential_url: string;
  description: string;
  is_published: boolean;
  display_order: number;
};

const EMPTY_FORM: CertificateForm = {
  title: "",
  issuer: "",
  issue_date: "",
  credential_id: "",
  credential_url: "",
  description: "",
  is_published: true,
  display_order: 0,
};

function toForm(certificate: Certificate): CertificateForm {
  return {
    title: certificate.title,
    issuer: certificate.issuer,
    issue_date: certificate.issue_date,
    credential_id: certificate.credential_id ?? "",
    credential_url: certificate.credential_url ?? "",
    description: certificate.description ?? "",
    is_published: certificate.is_published,
    display_order: certificate.display_order,
  };
}

function toPayload(form: CertificateForm) {
  return {
    ...form,
    title: form.title.trim(),
    issuer: form.issuer.trim(),
    credential_id: form.credential_id.trim() || null,
    credential_url: form.credential_url.trim() || null,
    description: form.description.trim() || null,
  };
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function CertificateManagementContent() {
  const router = useRouter();

  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [search, setSearch] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCertificate, setEditingCertificate] =
    useState<Certificate | null>(null);
  const [form, setForm] = useState<CertificateForm>(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isRemovingFile, setIsRemovingFile] = useState(false);

  const loadCertificates = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/certificates/admin/list`,
        { credentials: "include", cache: "no-store" }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load certificates. Please try again.");
      }

      const data: Certificate[] = await response.json();
      setCertificates(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load certificates."
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadCertificates(), 0);
    return () => window.clearTimeout(timer);
  }, [loadCertificates]);

  const filteredCertificates = useMemo(() => {
    const query = search.trim().toLowerCase();

    return certificates.filter((certificate) => {
      const matchesSearch =
        !query ||
        certificate.title.toLowerCase().includes(query) ||
        certificate.issuer.toLowerCase().includes(query) ||
        (certificate.credential_id ?? "").toLowerCase().includes(query);

      const matchesVisibility =
        !visibilityFilter ||
        (visibilityFilter === "published" && certificate.is_published) ||
        (visibilityFilter === "unpublished" && !certificate.is_published);

      return matchesSearch && matchesVisibility;
    });
  }, [certificates, search, visibilityFilter]);

  function openCreateModal() {
    setEditingCertificate(null);
    setForm({
      ...EMPTY_FORM,
      display_order: certificates.length + 1,
    });
    setSelectedFile(null);
    setActionError("");
    setModalOpen(true);
  }

  function openEditModal(certificate: Certificate) {
    setEditingCertificate(certificate);
    setForm(toForm(certificate));
    setSelectedFile(null);
    setActionError("");
    setModalOpen(true);
  }

  function updateField<K extends keyof CertificateForm>(
    key: K,
    value: CertificateForm[K]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveCertificate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (selectedFile && selectedFile.size > 10 * 1024 * 1024) {
      setActionError("File size must not exceed 10 MB.");
      return;
    }

    setIsSaving(true);
    setActionError("");

    const isEditing = editingCertificate !== null;
    const url = isEditing
      ? `${API_BASE_URL}/api/v1/certificates/admin/${editingCertificate.id}`
      : `${API_BASE_URL}/api/v1/certificates`;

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
            : "Unable to save certificate. Please check the entered information.";
        throw new Error(message);
      }

      const savedCertificate = result as Certificate;

      if (selectedFile) {
        const uploadData = new FormData();
        uploadData.append("file", selectedFile);

        const uploadResponse = await fetch(
          `${API_BASE_URL}/api/v1/certificates/admin/${savedCertificate.id}/file`,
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
              : "Certificate saved, but file upload failed. Please retry.";
          setEditingCertificate(savedCertificate);
          await loadCertificates();
          throw new Error(message);
        }
      }

      setSelectedFile(null);
      setModalOpen(false);
      setEditingCertificate(null);
      await loadCertificates();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Certificate save failed."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function removeCertificateFile() {
    if (!editingCertificate) return;

    const confirmed = window.confirm(
      "Remove the uploaded certificate file? This will not delete the certificate record."
    );
    if (!confirmed) return;

    setIsRemovingFile(true);
    setActionError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/certificates/admin/${editingCertificate.id}/file`,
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
            : "Unable to remove certificate file."
        );
      }

      setEditingCertificate((current) =>
        current
          ? {
              ...current,
              certificate_file_url: null,
              certificate_file_type: null,
              certificate_file_name: null,
            }
          : null
      );
      setSelectedFile(null);
      await loadCertificates();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Certificate file removal failed."
      );
    } finally {
      setIsRemovingFile(false);
    }
  }

  async function deleteCertificate(certificate: Certificate) {
    const confirmed = window.confirm(
      `Permanently delete "${certificate.title}"? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(certificate.id);
    setActionError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/certificates/admin/${certificate.id}`,
        { method: "DELETE", credentials: "include" }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to delete this certificate.");
      }

      await loadCertificates();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Certificate deletion failed."
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function toggleVisibility(certificate: Certificate) {
    setActionError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/certificates/admin/${certificate.id}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            is_published: !certificate.is_published,
          }),
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to update certificate visibility.");
      }

      const updated: Certificate = await response.json();

      setCertificates((current) =>
        current.map((item) =>
          item.id === updated.id ? updated : item
        )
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
          <h1>Certificates<span>.</span></h1>
          <p>Manage your certifications, credentials and achievements.</p>
        </div>

        <div className="projects-heading-actions">
          <button
            className="admin-refresh-button"
            onClick={() => {
              setIsRefreshing(true);
              void loadCertificates();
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
            Add Certificate
          </button>
        </div>
      </section>

      <section className="projects-summary">
        <div className="projects-summary-icon">
          <Award size={21} />
        </div>
        <div>
          <strong>{isLoading ? "—" : certificates.length}</strong>
          <span>Total certificates</span>
        </div>
        <div className="projects-summary-divider" />
        <div>
          <strong>
            {isLoading ? "—" : certificates.filter((c) => c.is_published).length}
          </strong>
          <span>Published</span>
        </div>
        <div className="projects-summary-divider" />
        <div>
          <strong>
            {isLoading ? "—" : certificates.filter((c) => !c.is_published).length}
          </strong>
          <span>Drafts</span>
        </div>
      </section>

      {error && (
        <div className="admin-data-error" role="alert">
          {error}
          <button onClick={() => void loadCertificates()}>Try again</button>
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
            <h2>All Certificates</h2>
            <p>Manage certificate details, verification and publication.</p>
          </div>
          <span className="inquiries-total-chip">
            {filteredCertificates.length}{" "}
            {filteredCertificates.length === 1 ? "certificate" : "certificates"}
          </span>
        </div>

        <div className="inquiries-toolbar projects-toolbar">
          <label className="inquiries-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search title, issuer or credential ID..."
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
              Loading certificates...
            </div>
          ) : filteredCertificates.length === 0 ? (
            <div className="projects-state">
              <Award size={30} />
              <strong>No certificates found</strong>
              <span>Try another search or add a certificate.</span>
            </div>
          ) : (
            filteredCertificates.map((certificate) => (
              <article className="projects-item" key={certificate.id}>
                <div className="projects-item-main">
                  <div className="projects-item-icon">
                    <Award size={20} />
                  </div>

                  <div className="projects-item-info">
                    <div className="projects-item-title">
                      <h3>{certificate.title}</h3>
                    </div>
                    <p>{certificate.issuer}</p>
                    <div className="projects-item-meta">
                      <span>Issued: {formatDate(certificate.issue_date)}</span>
                      {certificate.credential_id && (
                        <span>ID: {certificate.credential_id}</span>
                      )}
                      <span>Order: {certificate.display_order}</span>
                      <span className={certificate.is_published ? "is-published" : "is-draft"}>
                        {certificate.is_published ? "Published" : "Draft"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="projects-item-actions">
                  {certificate.credential_url && (
                    <a
                      href={certificate.credential_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Verify credential"
                      aria-label={`Verify ${certificate.title}`}
                    >
                      <ExternalLink size={16} />
                    </a>
                  )}

                  <button
                    type="button"
                    title={certificate.is_published ? "Unpublish" : "Publish"}
                    aria-label={certificate.is_published ? "Unpublish certificate" : "Publish certificate"}
                    onClick={() => void toggleVisibility(certificate)}
                  >
                    {certificate.is_published ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>

                  <button
                    type="button"
                    title="Edit certificate"
                    aria-label={`Edit ${certificate.title}`}
                    onClick={() => openEditModal(certificate)}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    type="button"
                    className="projects-delete-button"
                    title="Delete certificate"
                    aria-label={`Delete ${certificate.title}`}
                    disabled={deletingId === certificate.id}
                    onClick={() => void deleteCertificate(certificate)}
                  >
                    {deletingId === certificate.id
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
            aria-labelledby="certificate-modal-title"
          >
            <header className="projects-modal-header">
              <div>
                <span className="admin-eyebrow">CERTIFICATE CONTENT</span>
                <h2 id="certificate-modal-title">
                  {editingCertificate ? "Edit Certificate" : "Add New Certificate"}
                </h2>
                <p>Maintain the credentials displayed on your portfolio.</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={isSaving}
                aria-label="Close certificate form"
              >
                <X size={20} />
              </button>
            </header>

            <form className="projects-form" onSubmit={saveCertificate}>
              {actionError && (
                <div className="admin-inline-error" role="alert">
                  {actionError}
                </div>
              )}

              <div className="projects-form-section">
                <h3>Certificate Information</h3>
                <div className="projects-form-grid">
                  <label className="projects-field">
                    <span>Certificate title *</span>
                    <input
                      required
                      minLength={2}
                      maxLength={200}
                      value={form.title}
                      onChange={(e) => updateField("title", e.target.value)}
                      placeholder="e.g. Python for Data Science"
                    />
                  </label>

                  <label className="projects-field">
                    <span>Issuing organization *</span>
                    <input
                      required
                      minLength={2}
                      maxLength={200}
                      value={form.issuer}
                      onChange={(e) => updateField("issuer", e.target.value)}
                      placeholder="e.g. Coursera"
                    />
                  </label>

                  <label className="projects-field">
                    <span>Issue date *</span>
                    <input
                      required
                      type="date"
                      value={form.issue_date}
                      onChange={(e) => updateField("issue_date", e.target.value)}
                    />
                  </label>

                  <label className="projects-field">
                    <span>Credential ID</span>
                    <input
                      maxLength={200}
                      value={form.credential_id}
                      onChange={(e) => updateField("credential_id", e.target.value)}
                      placeholder="Certificate ID (optional)"
                    />
                  </label>

                  <label className="projects-field projects-field-full">
                    <span>Credential verification URL</span>
                    <input
                      type="url"
                      maxLength={500}
                      value={form.credential_url}
                      onChange={(e) => updateField("credential_url", e.target.value)}
                      placeholder="https://... (optional)"
                    />
                    <small>External verification link for this credential (optional).</small>
                  </label>

                  <label className="projects-field projects-field-full">
                    <span>Certificate File (PDF, JPG, PNG, WebP)</span>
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
                    <small>Maximum file size: 10 MB.</small>
                    {selectedFile && (
                      <small>Selected file: {selectedFile.name}</small>
                    )}
                    {!selectedFile && editingCertificate?.certificate_file_name && (
                      <>
                        <small>
                          Current file: {editingCertificate.certificate_file_name}
                        </small>
                        <a
                          href={`${API_BASE_URL}/api/v1/certificates/admin/${editingCertificate.id}/file`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="admin-button admin-button-secondary"
                        >
                          View Current Certificate
                        </a>
                      </>
                    )}
                    {editingCertificate?.certificate_file_name && (
                      <button
                        type="button"
                        className="admin-button admin-button-secondary"
                        disabled={isSaving || isRemovingFile}
                        onClick={removeCertificateFile}
                      >
                        {isRemovingFile ? "Removing..." : "Remove current file"}
                      </button>
                    )}
                  </label>

                  <label className="projects-field projects-field-full">
                    <span>Description</span>
                    <textarea
                      rows={4}
                      maxLength={5000}
                      value={form.description}
                      onChange={(e) => updateField("description", e.target.value)}
                      placeholder="What did you learn or accomplish?"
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
                        checked={form.is_published}
                        onChange={(e) => updateField("is_published", e.target.checked)}
                      />
                      <span>
                        <strong>Published</strong>
                        <small>Make this certificate visible publicly.</small>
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
                  {isSaving
                    ? "Saving..."
                    : editingCertificate
                      ? "Save Changes"
                      : "Create Certificate"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default function AdminCertificatesPage() {
  return (
    <AdminShell>
      <CertificateManagementContent />
    </AdminShell>
  );
}
