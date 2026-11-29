"use client";

import { useEffect } from "react";
import { usePathname } from "@/lib/navigation";
import { api, sessionId } from "@/lib/api";

export function PageTracker() {
  const path = usePathname();
  useEffect(() => {
    const sid = sessionId();
    void api("/analytics/page-view", {
      method: "POST",
      body: JSON.stringify({
        path,
        referrer: document.referrer,
        user_agent: navigator.userAgent,
        session_id: sid,
      }),
    }).catch(() => {});
  }, [path]);
  return null;
}
