import { PageHeader } from "@/components/shared/page-header";
import { LectureStudyPackForm } from "@/features/lecture/lecture-study-pack-form";

export default function LectureAssistantPage() {
  return <><PageHeader description="Turn lecture material into focused notes, flashcards, quizzes, and viva prompts saved to your workspace." title="Lecture Assistant" /><LectureStudyPackForm /></>;
}
