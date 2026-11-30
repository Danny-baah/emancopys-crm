import { Metadata } from "next";
import { getUserSettings } from "@/actions/settings";
import { SettingsView } from "@/components/settings/settings-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Einstellungen | EmanCopys CRM",
  description: "Profil-, Sprach-, Unternehmens- und Sicherheitseinstellungen",
};

export default async function SettingsPage() {
  const user = await getUserSettings();

  return (
    <div className="py-2">
      <SettingsView initialUser={user} />
    </div>
  );
}
