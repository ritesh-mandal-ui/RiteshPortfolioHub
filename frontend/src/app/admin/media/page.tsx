"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  Images,
  Upload,
  RefreshCw,
  Trash2,
  Search,
  Image as ImageIcon,
  X,
  LoaderCircle,
  Copy,
} from "lucide-react";

import AdminShell from "@/components/admin/AdminShell";
import { API_BASE_URL } from "@/lib/api";

type MediaAsset = {
  id: number;
  key: string;
  name: string;
  category: string;
  mime_type: string;
  file_size: number;
  url: string;
  created_at: string | null;
  updated_at: string | null;
};

const CATEGORIES = [
  { value: "branding", label: "Branding" },
  { value: "profile", label: "Profile" },
  { value: "hero", label: "Hero" },
  { value: "projects", label: "Projects" },
  { value: "general", label: "General" },
];

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function MediaManagementContent() {
  const router = useRouter();

  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("branding");
  const [file, setFile] = useState<File | null>(null);

  const loadAssets = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/media/admin/list`,
        { credentials: "include", cache: "no-store" }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load media library.");
      }

      const data: MediaAsset[] = await response.json();
      setAssets(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load media."
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadAssets(), 0);
    return () => window.clearTimeout(timer);
  }, [loadAssets]);

  const filteredAssets = useMemo(() => {
    const query = search.trim().toLowerCase();

    return assets.filter((asset) => {
      const matchesSearch =
        !query ||
        asset.name.toLowerCase().includes(query) ||
        asset.key.toLowerCase().includes(query);

      const matchesCategory =
        categoryFilter === "all" ||
        asset.category === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [assets, search, categoryFilter]);

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!file) {
      setError("Please select an image first.");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setError("Image size must be 8 MB or less.");
      return;
    }

    if (!/\.(jpe?g|png|webp)$/i.test(file.name)) {
      setError("Only JPG, PNG and WebP images are supported.");
      return;
    }

    if (!/^[a-z0-9_-]{2,100}$/i.test(key.trim())) {
      setError("Use a valid key: letters, numbers, hyphens or underscores.");
      return;
    }

    const formData = new FormData();
    formData.append("key", key.trim());
    formData.append("name", name.trim());
    formData.append("category", category);
    formData.append("file", file);

    setIsUploading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/media/admin/upload`,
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

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Unable to upload image."
        );
      }

      setSuccess(
        `Successfully saved "${result.name}". Existing assets with the same key are replaced.`
      );

      setKey("");
      setName("");
      setCategory("branding");
      setFile(null);

      const input = document.getElementById(
        "media-file-input"
      ) as HTMLInputElement | null;

      if (input) input.value = "";

      await loadAssets();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed."
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDelete(asset: MediaAsset) {
    const confirmed = window.confirm(
      `Delete "${asset.name}"? Any website or project references to this image may stop working.`
    );

    if (!confirmed) return;

    setDeletingId(asset.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/media/admin/${asset.id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Unable to delete image.");
      }

      setSuccess("Image deleted successfully.");
      await loadAssets();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Delete failed."
      );
    } finally {
      setDeletingId(null);
    }
  }

  function copyImageUrl(asset: MediaAsset) {
    const url = `${API_BASE_URL}${asset.url}`;
    void navigator.clipboard.writeText(url);
    setSuccess(`Image URL copied for "${asset.name}".`);
  }

  return (
    <main className="admin-content media-admin-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">ASSET MANAGEMENT</span>
          <h1>Media <span>& Branding</span></h1>
          <p>Manage your portfolio logo, profile images and project visuals.</p>
        </div>

        <button
          className="media-refresh-button"
          onClick={() => {
            setIsRefreshing(true);
            void loadAssets();
          }}
          disabled={isRefreshing}
        >
          <RefreshCw size={16} className={isRefreshing ? "media-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="admin-stats-grid media-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-icon blue"><Images size={19} /></div>
          <p>Total Assets</p>
          <strong>{assets.length}</strong>
          <span>Images in your library</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon purple"><ImageIcon size={19} /></div>
          <p>Branding</p>
          <strong>{assets.filter((item) => item.category === "branding").length}</strong>
          <span>Logo and identity assets</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon cyan"><ImageIcon size={19} /></div>
          <p>Project Media</p>
          <strong>{assets.filter((item) => item.category === "projects").length}</strong>
          <span>Project visuals</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon green"><Upload size={19} /></div>
          <p>Storage Used</p>
          <strong>{formatSize(assets.reduce((sum, item) => sum + item.file_size, 0))}</strong>
          <span>Combined image size</span>
        </div>
      </div>

      {error && <div className="media-message error" role="alert">{error}</div>}
      {success && <div className="media-message success" role="status">{success}</div>}

      <section className="media-upload-panel">
        <div className="media-panel-heading">
          <div>
            <span className="admin-eyebrow">UPLOAD ASSET</span>
            <h2>Add to Media Library</h2>
            <p>Upload a new image or replace an existing asset using its key.</p>
          </div>
          <div className="media-upload-icon"><Upload size={21} /></div>
        </div>

        <form onSubmit={handleUpload} className="media-upload-form">
          <div className="media-form-grid">
            <label>
              Asset Name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Main Portfolio Logo"
                maxLength={255}
                required
              />
            </label>

            <label>
              Unique Media Key
              <input
                value={key}
                onChange={(event) => setKey(event.target.value.toLowerCase())}
                placeholder="e.g. site-logo"
                maxLength={100}
                required
              />
              <small>Use the same key to replace an existing image.</small>
            </label>

            <label>
              Category
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Select Image
              <input
                id="media-file-input"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                required
              />
              <small>JPG, PNG or WebP ? Maximum 8 MB</small>
            </label>
          </div>

          {file && (
            <div className="media-selected-file">
              <ImageIcon size={17} />
              <span>{file.name} ? {formatSize(file.size)}</span>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  const input = document.getElementById("media-file-input") as HTMLInputElement | null;
                  if (input) input.value = "";
                }}
                aria-label="Remove selected file"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <div className="media-upload-footer">
            <span>Images are stored in your portfolio media library.</span>
            <button type="submit" disabled={isUploading}>
              {isUploading ? <LoaderCircle size={17} className="media-spin" /> : <Upload size={17} />}
              {isUploading ? "Uploading..." : "Upload Image"}
            </button>
          </div>
        </form>
      </section>

      <section className="media-library-section">
        <div className="media-library-heading">
          <div>
            <span className="admin-eyebrow">YOUR ASSETS</span>
            <h2>Media Library</h2>
            <p>Browse, preview, replace or remove your uploaded images.</p>
          </div>
          <strong>{filteredAssets.length} assets</strong>
        </div>

        <div className="media-toolbar">
          <div className="media-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or key..."
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className="admin-empty-state">
            <LoaderCircle size={24} className="media-spin" />
            <strong>Loading media library...</strong>
          </div>
        ) : filteredAssets.length === 0 ? (
          <div className="admin-empty-state media-empty">
            <Images size={30} />
            <strong>No images found</strong>
            <span>Upload your first portfolio image to get started.</span>
          </div>
        ) : (
          <div className="media-grid">
            {filteredAssets.map((asset) => (
              <article className="media-asset-card" key={asset.id}>
                <div className="media-preview">
                  <img
                    src={`${API_BASE_URL}${asset.url}`}
                    alt={asset.name}
                    loading="lazy"
                  />
                  <span>{asset.category}</span>
                </div>

                <div className="media-asset-details">
                  <strong title={asset.name}>{asset.name}</strong>
                  <code>{asset.key}</code>
                  <small>{formatSize(asset.file_size)} ? {asset.mime_type}</small>

                  <div className="media-asset-actions">
                    <button
                      type="button"
                      onClick={() => copyImageUrl(asset)}
                      title="Copy image URL"
                    >
                      <Copy size={15} /> Copy URL
                    </button>
                    <button
                      type="button"
                      className="media-delete-button"
                      onClick={() => void handleDelete(asset)}
                      disabled={deletingId === asset.id}
                      title="Delete image"
                    >
                      {deletingId === asset.id
                        ? <LoaderCircle size={15} className="media-spin" />
                        : <Trash2 size={15} />}
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function MediaManagementPage() {
  return (
    <AdminShell>
      <MediaManagementContent />
    </AdminShell>
  );
}
