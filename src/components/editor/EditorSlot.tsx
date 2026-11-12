import { draftMode } from "next/headers";
import { EditorBridge } from "./EditorBridge";

/** Adds the editor bridge only in editor mode (Draft Mode); normal visitors never load it. */
export async function EditorSlot() {
  "use cache";
  const { isEnabled } = await draftMode();
  return isEnabled ? <EditorBridge /> : null;
}
