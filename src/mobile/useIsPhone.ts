import { useEffect, useState } from "react";

/** Narrow screens, and phones held sideways, get PhoneShell. */
const QUERY = "(max-width: 700px), (pointer: coarse) and (max-height: 500px)";

export function useIsPhone(): boolean {
  const [phone, setPhone] = useState(() => !window.bytune && window.matchMedia(QUERY).matches);
  useEffect(() => {
    if (window.bytune) return; // the desktop app keeps its own layout, even zoomed in
    const media = window.matchMedia(QUERY);
    const update = (): void => setPhone(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return phone;
}
