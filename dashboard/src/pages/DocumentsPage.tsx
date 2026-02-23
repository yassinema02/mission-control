import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { AGENT_ICONS } from "../lib/constants";
import { timeAgo } from "../lib/utils";
import { useProjectId } from "../hooks/useProjectId";

const DOC_TYPE_COLORS: Record<string, string> = {
  research: "bg-emerald-900 text-emerald-200",
  code: "bg-violet-900 text-violet-200",
  plan: "bg-blue-900 text-blue-200",
  report: "bg-amber-900 text-amber-200",
  note: "bg-gray-700 text-gray-200",
  specification: "bg-cyan-900 text-cyan-200",
};

const FILTER_TYPES = [
  "All",
  "Research",
  "Code",
  "Plan",
  "Report",
  "Note",
  "Specification",
] as const;

export default function DocumentsPage() {
  const projectId = useProjectId();
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const allDocuments = useQuery(api.documents.getAll, { projectId });
  const selectedDocument = useQuery(
    api.documents.getById,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    selectedDocId ? { id: selectedDocId as any } : "skip"
  );

  const filteredDocuments =
    selectedType && allDocuments
      ? allDocuments.filter((doc) => doc.documentType === selectedType)
      : allDocuments;

  return (
    <div className="-m-6 flex h-[calc(100%+3rem)]">
      {/* Left panel - Document list */}
      <div className="flex w-80 flex-shrink-0 flex-col border-r border-gray-800 bg-gray-900">
        {/* Header */}
        <div className="border-b border-gray-800 px-4 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-100">Documents</h2>
            {allDocuments && (
              <span className="rounded-full bg-gray-800 px-2.5 py-0.5 text-xs text-gray-400">
                {filteredDocuments?.length ?? 0}
              </span>
            )}
          </div>

          {/* Filter tabs */}
          <div className="-mx-1 mt-3 flex gap-1 overflow-x-auto pb-1">
            {FILTER_TYPES.map((type) => {
              const filterValue =
                type === "All" ? null : type.toLowerCase();
              const isActive = selectedType === filterValue;
              return (
                <button
                  key={type}
                  onClick={() => setSelectedType(filterValue)}
                  className={`flex-shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-gray-700 text-white"
                      : "text-gray-400 hover:bg-gray-800 hover:text-gray-300"
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        {/* Document list */}
        <div className="flex-1 overflow-y-auto">
          {!allDocuments && (
            <div className="flex items-center justify-center py-12 text-sm text-gray-500">
              Loading...
            </div>
          )}

          {allDocuments && filteredDocuments?.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <span className="text-3xl">📄</span>
              <p className="mt-2 text-sm text-gray-500">No documents found</p>
            </div>
          )}

          {filteredDocuments?.map((doc) => {
            const isSelected = selectedDocId === doc._id;
            return (
              <button
                key={doc._id}
                onClick={() => setSelectedDocId(doc._id)}
                className={`w-full border-l-2 px-4 py-3 text-left transition-colors ${
                  isSelected
                    ? "border-blue-500 bg-gray-800"
                    : "border-transparent hover:bg-gray-800/50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-gray-200 line-clamp-1">
                    {doc.title}
                  </p>
                  <span className="flex-shrink-0 rounded bg-gray-700 px-1.5 py-0.5 text-[10px] font-medium text-gray-300">
                    v{doc.version}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center gap-2">
                  <span
                    className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-medium ${
                      DOC_TYPE_COLORS[doc.documentType] ?? "bg-gray-700 text-gray-300"
                    }`}
                  >
                    {doc.documentType}
                  </span>
                  <span className="text-xs text-gray-500">
                    {AGENT_ICONS[doc.createdBy] ?? "🤖"}{" "}
                    {doc.createdBy}
                  </span>
                </div>

                <p className="mt-1 text-[11px] text-gray-500">
                  {timeAgo(doc._creationTime)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right panel - Document viewer */}
      <div className="flex flex-1 flex-col overflow-hidden bg-gray-950">
        {!selectedDocId && (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="text-5xl">📄</span>
            <p className="mt-4 text-lg font-medium text-gray-400">
              Select a document to view
            </p>
            <p className="mt-1 text-sm text-gray-600">
              Choose a document from the list on the left
            </p>
          </div>
        )}

        {selectedDocId && !selectedDocument && (
          <div className="flex flex-1 items-center justify-center text-sm text-gray-500">
            Loading...
          </div>
        )}

        {selectedDocument && (
          <div className="flex flex-1 flex-col overflow-hidden p-6">
            {/* Document header */}
            <div className="mb-6 flex-shrink-0">
              <h1 className="text-xl font-bold text-gray-100">
                {selectedDocument.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${
                    DOC_TYPE_COLORS[selectedDocument.documentType] ??
                    "bg-gray-700 text-gray-300"
                  }`}
                >
                  {selectedDocument.documentType}
                </span>
                <span className="text-xs text-gray-400">
                  {AGENT_ICONS[selectedDocument.createdBy] ?? "🤖"}{" "}
                  {selectedDocument.createdBy}
                </span>
                <span className="rounded bg-gray-800 px-1.5 py-0.5 text-xs text-gray-400">
                  v{selectedDocument.version}
                </span>
                <span className="text-xs text-gray-500">
                  {timeAgo(selectedDocument._creationTime)}
                </span>
              </div>
            </div>

            {/* Document content */}
            <div className="flex-1 overflow-y-auto rounded-lg bg-gray-900 p-6">
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-gray-300">
                {selectedDocument.content}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
