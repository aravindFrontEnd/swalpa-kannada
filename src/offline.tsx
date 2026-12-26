import { useEffect, useState } from "react";
import { Check, Download } from "lucide-react";
import { useApp } from "./core";

type Status = { total: number; left: number; saving: boolean; failed?: boolean };
type Connection = { saveData?: boolean; type?: string; effectiveType?: string };
const ask = async (message: "save-lessons" | "lesson-status") =>
  (await navigator.serviceWorker.ready).active?.postMessage(message);

/** Only spend data on lessons nobody opened yet when it is clearly cheap. */
export function cheapConnection(
  connection: Connection | undefined,
  desktop: boolean,
) {
  if (connection?.saveData) return false;
  if (connection?.type) return ["wifi", "ethernet"].includes(connection.type);
  if (connection?.effectiveType && connection.effectiveType !== "4g")
    return false;
  // Phones that don't say what they are on may be using mobile data.
  return desktop;
}
export function startOffline() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js").catch(console.warn);
  const { connection } = navigator as Navigator & { connection?: Connection };
  if (cheapConnection(connection, matchMedia("(pointer: fine)").matches))
    addEventListener("load", () =>
      // Let the first screen, sounds and pictures go first.
      setTimeout(() => void ask("save-lessons"), 8000),
    );
}
export function OfflineLessons() {
  const { t } = useApp();
  const [status, set] = useState<Status>();
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    const { serviceWorker } = navigator;
    const listen = ({ data }: MessageEvent) => {
      if (data?.type === "lessons") set(data);
    };
    serviceWorker.addEventListener("message", listen);
    serviceWorker.startMessages();
    void ask("lesson-status");
    return () => serviceWorker.removeEventListener("message", listen);
  }, []);
  if (!status) return null;
  const { total, left, saving, failed } = status;
  if (!left)
    return (
      <p role="status" className="offline-lessons">
        <Check size={18} />{" "}
        {t(
          "Words saved for offline|பாடங்கள் ஆஃப்லைனில் சேமிக்கப்பட்டன|पाठ ऑफ़लाइन के लिए सहेजे गए|പാഠങ്ങൾ ഓഫ്‌ലൈനായി സേവ് ചെയ്തു",
        )}
      </p>
    );
  return (
    <>
      <button
        className="choice"
        disabled={saving}
        onClick={() => {
          // Ask the browser not to clear lessons the learner chose to keep.
          void navigator.storage?.persist?.().catch(() => {});
          set({ ...status, saving: true, failed: false });
          void ask("save-lessons");
        }}
      >
        <Download size={18} />{" "}
        {saving
          ? t("Saving words|பாடங்கள் சேமிக்கப்படுகின்றன|पाठ सहेजे जा रहे हैं|പാഠങ്ങൾ സേവ് ചെയ്യുന്നു") +
            " · " +
            Math.floor((1 - left / total) * 100) +
            "%"
          : t("Save words for offline|ஆஃப்லைனுக்குப் பாடங்களைச் சேமி|पाठ ऑफ़लाइन सहेजें|പാഠങ്ങൾ ഓഫ്‌ലൈനായി സേവ് ചെയ്യൂ") +
            " · " +
            Math.max(1, Math.round(left / 1048576)) +
            " MB"}
      </button>
      {failed && (
        <p role="alert">
          {t(
            "Some words were not saved. Check your connection and storage.|சில பாடங்கள் சேமிக்கப்படவில்லை. இணைப்பையும் சேமிப்பிடத்தையும் சரிபார்க்கவும்.|कुछ पाठ सहेजे नहीं गए। कनेक्शन और स्टोरेज देखें।|ചില പാഠങ്ങൾ സേവ് ആയില്ല. കണക്ഷനും സ്റ്റോറേജും പരിശോധിക്കൂ.",
          )}
        </p>
      )}
    </>
  );
}
