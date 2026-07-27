import { PageHeader } from "@/components/shared/page-header";
import { AgentRunList } from "@/features/agents/agent-run-list";

export default function AgentsPage() { return <><PageHeader description="Observe every structured AI run, its model, usage, cost, and output status." title="Agent Operations" /><AgentRunList /></>; }
