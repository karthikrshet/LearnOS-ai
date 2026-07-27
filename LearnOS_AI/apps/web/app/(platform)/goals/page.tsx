import { PageHeader } from "@/components/shared/page-header";
import { GoalInputForm } from "@/features/goals/goal-input-form";
import { GoalList } from "@/features/goals/goal-list";

export default function GoalsPage() {
  return (
    <>
      <PageHeader description="Define the outcome you want to build toward." title="Goals" />
      <GoalInputForm />
      <section className="mt-10">
        <h2 className="mb-4 text-sm font-medium">Active goals</h2>
        <GoalList />
      </section>
    </>
  );
}
