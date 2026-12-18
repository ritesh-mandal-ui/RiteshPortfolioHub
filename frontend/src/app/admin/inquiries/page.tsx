"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  RefreshCw,
  Eye,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
  Inbox,
  Filter,
  Mail,
  CalendarDays,
  BriefcaseBusiness,
  IndianRupee,
  LoaderCircle,
} from "lucide-react";

import AdminShell from "@/components/admin/AdminShell";
import { API_BASE_URL } from "@/lib/api";

type InquiryStatus =
  | "new"
  | "contacted"
  | "in_progress"
  | "completed"
  | "rejected";

type Inquiry = {
  id: number;
  name: string;
  email: string;
  service: string;
  budget: string;
  details: string;
  status: InquiryStatus;
  created_at: string;
};

type InquiryListResponse = {
  items: Inquiry[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
};

const STATUS_OPTIONS: { value: InquiryStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
];

const SERVICE_OPTIONS = [
  "Landing Page Development",
  "Business / Portfolio Website",
  "Full-Stack Web Application",
  "Backend & REST API Development",
  "Machine Learning Solutions",
  "Computer Vision / Deep Learning",
  "AI Chatbot & RAG Applications",
  "Power BI Dashboard Development",
  "Data Analysis & Visualization",
];

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatStatus(status: InquiryStatus) {
  return status.replace("_", " ");
}

function InquiriesContent() {
  const router = useRouter();

  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  const loadInquiries = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: "10",
    });

    if (debouncedSearch) {
      params.set("search", debouncedSearch);
    }

    if (statusFilter) {
      params.set("status", statusFilter);
    }

    if (serviceFilter) {
      params.set("service", serviceFilter);
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/inquiries?${params.toString()}`,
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
        throw new Error("Unable to load inquiries. Please try again.");
      }

      const data: InquiryListResponse = await response.json();

      setInquiries(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading inquiries."
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [page, debouncedSearch, statusFilter, serviceFilter, router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadInquiries();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadInquiries]);

  async function refreshInquiries() {
    setIsRefreshing(true);
    setActionError("");
    await loadInquiries();
  }

  async function openInquiry(id: number) {
    setIsDetailLoading(true);
    setActionError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/inquiries/${id}`,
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
        throw new Error("Unable to load inquiry details.");
      }

      const data: Inquiry = await response.json();
      setSelectedInquiry(data);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to open this inquiry."
      );
    } finally {
      setIsDetailLoading(false);
    }
  }

  async function updateStatus(id: number, nextStatus: InquiryStatus) {
    setUpdatingId(id);
    setActionError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/inquiries/${id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to update inquiry status.");
      }

      const updated: Inquiry = await response.json();

      setInquiries((current) =>
        current.map((item) => item.id === id ? updated : item)
      );

      setSelectedInquiry((current) =>
        current?.id === id ? updated : current
      );

      await loadInquiries();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Status update failed."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function deleteInquiry(id: number) {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete inquiry #${id}? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(id);
    setActionError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/inquiries/${id}`,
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
        throw new Error("Unable to delete this inquiry.");
      }

      if (selectedInquiry?.id === id) {
        setSelectedInquiry(null);
      }

      if (inquiries.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadInquiries();
      }
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Delete operation failed."
      );
    } finally {
      setDeletingId(null);
    }
  }

  const startItem = total === 0 ? 0 : (page - 1) * 10 + 1;
  const endItem = Math.min(page * 10, total);

  return (
    <div className="admin-content">
      <section className="admin-page-heading inquiries-heading">
        <div>
          <span className="admin-eyebrow">CLIENT MANAGEMENT</span>
          <h1>Inquiries<span>.</span></h1>
          <p>Review project requests, manage client conversations and track progress.</p>
        </div>

        <button
          className="admin-refresh-button"
          onClick={refreshInquiries}
          disabled={isLoading || isRefreshing}
        >
          <RefreshCw
            size={15}
            className={isRefreshing ? "admin-spin" : ""}
          />
          Refresh
        </button>
      </section>

      <section className="inquiries-summary">
        <div>
          <span className="inquiries-summary-icon">
            <Inbox size={19} />
          </span>
          <div>
            <strong>{isLoading ? "—" : total.toLocaleString("en-IN")}</strong>
            <span>Matching inquiries</span>
          </div>
        </div>

        <p>Manage every client request from one workspace.</p>
      </section>

      {error && (
        <div className="admin-data-error" role="alert">
          {error}
          <button onClick={refreshInquiries}>Try again</button>
        </div>
      )}

      {actionError && (
        <div className="admin-inline-error" role="alert">
          {actionError}
          <button
            type="button"
            onClick={() => setActionError("")}
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <section className="inquiries-panel">
        <div className="inquiries-panel-heading">
          <div>
            <h2>All Project Inquiries</h2>
            <p>Search, filter and manage incoming client requests.</p>
          </div>
          <span className="inquiries-total-chip">
            {total} {total === 1 ? "request" : "requests"}
          </span>
        </div>

        <div className="inquiries-toolbar">
          <label className="inquiries-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search name, email or project details..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </label>

          <label className="inquiries-filter">
            <Filter size={15} />
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="inquiries-filter inquiries-service-filter">
            <BriefcaseBusiness size={15} />
            <select
              value={serviceFilter}
              onChange={(event) => {
                setServiceFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All services</option>
              {SERVICE_OPTIONS.map((service) => (
                <option key={service} value={service}>
                  {service}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="inquiries-table-wrap">
          <table className="inquiries-table">
            <thead>
              <tr>
                <th>CLIENT</th>
                <th>SERVICE</th>
                <th>BUDGET</th>
                <th>STATUS</th>
                <th>RECEIVED</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6}>
                    <div className="inquiries-table-state">
                      <LoaderCircle size={22} className="admin-spin" />
                      Loading inquiries...
                    </div>
                  </td>
                </tr>
              ) : inquiries.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="inquiries-table-state inquiries-empty">
                      <Inbox size={30} />
                      <strong>No inquiries found</strong>
                      <span>
                        Try changing your search or filter criteria.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                inquiries.map((inquiry) => (
                  <tr key={inquiry.id}>
                    <td>
                      <div className="inquiries-client">
                        <span className="admin-inquiry-avatar">
                          {inquiry.name.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <strong>{inquiry.name}</strong>
                          <span>{inquiry.email}</span>
                          <small>#{inquiry.id}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="inquiries-service-name">
                        {inquiry.service}
                      </span>
                    </td>

                    <td>
                      <span className="inquiries-budget">
                        {inquiry.budget}
                      </span>
                    </td>

                    <td>
                      <span className={`admin-status-badge ${inquiry.status}`}>
                        {formatStatus(inquiry.status)}
                      </span>
                    </td>

                    <td>
                      <span className="inquiries-date">
                        {formatDate(inquiry.created_at)}
                      </span>
                    </td>

                    <td>
                      <div className="inquiries-actions">
                        <button
                          type="button"
                          title="View details"
                          aria-label={`View inquiry ${inquiry.id}`}
                          onClick={() => void openInquiry(inquiry.id)}
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          className="inquiries-delete-action"
                          title="Delete inquiry"
                          aria-label={`Delete inquiry ${inquiry.id}`}
                          disabled={deletingId === inquiry.id}
                          onClick={() => void deleteInquiry(inquiry.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="inquiries-pagination">
          <span>
            Showing {startItem}–{endItem} of {total}
          </span>

          <div>
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              aria-label="Previous page"
            >
              <ChevronLeft size={17} />
            </button>

            <span>
              Page {page} of {Math.max(totalPages, 1)}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((current) => current + 1)}
              aria-label="Next page"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>

      {isDetailLoading && (
        <div className="inquiries-modal-overlay">
          <div className="inquiries-modal-loading">
            <LoaderCircle size={24} className="admin-spin" />
            Loading inquiry details...
          </div>
        </div>
      )}

      {selectedInquiry && (
        <div
          className="inquiries-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedInquiry(null);
            }
          }}
        >
          <section
            className="inquiries-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inquiry-detail-title"
          >
            <div className="inquiries-detail-header">
              <div>
                <span className="admin-eyebrow">INQUIRY #{selectedInquiry.id}</span>
                <h2 id="inquiry-detail-title">Project Details</h2>
                <p>Review the client&apos;s submitted project information.</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedInquiry(null)}
                aria-label="Close details"
              >
                <X size={19} />
              </button>
            </div>

            <div className="inquiries-detail-content">
              <div className="inquiries-detail-person">
                <span className="admin-inquiry-avatar">
                  {selectedInquiry.name.charAt(0).toUpperCase()}
                </span>
                <div>
                  <strong>{selectedInquiry.name}</strong>
                  <span>{selectedInquiry.email}</span>
                </div>
              </div>

              <div className="inquiries-detail-grid">
                <div>
                  <span><BriefcaseBusiness size={14} /> SERVICE</span>
                  <strong>{selectedInquiry.service}</strong>
                </div>

                <div>
                  <span><IndianRupee size={14} /> BUDGET</span>
                  <strong>{selectedInquiry.budget}</strong>
                </div>

                <div>
                  <span><CalendarDays size={14} /> RECEIVED</span>
                  <strong>{formatDate(selectedInquiry.created_at)}</strong>
                </div>

                <div>
                  <span><Inbox size={14} /> REFERENCE</span>
                  <strong>#{selectedInquiry.id}</strong>
                </div>
              </div>

              <div className="inquiries-project-description">
                <span>PROJECT DESCRIPTION</span>
                <p>{selectedInquiry.details}</p>
              </div>

              <div className="inquiries-status-editor">
                <label htmlFor="inquiry-status-select">Update inquiry status</label>
                <select
                  id="inquiry-status-select"
                  value={selectedInquiry.status}
                  disabled={updatingId === selectedInquiry.id}
                  onChange={(event) =>
                    void updateStatus(
                      selectedInquiry.id,
                      event.target.value as InquiryStatus
                    )
                  }
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {updatingId === selectedInquiry.id && (
                  <span className="inquiries-saving-label">Saving...</span>
                )}
              </div>
            </div>

            <div className="inquiries-detail-footer">
              <a href={`mailto:${selectedInquiry.email}`}>
                <Mail size={16} />
                Reply via Email
              </a>

              <button
                type="button"
                onClick={() => setSelectedInquiry(null)}
              >
                Close Details
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default function AdminInquiriesPage() {
  return (
    <AdminShell>
      <InquiriesContent />
    </AdminShell>
  );
}

