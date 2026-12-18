"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Inbox,
  MessageSquare,
  Clock3,
  CheckCircle2,
  PhoneCall,
  XCircle,
  ArrowUpRight,
  RefreshCw,
  Users,
  TrendingUp,
  BriefcaseBusiness,
} from "lucide-react";

import AdminShell from "@/components/admin/AdminShell";
import { API_BASE_URL } from "@/lib/api";

type InquiryStats = {
  total: number;
  new: number;
  contacted: number;
  in_progress: number;
  completed: number;
  rejected: number;
};

type Inquiry = {
  id: number;
  name: string;
  email: string;
  service: string;
  budget: string;
  status: string;
  created_at: string;
};

type InquiryList = {
  items: Inquiry[];
  total: number;
};

type MonthlyInquiry = {
  month: string;
  label: string;
  total: number;
};

type ServiceInquiry = {
  service: string;
  total: number;
};

type InquiryAnalytics = {
  monthly: MonthlyInquiry[];
  services: ServiceInquiry[];
};

const initialStats: InquiryStats = {
  total: 0,
  new: 0,
  contacted: 0,
  in_progress: 0,
  completed: 0,
  rejected: 0,
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatStatus(value: string) {
  return value.replace("_", " ");
}

function DashboardContent() {
  const router = useRouter();

  const [stats, setStats] = useState<InquiryStats>(initialStats);
  const [recent, setRecent] = useState<Inquiry[]>([]);
  const [analytics, setAnalytics] = useState<InquiryAnalytics>({
    monthly: [],
    services: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const [statsResponse, inquiriesResponse, analyticsResponse] =
        await Promise.all([
          fetch(`${API_BASE_URL}/api/v1/inquiries/stats`, {
            credentials: "include",
            cache: "no-store",
          }),
          fetch(`${API_BASE_URL}/api/v1/inquiries?page=1&page_size=5`, {
            credentials: "include",
            cache: "no-store",
          }),
          fetch(`${API_BASE_URL}/api/v1/inquiries/analytics`, {
            credentials: "include",
            cache: "no-store",
          }),
        ]);

      if (
        statsResponse.status === 401 ||
        inquiriesResponse.status === 401 ||
        analyticsResponse.status === 401
      ) {
        router.replace("/admin/login");
        return;
      }

      if (
        !statsResponse.ok ||
        !inquiriesResponse.ok ||
        !analyticsResponse.ok
      ) {
        throw new Error("Unable to load dashboard data. Please try again.");
      }

      const [statsData, inquiryData, analyticsData]: [
        InquiryStats,
        InquiryList,
        InquiryAnalytics
      ] = await Promise.all([
        statsResponse.json(),
        inquiriesResponse.json(),
        analyticsResponse.json(),
      ]);

      setStats(statsData);
      setRecent(inquiryData.items);
      setAnalytics(analyticsData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading dashboard."
      );
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  const statCards = [
    {
      label: "Total Inquiries",
      value: stats.total,
      icon: Inbox,
      description: "All client requests",
      className: "blue",
    },
    {
      label: "New Inquiries",
      value: stats.new,
      icon: MessageSquare,
      description: "Waiting for review",
      className: "purple",
    },
    {
      label: "Contacted",
      value: stats.contacted,
      icon: PhoneCall,
      description: "Initial contact made",
      className: "cyan",
    },
    {
      label: "In Progress",
      value: stats.in_progress,
      icon: Clock3,
      description: "Currently active",
      className: "orange",
    },
    {
      label: "Completed",
      value: stats.completed,
      icon: CheckCircle2,
      description: "Successfully finished",
      className: "green",
    },
    {
      label: "Rejected",
      value: stats.rejected,
      icon: XCircle,
      description: "Closed requests",
      className: "red",
    },
  ];

  const statusItems = [
    { label: "New", value: stats.new, color: "new" },
    { label: "Contacted", value: stats.contacted, color: "contacted" },
    { label: "In Progress", value: stats.in_progress, color: "in_progress" },
    { label: "Completed", value: stats.completed, color: "completed" },
    { label: "Rejected", value: stats.rejected, color: "rejected" },
  ];

  const maxMonthly = Math.max(
    1,
    ...analytics.monthly.map((item) => item.total)
  );

  const maxService = Math.max(
    1,
    ...analytics.services.map((item) => item.total)
  );

  return (
    <div className="admin-content">
      <section className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">OVERVIEW</span>
          <h1>Dashboard<span>.</span></h1>
          <p>Monitor project inquiries and manage your freelance workspace.</p>
        </div>

        <button
          className="admin-refresh-button"
          onClick={() => void loadDashboard()}
          disabled={isLoading}
        >
          <RefreshCw size={15} className={isLoading ? "admin-spin" : ""} />
          Refresh
        </button>
      </section>

      {error && (
        <div className="admin-data-error" role="alert">
          {error}
          <button onClick={() => void loadDashboard()}>Try again</button>
        </div>
      )}

      <section className="admin-stats-grid admin-stats-grid-six">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <article className="admin-stat-card" key={card.label}>
              <div className={`admin-stat-icon ${card.className}`}>
                <Icon size={20} />
              </div>
              <p>{card.label}</p>
              <strong>
                {isLoading ? "—" : card.value.toLocaleString("en-IN")}
              </strong>
              <span>{card.description}</span>
            </article>
          );
        })}
      </section>

      <section className="admin-analytics-grid">
        <article className="admin-panel admin-chart-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Inquiry Trends</h2>
              <p>Monthly requests received over the last six months.</p>
            </div>
            <span className="admin-panel-icon">
              <TrendingUp size={18} />
            </span>
          </div>

          {isLoading ? (
            <div className="admin-empty-state">Loading analytics...</div>
          ) : analytics.monthly.length === 0 ? (
            <div className="admin-empty-state">No trend data available.</div>
          ) : (
            <div className="admin-monthly-chart">
              <div className="admin-chart-grid">
                {[100, 66.67, 33.33, 0].map((line) => (
                  <div className="admin-chart-gridline" key={line}>
                    <span>{Math.round((maxMonthly * line) / 100)}</span>
                    <i />
                  </div>
                ))}
              </div>

              <div className="admin-chart-bars">
                {analytics.monthly.map((item) => {
                  const height =
                    item.total === 0
                      ? 2
                      : Math.max((item.total / maxMonthly) * 100, 8);

                  return (
                    <div className="admin-chart-column" key={item.month}>
                      <div className="admin-chart-bar-area">
                        <span className="admin-chart-value">
                          {item.total}
                        </span>
                        <div
                          className={`admin-chart-bar ${
                            item.total === 0 ? "is-empty" : ""
                          }`}
                          style={{ height: `${height}%` }}
                          title={`${item.label}: ${item.total} inquiries`}
                        />
                      </div>
                      <span className="admin-chart-month">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </article>

        <article className="admin-panel admin-status-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Inquiry Status</h2>
              <p>Current request distribution.</p>
            </div>
          </div>

          <div className="admin-status-overview">
            {statusItems.map((item) => {
              const percentage =
                stats.total > 0 ? (item.value / stats.total) * 100 : 0;

              return (
                <div className="admin-status-analytics-row" key={item.label}>
                  <div className="admin-status-analytics-heading">
                    <span>
                      <i className={`admin-status-dot ${item.color}`} />
                      {item.label}
                    </span>
                    <strong>
                      {isLoading ? "—" : item.value}
                    </strong>
                  </div>
                  <div className="admin-status-track">
                    <span
                      className={`admin-status-fill ${item.color}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="admin-status-total">
            <span>Total requests</span>
            <strong>
              {isLoading ? "—" : stats.total}
            </strong>
          </div>
        </article>
      </section>

      <section className="admin-overview-grid admin-overview-grid-bottom">
        <article className="admin-panel admin-recent-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Recent Inquiries</h2>
              <p>Latest project requests from your portfolio.</p>
            </div>

            <Link href="/admin/inquiries" className="admin-text-link">
              View all <ArrowUpRight size={15} />
            </Link>
          </div>

          {isLoading ? (
            <div className="admin-empty-state">Loading inquiries...</div>
          ) : recent.length === 0 ? (
            <div className="admin-empty-state">
              <Inbox size={28} />
              <strong>No inquiries yet</strong>
              <span>New client requests will appear here.</span>
            </div>
          ) : (
            <div className="admin-recent-list">
              {recent.map((inquiry) => (
                <div className="admin-recent-item" key={inquiry.id}>
                  <div className="admin-inquiry-avatar">
                    {inquiry.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="admin-recent-details">
                    <strong>{inquiry.name}</strong>
                    <span>{inquiry.service}</span>
                    <small>{inquiry.email}</small>
                  </div>

                  <div className="admin-recent-meta">
                    <span className={`admin-status-badge ${inquiry.status}`}>
                      {formatStatus(inquiry.status)}
                    </span>
                    <small>{formatDate(inquiry.created_at)}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="admin-panel admin-services-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>Popular Services</h2>
              <p>Most requested services across all inquiries.</p>
            </div>
            <span className="admin-panel-icon">
              <BriefcaseBusiness size={18} />
            </span>
          </div>

          {isLoading ? (
            <div className="admin-empty-state">Loading services...</div>
          ) : analytics.services.length === 0 ? (
            <div className="admin-empty-state">
              <BriefcaseBusiness size={26} />
              <strong>No service data yet</strong>
              <span>Service insights appear when inquiries arrive.</span>
            </div>
          ) : (
            <div className="admin-popular-services">
              {analytics.services.map((item, index) => (
                <div className="admin-popular-service" key={item.service}>
                  <div className="admin-popular-service-heading">
                    <span className="admin-service-rank">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <strong>{item.service}</strong>
                    <span className="admin-service-count">{item.total}</span>
                  </div>
                  <div className="admin-service-track">
                    <span
                      style={{
                        width: `${(item.total / maxService) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <Link href="/admin/inquiries" className="admin-manage-link">
            <Users size={17} />
            Manage all inquiries
            <ArrowUpRight size={16} />
          </Link>
        </article>
      </section>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <AdminShell>
      <DashboardContent />
    </AdminShell>
  );
}
