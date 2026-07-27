import { PageHeader } from "@/components/shared/page-header";
import { ApiKeySettings } from "@/features/settings/api-key-settings";

export default function SettingsPage() {
  return (
    <>
      <PageHeader description="Manage server-side provider credentials and workspace defaults." title="Settings" />
      <div className="max-w-4xl"><ApiKeySettings /></div>
    </>
  );
}
