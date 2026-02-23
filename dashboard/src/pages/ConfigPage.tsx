import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../../convex/_generated/api";
import { AGENT_ICONS } from "../lib/constants";
import { useProjectId } from "../hooks/useProjectId";

// ── Config type metadata ──

const CONFIG_TYPES = {
  soul: { icon: "🫀", label: "Soul", description: "Personality, behavior, and boundaries" },
  identity: { icon: "🪪", label: "Identity", description: "Name, role, and project context" },
  user: { icon: "👤", label: "User", description: "Who you are and your preferences" },
  agents: { icon: "📜", label: "Agents", description: "Operating instructions and rules" },
  tools: { icon: "🔧", label: "Tools", description: "Apps, websites, APIs available" },
  skills: { icon: "🎯", label: "Skills", description: "Role-specific procedures" },
  heartbeat: { icon: "💓", label: "Heartbeat", description: "Wake-up procedure instructions" },
} as const;

type ConfigType = keyof typeof CONFIG_TYPES;

const AGENT_CONFIG_TYPES: ConfigType[] = ["identity", "soul", "agents", "skills", "heartbeat"];
const PROJECT_CONFIG_TYPES: ConfigType[] = ["user", "tools"];

// ── Main page ──

export default function ConfigPage() {
  const projectId = useProjectId();
  const [searchParams, setSearchParams] = useSearchParams();

  const agents = useQuery(api.projectAgents.getByProject, { projectId });
  const projectConfigs = useQuery(api.agentConfigs.getProjectLevel, { projectId });

  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [selectedConfigType, setSelectedConfigType] = useState<ConfigType>("user");
  const [isProjectScope, setIsProjectScope] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  // Auto-select agent from URL param
  useEffect(() => {
    const agentParam = searchParams.get("agent");
    if (agentParam && agents) {
      const found = agents.find((a) => a._id === agentParam);
      if (found) {
        setSelectedAgentId(found._id);
        setIsProjectScope(false);
        setSelectedConfigType("identity");
      }
    }
  }, [searchParams, agents]);

  // When agent selection changes and we're in agent scope, auto-select first config type
  const handleSelectAgent = (agentId: string) => {
    setSelectedAgentId(agentId);
    setIsProjectScope(false);
    if (PROJECT_CONFIG_TYPES.includes(selectedConfigType)) {
      setSelectedConfigType("identity");
    }
    setSearchParams({ agent: agentId });
  };

  const handleSelectProjectConfig = (type: ConfigType) => {
    setIsProjectScope(true);
    setSelectedConfigType(type);
    setSelectedAgentId(null);
    setSearchParams({});
  };

  const handleSelectAgentConfig = (type: ConfigType) => {
    setIsProjectScope(false);
    setSelectedConfigType(type);
  };

  const selectedAgent = agents?.find((a) => a._id === selectedAgentId);

  return (
    <div className="flex h-full gap-6">
      {/* Left panel — nav */}
      <div className="w-64 flex-shrink-0 space-y-4 overflow-y-auto">
        <div>
          <h1 className="text-xl font-bold text-gray-100">Config</h1>
          <p className="mt-1 text-xs text-gray-500">
            Agent instruction documents
          </p>
        </div>

        {/* Project-level configs */}
        <div>
          <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
            Project
          </h3>
          <div className="space-y-0.5">
            {PROJECT_CONFIG_TYPES.map((type) => {
              const meta = CONFIG_TYPES[type];
              const isActive = isProjectScope && selectedConfigType === type;
              return (
                <button
                  key={type}
                  onClick={() => handleSelectProjectConfig(type)}
                  className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                    isActive
                      ? "bg-gray-800 text-white"
                      : "text-gray-400 hover:bg-gray-800/50 hover:text-gray-300"
                  }`}
                >
                  <span className="text-base">{meta.icon}</span>
                  <span className="font-medium">{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Agent selector + per-agent configs */}
        <div>
          <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
            Agent
          </h3>

          {/* Agent dropdown */}
          <select
            value={selectedAgentId ?? ""}
            onChange={(e) => {
              if (e.target.value) handleSelectAgent(e.target.value);
            }}
            className="mb-2 w-full rounded-md border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-200 outline-none focus:border-blue-500"
          >
            <option value="">Select an agent...</option>
            {agents?.map((agent) => (
              <option key={agent._id} value={agent._id}>
                {AGENT_ICONS[agent.agentType] ?? "🤖"} {agent.displayName} ({agent.agentType})
              </option>
            ))}
          </select>

          {/* Agent config types */}
          {selectedAgentId && (
            <div className="space-y-0.5">
              {AGENT_CONFIG_TYPES.map((type) => {
                const meta = CONFIG_TYPES[type];
                const isActive =
                  !isProjectScope && selectedConfigType === type;
                return (
                  <button
                    key={type}
                    onClick={() => handleSelectAgentConfig(type)}
                    className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                      isActive
                        ? "bg-gray-800 text-white"
                        : "text-gray-400 hover:bg-gray-800/50 hover:text-gray-300"
                    }`}
                  >
                    <span className="text-base">{meta.icon}</span>
                    <span className="font-medium">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Preview button */}
        {selectedAgentId && (
          <button
            onClick={() => setShowPreview(!showPreview)}
            className={`flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              showPreview
                ? "bg-blue-600 text-white"
                : "bg-gray-800 text-gray-300 hover:bg-gray-700"
            }`}
          >
            📋 {showPreview ? "Back to Editor" : "Preview CLAUDE.md"}
          </button>
        )}
      </div>

      {/* Right panel — editor or preview */}
      <div className="min-w-0 flex-1">
        {showPreview && selectedAgent ? (
          <ClaudeMdPreview instanceName={selectedAgent.instanceName} />
        ) : isProjectScope ? (
          <ConfigEditor
            key={`project-${selectedConfigType}`}
            projectId={projectId}
            configType={selectedConfigType}
            configs={projectConfigs ?? []}
          />
        ) : selectedAgentId ? (
          <AgentConfigEditor
            key={`agent-${selectedAgentId}-${selectedConfigType}`}
            projectId={projectId}
            projectAgentId={selectedAgentId}
            configType={selectedConfigType}
            agentType={selectedAgent?.agentType ?? ""}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center rounded-lg bg-gray-900">
            <span className="text-4xl">⚙️</span>
            <p className="mt-4 text-lg font-medium text-gray-400">
              Select a config document
            </p>
            <p className="mt-1 text-sm text-gray-600">
              Choose a project-level config or select an agent to edit their instructions
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Project-level config editor ──

function ConfigEditor({
  projectId,
  configType,
  configs,
}: {
  projectId: string;
  configType: ConfigType;
  configs: Array<{ _id: string; configType: string; content: string; lastEditedBy: string; _creationTime: number }>;
}) {
  const upsert = useMutation(api.agentConfigs.upsert);
  const resetMutation = useMutation(api.agentConfigs.resetToDefault);
  const meta = CONFIG_TYPES[configType];
  const config = configs.find((c) => c.configType === configType);

  const [content, setContent] = useState(config?.content ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setContent(config?.content ?? "");
    setSaved(false);
  }, [config]);

  const isDirty = content !== (config?.content ?? "");

  const handleSave = async () => {
    setSaving(true);
    await upsert({
      projectId: projectId as never,
      configType: configType as never,
      content,
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = async () => {
    if (!config) return;
    await resetMutation({ id: config._id as never });
  };

  return (
    <div className="flex h-full flex-col rounded-lg bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-800 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{meta.icon}</span>
          <div>
            <h2 className="text-sm font-semibold text-gray-100">
              {meta.label}
              <span className="ml-2 rounded bg-gray-800 px-1.5 py-0.5 text-[10px] text-gray-500">
                project
              </span>
            </h2>
            <p className="text-xs text-gray-500">{meta.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {config && (
            <button
              onClick={handleReset}
              className="rounded-md px-3 py-1.5 text-xs text-gray-500 transition-colors hover:bg-gray-800 hover:text-gray-300"
            >
              Reset to Default
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={!isDirty || saving}
            className="rounded-md bg-blue-600 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
          >
            {saved ? "Saved!" : saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 p-4">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={`Write your ${meta.label.toLowerCase()} configuration here...`}
          className="h-full w-full resize-none rounded-md border border-gray-700 bg-gray-800 p-4 font-mono text-sm leading-relaxed text-gray-200 placeholder-gray-600 outline-none focus:border-blue-500"
        />
      </div>
    </div>
  );
}

// ── Agent-level config editor ──

function AgentConfigEditor({
  projectId,
  projectAgentId,
  configType,
  agentType,
}: {
  projectId: string;
  projectAgentId: string;
  configType: ConfigType;
  agentType: string;
}) {
  const configs = useQuery(api.agentConfigs.getByAgent, {
    projectAgentId: projectAgentId as never,
  });
  const upsert = useMutation(api.agentConfigs.upsert);
  const resetMutation = useMutation(api.agentConfigs.resetToDefault);
  const meta = CONFIG_TYPES[configType];
  const config = configs?.find((c) => c.configType === configType);

  const [content, setContent] = useState(config?.content ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setContent(config?.content ?? "");
    setSaved(false);
  }, [config]);

  const isDirty = content !== (config?.content ?? "");

  const handleSave = async () => {
    setSaving(true);
    await upsert({
      projectId: projectId as never,
      projectAgentId: projectAgentId as never,
      configType: configType as never,
      content,
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = async () => {
    if (!config) return;
    await resetMutation({ id: config._id as never });
  };

  if (!configs) {
    return (
      <div className="flex h-full items-center justify-center rounded-lg bg-gray-900">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-700 border-t-blue-500" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col rounded-lg bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-800 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{meta.icon}</span>
          <div>
            <h2 className="text-sm font-semibold text-gray-100">
              {meta.label}
              <span className="ml-2 rounded bg-gray-800 px-1.5 py-0.5 text-[10px] text-gray-500">
                {AGENT_ICONS[agentType] ?? "🤖"} {agentType}
              </span>
            </h2>
            <p className="text-xs text-gray-500">{meta.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {config && (
            <button
              onClick={handleReset}
              className="rounded-md px-3 py-1.5 text-xs text-gray-500 transition-colors hover:bg-gray-800 hover:text-gray-300"
            >
              Reset to Default
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={!isDirty || saving}
            className="rounded-md bg-blue-600 px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
          >
            {saved ? "Saved!" : saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 p-4">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={`Write the ${meta.label.toLowerCase()} config for this agent...`}
          className="h-full w-full resize-none rounded-md border border-gray-700 bg-gray-800 p-4 font-mono text-sm leading-relaxed text-gray-200 placeholder-gray-600 outline-none focus:border-blue-500"
        />
      </div>
    </div>
  );
}

// ── CLAUDE.md Preview ──

function ClaudeMdPreview({ instanceName }: { instanceName: string }) {
  const assembled = useQuery(api.agentConfigs.assembleClaudeMd, {
    instanceName,
  });

  return (
    <div className="flex h-full flex-col rounded-lg bg-gray-900">
      <div className="flex items-center gap-3 border-b border-gray-800 px-5 py-4">
        <span className="text-2xl">📋</span>
        <div>
          <h2 className="text-sm font-semibold text-gray-100">
            CLAUDE.md Preview
          </h2>
          <p className="text-xs text-gray-500">
            This is what the agent sees when it wakes up — all config docs assembled with variables substituted
          </p>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-4">
        {assembled === undefined ? (
          <div className="flex h-full items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-700 border-t-blue-500" />
          </div>
        ) : assembled === null ? (
          <p className="text-sm text-gray-500">
            No config documents found. Configs are seeded when a project is created.
          </p>
        ) : (
          <pre className="whitespace-pre-wrap rounded-md border border-gray-700 bg-gray-800 p-4 font-mono text-sm leading-relaxed text-gray-300">
            {assembled}
          </pre>
        )}
      </div>
    </div>
  );
}
