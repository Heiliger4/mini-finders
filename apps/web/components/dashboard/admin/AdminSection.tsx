"use client";

import dynamic from "next/dynamic";
import { SectionLoading } from "../shell/SectionLoading";

export type AdminView = "users" | "auth" | "scholarships" | "plans" | "ads" | "traffic" | "system-settings" | "subscribers";

// Each view is fetched when its tab is opened.
const VIEWS = {
  users: dynamic(() => import("./UsersSection").then((m) => m.UsersSection), { ssr: false, loading: SectionLoading }),
  auth: dynamic(() => import("./AuthStudio").then((m) => m.AuthStudio), { ssr: false, loading: SectionLoading }),
  scholarships: dynamic(() => import("../scrape/ScrapeDashboard").then((m) => m.ScrapeDashboard), { ssr: false, loading: SectionLoading }),
  plans: dynamic(() => import("./PlanFeatures").then((m) => m.PlanFeatures), { ssr: false, loading: SectionLoading }),
  ads: dynamic(() => import("./AdsSection").then((m) => m.AdsSection), { ssr: false, loading: SectionLoading }),
  traffic: dynamic(() => import("./TrafficSection").then((m) => m.TrafficSection), { ssr: false, loading: SectionLoading }),
  "system-settings": dynamic(() => import("./SystemSettingsAdmin").then((m) => m.SystemSettingsAdmin), { ssr: false, loading: SectionLoading }),
  subscribers: dynamic(() => import("./SubscribersSection").then((m) => m.SubscribersSection), { ssr: false, loading: SectionLoading }),
} satisfies Record<AdminView, React.ComponentType>;

export function AdminWorkspace({ view }: { view: AdminView }) {
  const View = VIEWS[view];
  return <View />;
}
