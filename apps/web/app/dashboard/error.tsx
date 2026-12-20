"use client";

import { ErrorScreen, type ErrorProps } from "@/components/errors/ErrorScreen";

export default function DashboardError(props: ErrorProps) {
  return <ErrorScreen {...props} title="Your workspace didn&rsquo;t load" body="Nothing you saved is lost. Try again, or go back to the overview." home={{ href: "/dashboard?tab=overview", label: "Back to overview" }} />;
}
