import type { Metadata } from "next";

import { SettingsClient } from "@/components/settings/settings-client";

export const metadata: Metadata = {
  title: "Ajustes",
};

export default function AjustesPage() {
  return <SettingsClient />;
}
