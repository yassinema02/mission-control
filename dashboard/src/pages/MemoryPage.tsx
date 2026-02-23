import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { AGENT_ICONS } from "../lib/constants";
import { timeAgo } from "../lib/utils";
import { useProjectId } from "../hooks/useProjectId";

// --- Memory entry constants ---

const ENTRY_TYPE_COLORS: Record<string, string> = {
  decision: "bg-blue-900 text-blue-300",
  learning: "bg-emerald-900 text-emerald-300",
  issue: "bg-red-900 text-red-300",
  reflection: "bg-purple-900 text-purple-300",
  journal: "bg-amber-900 text-amber-300",
};

const ENTRY_TYPE_ICONS: Record<string, string> = {
  decision: "🔷",
  learning: "💡",
  issue: "🔴",
  reflection: "🔮",
  journal: "📓",
};

const IMPORTANCE_COLORS: Record<string, string> = {
  low: "text-gray-500",
  medium: "text-yellow-500",
  high: "text-red-400",
};

const MEMORY_FILTER_TYPES = ["All", "Decision", "Learning", "Issue", "Reflection", "Journal"] as const;

// --- Resource constants ---

const RESOURCE_TYPE_ICONS: Record<string, string> = {
  link: "🔗",
  github: "🐙",
  document: "📄",
  file: "📁",
  note: "📝",
  api: "⚡",
  image: "🖼️",
};

const RESOURCE_TYPE_COLORS: Record<string, string> = {
  link: "bg-blue-900 text-blue-300",
  github: "bg-gray-700 text-gray-200",
  document: "bg-amber-900 text-amber-300",
  file: "bg-violet-900 text-violet-300",
  note: "bg-emerald-900 text-emerald-300",
  api: "bg-yellow-900 text-yellow-300",
  image: "bg-pink-900 text-pink-300",
};

const RESOURCE_FILTER_TYPES = ["All", "Link", "GitHub", "Document", "File", "Note", "API", "Image"] as const;

const RESOURCE_TYPE_MAP: Record<string, string> = {
  Link: "link",
  GitHub: "github",
  Document: "document",
  File: "file",
  Note: "note",
  API: "api",
  Image: "image",
};

// ============================================================
// Main Page
// ============================================================

export default function MemoryPage() {
  const [activeTab, setActiveTab] = useState<"journal" | "resources">("resources");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Memory</h1>
          <p className="mt-1 text-sm text-gray-500">
            Project knowledge base and agent journal entries
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg bg-gray-900 p-1">
        <button
          onClick={() => setActiveTab("resources")}
          className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "resources"
              ? "bg-gray-800 text-white"
              : "text-gray-400 hover:text-gray-300"
          }`}
        >
          📚 Resources
        </button>
        <button
          onClick={() => setActiveTab("journal")}
          className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "journal"
              ? "bg-gray-800 text-white"
              : "text-gray-400 hover:text-gray-300"
          }`}
        >
          📓 Journal
        </button>
      </div>

      {activeTab === "resources" ? <ResourcesTab /> : <JournalTab />}
    </div>
  );
}

// ============================================================
// Resources Tab
// ============================================================

function ResourcesTab() {
  const projectId = useProjectId();
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const resources = useQuery(api.resources.getByProject, {
    projectId,
    ...(selectedType
      ? { resourceType: selectedType as "link" | "github" | "document" | "file" | "note" | "api" | "image" }
      : {}),
  });

  const toggle = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        {/* Filters */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {RESOURCE_FILTER_TYPES.map((type) => {
            const filterValue = type === "All" ? null : RESOURCE_TYPE_MAP[type] ?? type.toLowerCase();
            const isActive = selectedType === filterValue;
            return (
              <button
                key={type}
                onClick={() => setSelectedType(filterValue)}
                className={`flex-shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-gray-700 text-white"
                    : "text-gray-400 hover:bg-gray-800 hover:text-gray-300"
                }`}
              >
                {type !== "All" && (
                  <span className="mr-1">{RESOURCE_TYPE_ICONS[RESOURCE_TYPE_MAP[type] ?? type.toLowerCase()] ?? ""}</span>
                )}
                {type}
              </button>
            );
          })}
        </div>

        {/* Add button */}
        <button
          onClick={() => setShowAddForm(true)}
          className="flex-shrink-0 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-500"
        >
          + Add Resource
        </button>
      </div>

      {/* Add Resource Form */}
      {showAddForm && <AddResourceForm onClose={() => setShowAddForm(false)} />}

      {/* Resource list */}
      {!resources ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-lg bg-gray-900" />
          ))}
        </div>
      ) : resources.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg bg-gray-900 py-16">
          <span className="text-4xl">📚</span>
          <p className="mt-4 text-lg font-medium text-gray-400">No resources yet</p>
          <p className="mt-1 text-sm text-gray-600">
            Add links, documents, files, and notes to build project context for your agents
          </p>
          {!showAddForm && (
            <button
              onClick={() => setShowAddForm(true)}
              className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500"
            >
              + Add First Resource
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {resources.map((resource) => {
            const isExpanded = expandedIds.has(resource._id);
            return (
              <ResourceCard
                key={resource._id}
                resource={resource}
                isExpanded={isExpanded}
                onToggle={() => toggle(resource._id)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================
// Resource Card
// ============================================================

function ResourceCard({
  resource,
  isExpanded,
  onToggle,
}: {
  resource: {
    _id: string;
    _creationTime: number;
    title: string;
    description?: string;
    resourceType: string;
    url?: string;
    content?: string;
    storageId?: string;
    fileName?: string;
    fileSize?: number;
    tags?: string[];
    addedBy: string;
  };
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const removeResource = useMutation(api.resources.remove);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileUrl = useQuery(
    api.resources.getFileUrl,
    resource.storageId ? { storageId: resource.storageId as never } : "skip"
  );

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="rounded-lg bg-gray-900 p-4 transition-colors hover:bg-gray-800/70">
      {/* Top row - clickable to expand */}
      <button onClick={onToggle} className="w-full text-left">
        <div className="flex items-center gap-2">
          <span className="text-base">{RESOURCE_TYPE_ICONS[resource.resourceType] ?? "📎"}</span>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
              RESOURCE_TYPE_COLORS[resource.resourceType] ?? "bg-gray-700 text-gray-300"
            }`}
          >
            {resource.resourceType}
          </span>
          <span className="flex-1 truncate text-sm font-medium text-gray-200">
            {resource.title}
          </span>
          {resource.fileName && (
            <span className="rounded bg-gray-800 px-1.5 py-0.5 text-[10px] text-gray-500">
              {resource.fileName}
            </span>
          )}
          <span className="text-[10px] text-gray-600">{timeAgo(resource._creationTime)}</span>
          <span className="text-xs text-gray-600">{isExpanded ? "▾" : "▸"}</span>
        </div>

        {/* Description preview */}
        {resource.description && !isExpanded && (
          <p className="mt-1 truncate text-xs text-gray-500">{resource.description}</p>
        )}
      </button>

      {/* Expanded content */}
      {isExpanded && (
        <div className="mt-3 space-y-3 border-t border-gray-800 pt-3">
          {/* Description */}
          {resource.description && (
            <p className="text-sm leading-relaxed text-gray-400">{resource.description}</p>
          )}

          {/* URL */}
          {resource.url && (
            <div className="flex items-center gap-2 rounded-md bg-gray-800 px-3 py-2">
              <span className="text-xs text-gray-500">URL:</span>
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="truncate text-sm text-blue-400 hover:text-blue-300 hover:underline"
              >
                {resource.url}
              </a>
            </div>
          )}

          {/* Uploaded file */}
          {resource.storageId && (
            <div className="flex items-center gap-3 rounded-md bg-gray-800 px-3 py-2.5">
              <span className="text-lg">📎</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-300">
                  {resource.fileName ?? "Uploaded file"}
                </p>
                {resource.fileSize != null && (
                  <p className="text-[10px] text-gray-500">{formatFileSize(resource.fileSize)}</p>
                )}
              </div>
              {fileUrl && (
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-shrink-0 rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-blue-500"
                >
                  Download
                </a>
              )}
            </div>
          )}

          {/* Content */}
          {resource.content && (
            <div className="rounded-md bg-gray-800 p-3">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-300">
                {resource.content}
              </p>
            </div>
          )}

          {/* Tags */}
          {resource.tags && resource.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {resource.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-gray-800 px-2 py-0.5 text-xs text-gray-500"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-gray-600">Added by {resource.addedBy}</span>
            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="text-[10px] text-gray-600 transition-colors hover:text-red-400"
              >
                Remove
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-red-400">Delete?</span>
                <button
                  onClick={() => removeResource({ id: resource._id as never })}
                  className="rounded bg-red-900 px-2 py-0.5 text-[10px] text-red-300 transition-colors hover:bg-red-800"
                >
                  Yes
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="text-[10px] text-gray-500 transition-colors hover:text-gray-300"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// Add Resource Form
// ============================================================

const RESOURCE_TYPES = [
  { value: "link", label: "Link", icon: "🔗", placeholder: "https://example.com/docs" },
  { value: "github", label: "GitHub", icon: "🐙", placeholder: "https://github.com/org/repo" },
  { value: "document", label: "Document", icon: "📄", placeholder: "https://docs.google.com/..." },
  { value: "file", label: "File", icon: "📁", placeholder: "" },
  { value: "note", label: "Note", icon: "📝", placeholder: "" },
  { value: "api", label: "API", icon: "⚡", placeholder: "https://api.example.com/v1" },
  { value: "image", label: "Image", icon: "🖼️", placeholder: "https://example.com/image.png" },
] as const;

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function AddResourceForm({ onClose }: { onClose: () => void }) {
  const projectId = useProjectId();
  const createResource = useMutation(api.resources.create);
  const generateUploadUrl = useMutation(api.resources.generateUploadUrl);
  const [saving, setSaving] = useState(false);

  const [resourceType, setResourceType] = useState<string>("link");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");

  // File upload state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isFileType = resourceType === "file";
  const needsUrl = !isFileType && resourceType !== "note";
  const needsContent = resourceType === "note" || resourceType === "document";
  const typeConfig = RESOURCE_TYPES.find((t) => t.value === resourceType);

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const arr = Array.from(newFiles);
    setSelectedFiles((prev) => {
      const existingNames = new Set(prev.map((f) => f.name));
      const unique = arr.filter((f) => !existingNames.has(f.name));
      return [...prev, ...unique];
    });
    if (!title.trim() && arr.length === 1) {
      setTitle(arr[0].name);
    }
  }, [title]);

  const removeFile = useCallback((index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
    },
    [addFiles]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) addFiles(e.target.files);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isFileType && selectedFiles.length === 0) return;
    if (!isFileType && !title.trim()) return;

    setSaving(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      if (isFileType && selectedFiles.length > 0) {
        // Upload each file as its own resource
        setUploading(true);
        setUploadProgress(0);
        for (let i = 0; i < selectedFiles.length; i++) {
          const file = selectedFiles[i];
          setUploadProgress(i + 1);
          const uploadUrl = await generateUploadUrl();
          const result = await fetch(uploadUrl, {
            method: "POST",
            headers: { "Content-Type": file.type },
            body: file,
          });
          const { storageId } = await result.json();
          await createResource({
            projectId,
            title: selectedFiles.length === 1 ? title.trim() || file.name : file.name,
            description: description.trim() || undefined,
            resourceType: "file",
            storageId: storageId as never,
            fileName: file.name,
            fileSize: file.size,
            tags: tags.length > 0 ? tags : undefined,
            addedBy: "user",
          });
        }
        setUploading(false);
      } else {
        // Non-file resource
        await createResource({
          projectId,
          title: title.trim(),
          description: description.trim() || undefined,
          resourceType: resourceType as "link" | "github" | "document" | "file" | "note" | "api" | "image",
          url: url.trim() || undefined,
          content: content.trim() || undefined,
          tags: tags.length > 0 ? tags : undefined,
          addedBy: "user",
        });
      }

      onClose();
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-gray-700 bg-gray-900 p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-200">Add Resource</h3>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-500 transition-colors hover:text-gray-300"
        >
          &times;
        </button>
      </div>

      {/* Resource type selector */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-gray-400">Type</label>
        <div className="flex flex-wrap gap-1.5">
          {RESOURCE_TYPES.map((type) => (
            <button
              key={type.value}
              type="button"
              onClick={() => {
                setResourceType(type.value);
                if (type.value !== "file") setSelectedFile(null);
              }}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                resourceType === type.value
                  ? "bg-blue-600 text-white"
                  : "bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-300"
              }`}
            >
              {type.icon} {type.label}
            </button>
          ))}
        </div>
      </div>

      {/* Title (optional for multi-file, required otherwise) */}
      {!(isFileType && selectedFiles.length > 1) && (
        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-400">
            Title {!isFileType && "*"}
            {isFileType && <span className="text-gray-600"> (auto-filled from file name)</span>}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isFileType ? "Auto-filled from file name" : "e.g. Project Architecture Doc"}
            className="w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-200 placeholder-gray-600 outline-none focus:border-blue-500"
            required={!isFileType}
          />
        </div>
      )}

      {/* File upload drop zone (for file type) */}
      {isFileType && (
        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-400">
            Files * <span className="text-gray-600">(select or drop multiple)</span>
          </label>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileInputChange}
            className="hidden"
          />
          {/* Drop zone — always visible so you can keep adding */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-6 transition-colors ${
              dragOver
                ? "border-blue-500 bg-blue-500/10"
                : "border-gray-700 bg-gray-800/50 hover:border-gray-600 hover:bg-gray-800"
            }`}
          >
            <span className="text-2xl">📂</span>
            <p className="mt-1.5 text-sm font-medium text-gray-300">
              {selectedFiles.length === 0
                ? "Drop files here or click to browse"
                : "Drop more files or click to add"}
            </p>
            <p className="mt-0.5 text-xs text-gray-500">
              Any file type — PDFs, images, code, data, etc.
            </p>
          </div>

          {/* File list */}
          {selectedFiles.length > 0 && (
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">
                  {selectedFiles.length} file{selectedFiles.length !== 1 ? "s" : ""} selected
                  <span className="ml-1 text-gray-600">
                    ({formatBytes(selectedFiles.reduce((sum, f) => sum + f.size, 0))} total)
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedFiles([])}
                  className="text-[10px] text-gray-500 transition-colors hover:text-red-400"
                >
                  Clear all
                </button>
              </div>
              <div className="max-h-48 space-y-1 overflow-y-auto">
                {selectedFiles.map((file, i) => (
                  <div
                    key={`${file.name}-${i}`}
                    className="flex items-center gap-2 rounded-md border border-gray-700/50 bg-gray-800 px-3 py-2"
                  >
                    <span className="text-sm">📎</span>
                    <span className="min-w-0 flex-1 truncate text-xs text-gray-300">
                      {file.name}
                    </span>
                    <span className="flex-shrink-0 text-[10px] text-gray-500">
                      {formatBytes(file.size)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(i);
                      }}
                      className="flex-shrink-0 text-gray-600 transition-colors hover:text-red-400"
                    >
                      &times;
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* URL (for non-file, non-note types) */}
      {needsUrl && (
        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-400">URL</label>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={typeConfig?.placeholder ?? "https://..."}
            className="w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-200 placeholder-gray-600 outline-none focus:border-blue-500"
          />
        </div>
      )}

      {/* Content (for notes and documents) */}
      {needsContent && (
        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-400">Content</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              resourceType === "note"
                ? "Write your note here..."
                : "Paste document content or key excerpts..."
            }
            rows={4}
            className="w-full resize-none rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-200 placeholder-gray-600 outline-none focus:border-blue-500"
          />
        </div>
      )}

      {/* Description */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-gray-400">
          Description{" "}
          <span className="text-gray-600">(helps agents understand this resource)</span>
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this resource about? Why is it relevant?"
          rows={2}
          className="w-full resize-none rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-200 placeholder-gray-600 outline-none focus:border-blue-500"
        />
      </div>

      {/* Tags */}
      <div>
        <label className="mb-1.5 block text-xs font-medium text-gray-400">
          Tags <span className="text-gray-600">(comma-separated)</span>
        </label>
        <input
          type="text"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder="e.g. architecture, backend, reference"
          className="w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-200 placeholder-gray-600 outline-none focus:border-blue-500"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md px-3 py-1.5 text-xs font-medium text-gray-400 transition-colors hover:text-gray-200"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || (isFileType ? selectedFiles.length === 0 : !title.trim())}
          className="rounded-md bg-blue-600 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
        >
          {uploading
            ? `Uploading ${uploadProgress}/${selectedFiles.length}...`
            : saving
              ? "Adding..."
              : isFileType && selectedFiles.length > 1
                ? `Add ${selectedFiles.length} Files`
                : "Add Resource"}
        </button>
      </div>
    </form>
  );
}

// ============================================================
// Journal Tab (original memory entries)
// ============================================================

function JournalTab() {
  const projectId = useProjectId();
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const memories = useQuery(api.memories.getByProject, {
    projectId,
    ...(selectedType
      ? { entryType: selectedType as "decision" | "learning" | "issue" | "reflection" | "journal" }
      : {}),
  });

  const toggle = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Group memories by date
  const grouped = memories
    ? memories.reduce(
        (acc, mem) => {
          const dateKey = new Date(mem._creationTime).toLocaleDateString("en-US", {
            weekday: "long",
            month: "short",
            day: "numeric",
            year: "numeric",
          });
          if (!acc[dateKey]) acc[dateKey] = [];
          acc[dateKey].push(mem);
          return acc;
        },
        {} as Record<string, typeof memories>
      )
    : {};

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {MEMORY_FILTER_TYPES.map((type) => {
          const filterValue = type === "All" ? null : type.toLowerCase();
          const isActive = selectedType === filterValue;
          return (
            <button
              key={type}
              onClick={() => setSelectedType(filterValue)}
              className={`flex-shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-gray-700 text-white"
                  : "text-gray-400 hover:bg-gray-800 hover:text-gray-300"
              }`}
            >
              {type !== "All" && (
                <span className="mr-1">{ENTRY_TYPE_ICONS[type.toLowerCase()] ?? ""}</span>
              )}
              {type}
            </button>
          );
        })}
      </div>

      {/* Timeline */}
      {!memories ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-gray-900" />
          ))}
        </div>
      ) : memories.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg bg-gray-900 py-16">
          <span className="text-4xl">📓</span>
          <p className="mt-4 text-lg font-medium text-gray-400">No journal entries yet</p>
          <p className="mt-1 text-sm text-gray-600">
            Agents will log decisions, learnings, and reflections here as they work
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([dateKey, entries]) => (
            <div key={dateKey}>
              {/* Date header */}
              <div className="mb-3 flex items-center gap-3">
                <span className="text-sm">📅</span>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  {dateKey}
                </h3>
                <span className="text-[10px] text-gray-600">
                  {entries.length} entr{entries.length === 1 ? "y" : "ies"}
                </span>
              </div>

              {/* Entries */}
              <div className="space-y-2">
                {entries.map((mem) => {
                  const isExpanded = expandedIds.has(mem._id);
                  return (
                    <button
                      key={mem._id}
                      onClick={() => toggle(mem._id)}
                      className="w-full rounded-lg bg-gray-900 p-4 text-left transition-colors hover:bg-gray-800/70"
                    >
                      {/* Top row */}
                      <div className="flex items-center gap-2">
                        <span className="text-base">
                          {ENTRY_TYPE_ICONS[mem.entryType] ?? "📝"}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            ENTRY_TYPE_COLORS[mem.entryType] ?? "bg-gray-700 text-gray-300"
                          }`}
                        >
                          {mem.entryType}
                        </span>
                        <span className="text-xs text-gray-400">
                          {AGENT_ICONS[mem.agentName] ?? "🤖"} {mem.agentName}
                        </span>
                        <span
                          className={`text-[10px] ${
                            IMPORTANCE_COLORS[mem.importance] ?? "text-gray-500"
                          }`}
                        >
                          {mem.importance}
                        </span>
                        <span className="ml-auto text-[10px] text-gray-600">
                          {timeAgo(mem._creationTime)}
                        </span>
                        <span className="text-xs text-gray-600">
                          {isExpanded ? "▾" : "▸"}
                        </span>
                      </div>

                      {/* Title */}
                      <p className="mt-1.5 text-sm font-medium text-gray-200">{mem.title}</p>

                      {/* Expanded content */}
                      {isExpanded && (
                        <div className="mt-3 border-t border-gray-800 pt-3">
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-400">
                            {mem.content}
                          </p>
                          {mem.tags && mem.tags.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {mem.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full bg-gray-800 px-2 py-0.5 text-xs text-gray-500"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
