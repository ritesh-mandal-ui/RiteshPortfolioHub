"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Upload,
  RefreshCw,
  Trash2,
  ExternalLink,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";

import AdminShell from "@/components/admin/AdminShell";
import { API_BASE_URL } from "@/lib/api";

type ResumeMetadata = {
  available: boolean;
  file_name?: string;
  file_size?: number;
  content_type?: string;
  updated_at?: string | null;
};

function formatFileSize(bytes?: number) {
  if (bytes === undefined) return "Unknown size";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(value?: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function ResumeManagementContent() {
  const router = useRouter();

  const [resume, setResume] = useState<ResumeMetadata | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadResume = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/resume/admin`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load resume information.");
      }

      const data: ResumeMetadata = await response.json();
      setResume(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load resume information."
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadResume(), 0);
    return () => window.clearTimeout(timer);
  }, [loadResume]);

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedFile || isUploading) return;

    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a PDF file.");
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("Resume size must not exceed 10 MB.");
      return;
    }

    setIsUploading(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(
        `${API_BASE_URL}/api/v1/resume/admin/upload`,
        {
          method: "POST",
          credentials: "include",
          body: formData,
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
            : "Resume upload failed."
        );
      }

      setResume(result as ResumeMetadata);
      setSelectedFile(null);
      const input = document.getElementById("resume-file-input") as HTMLInputElement | null;
      if (input) input.value = "";
      setSuccess("Resume uploaded successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Resume upload failed."
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function handleRemove() {
    if (!resume?.available || isRemoving) return;

    const confirmed = window.confirm(
      "Remove the current resume? The public Download CV button will no longer be available."
    );

    if (!confirmed) return;

    setIsRemoving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/resume/admin/file`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(
          typeof result?.detail === "string"
            ? result.detail
            : "Unable to remove the resume."
        );
      }

      setResume({ available: false });
      setSelectedFile(null);
      setSuccess("Resume removed successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Resume removal failed."
      );
    } finally {
      setIsRemoving(false);
    }
  }

  return (
    <div className="admin-content">
      <section className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">PORTFOLIO CONTENT</span>
          <h1>Resume<span>.</span></h1>
          <p>Manage the CV displayed on your public portfolio.</p>
        </div>

        <button
          type="button"
          className="admin-refresh-button"
          onClick={() => {
            setIsRefreshing(true);
            void loadResume();
          }}
          disabled={isRefreshing || isLoading}
        >
          {isRefreshing
            ? <LoaderCircle size={15} className="admin-spin" />
            : <RefreshCw size={15} />}
          Refresh
        </button>
      </section>

      {error && (
        <div className="admin-inline-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="admin-resume-success" role="status">
          <CheckCircle2 size={16} />
          {success}
        </div>
      )}

      <section className="projects-form-section admin-resume-card">
        <div className="admin-resume-section-heading">
          <div>
            <h3>Current Resume</h3>
            <p>One active PDF is used for the public Download CV link.</p>
          </div>
          <FileText size={23} />
        </div>

        {isLoading ? (
          <p className="admin-resume-muted">Loading resume information...</p>
        ) : resume?.available ? (
          <div className="admin-resume-current">
            <div className="admin-resume-file-icon">
              <FileText size={25} />
            </div>
            <div className="admin-resume-file-details">
              <strong>{resume.file_name}</strong>
              <span>
                {formatFileSize(resume.file_size)} ? PDF document
              </span>
              <span>Last updated: {formatDate(resume.updated_at)}</span>
            </div>
            <span className="admin-resume-status">
              <CheckCircle2 size={14} />
              Active
            </span>
          </div>
        ) : (
          <div className="admin-resume-empty">
            <FileText size={30} />
            <strong>No resume uploaded</strong>
            <span>Upload your PDF to enable the public Download CV option.</span>
          </div>
        )}

        {resume?.available && (
          <div className="admin-resume-actions">
            <a
              href={`${API_BASE_URL}/api/v1/resume/admin/file`}
              target="_blank"
              rel="noopener noreferrer"
              className="admin-button admin-button-secondary"
            >
              <ExternalLink size={15} />
              Preview Current Resume
            </a>

            <button
              type="button"
              className="admin-button admin-button-secondary admin-resume-remove"
              onClick={handleRemove}
              disabled={isRemoving || isUploading}
            >
              {isRemoving
                ? <LoaderCircle size={15} className="admin-spin" />
                : <Trash2 size={15} />}
              {isRemoving ? "Removing..." : "Remove Resume"}
            </button>
          </div>
        )}
      </section>

      <section className="projects-form-section admin-resume-card">
        <div className="admin-resume-section-heading">
          <div>
            <h3>{resume?.available ? "Replace Resume" : "Upload Resume"}</h3>
            <p>
              Select a PDF file. Uploading a new file replaces the active resume.
            </p>
          </div>
          <Upload size={22} />
        </div>

        <form onSubmit={handleUpload}>
          <label className="projects-field admin-resume-upload-field">
            <span>Resume PDF</span>
            <input
              id="resume-file-input"
              type="file"
              accept=".pdf,application/pdf"
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                setError("");
                setSuccess("");

                if (file && file.size > 10 * 1024 * 1024) {
                  setError("Resume size must not exceed 10 MB.");
                  event.target.value = "";
                  setSelectedFile(null);
                  return;
                }

                setSelectedFile(file);
              }}
              disabled={isUploading || isRemoving}
            />
            <small>PDF only ? Maximum file size: 10 MB.</small>
            {selectedFile && (
              <small>
                Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
              </small>
            )}
          </label>

          <div className="admin-resume-upload-footer">
            <button
              type="submit"
              className="projects-primary-button"
              disabled={!selectedFile || isUploading || isRemoving}
            >
              {isUploading
                ? <LoaderCircle size={16} className="admin-spin" />
                : <Upload size={16} />}
              {isUploading
                ? "Uploading..."
                : resume?.available
                  ? "Replace Resume"
                  : "Upload Resume"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function AdminResumePage() {
  return (
    <AdminShell>
      <ResumeManagementContent />
    </AdminShell>
  );
}
