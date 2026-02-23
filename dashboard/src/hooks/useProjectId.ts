import { useParams } from "react-router-dom";
import type { Id } from "../../../convex/_generated/dataModel";

export function useProjectId(): Id<"projects"> {
  const { projectId } = useParams<{ projectId: string }>();
  if (!projectId)
    throw new Error("useProjectId must be used within a project route");
  return projectId as Id<"projects">;
}
