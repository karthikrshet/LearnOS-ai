import { PageHeader } from "@/components/shared/page-header";
import { InterviewPrepForm } from "@/features/interview/interview-prep-form";

export default function InterviewPrepPage() {
  return <><PageHeader description="Turn the projects and architecture in your workspace into focused technical and behavioral interview practice." title="Interview Prep" /><InterviewPrepForm /></>;
}
