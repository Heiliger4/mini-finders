"use client";

import { ErrorScreen, type ErrorProps } from "@/components/errors/ErrorScreen";

export default function PageError(props: ErrorProps) {
  return <ErrorScreen {...props} />;
}
