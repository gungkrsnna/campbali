"use client";

import { useEffect } from "react";
import { startEditorBridge } from "@/lib/editor-bridge";

/** Connects the page to the admin's visual editor. Rendered only in editor mode (see EditorSlot). */
export function EditorBridge() {
  useEffect(() => startEditorBridge(process.env.NEXT_PUBLIC_ADMIN_ORIGIN ?? "http://localhost:5173"), []);
  return null;
}
