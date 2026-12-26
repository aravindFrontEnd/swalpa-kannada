import { useSyncExternalStore } from "react";
import { Smartphone } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<unknown> };
let offer: InstallEvent | undefined;
const listeners = new Set<() => void>();
function change(next?: InstallEvent) {
  offer = next;
  for (const listener of listeners) listener();
}
// Chrome sends this once, often before Settings is opened.
addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  change(event as InstallEvent);
});
addEventListener("appinstalled", () => change());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
/** Puts Swalpa on the home screen. iPhones have no button for this, so they get the steps. */
export function InstallApp() {
  const ready = useSyncExternalStore(subscribe, () => offer);
  const iPhone = /iPhone|iPad/.test(navigator.userAgent);
  if (matchMedia("(display-mode: standalone)").matches || (!ready && !iPhone)) return null;
  return (
    <>
      <h3>Swalpa on your phone</h3>
      {ready ? (
        <button
          className="choice"
          onClick={() => {
            change();
            void ready.prompt();
          }}
        >
          <Smartphone size={18} /> Add Swalpa to my home screen
        </button>
      ) : (
        <p>
          In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>.
        </p>
      )}
    </>
  );
}
