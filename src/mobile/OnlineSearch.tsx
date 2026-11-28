import { useRef, useState } from "react";
import { Search, Play, Pause } from "lucide-react";

type Track = { id: string; title: string; user?: { name?: string }; artwork?: { "150x150"?: string; "480x480"?: string }; duration?: number };
const APP_NAME = "ByTune";
const APIS = ["https://api.audius.co", "https://discoveryprovider.audius.co"];

export function OnlineSearch() {
  const audio = useRef<HTMLAudioElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[]>([]);
  const [current, setCurrent] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim()) return;
    setBusy(true); setError(""); setResults([]);
    try {
      let json: any = null;
      let lastError: unknown;
      for (const host of APIS) {
        try {
          const response = await fetch(host + "/v1/tracks/search?query=" + encodeURIComponent(query.trim()) + "&limit=25&app_name=" + APP_NAME);
          if (!response.ok) throw new Error("Search returned HTTP " + response.status);
          json = await response.json();
          if (Array.isArray(json.data)) break;
        } catch (err) { lastError = err; }
      }
      if (!json?.data) throw lastError ?? new Error("Search providers unavailable.");
      setResults(json.data ?? []);
      if (!json.data?.length) setError("No tracks found.");
    } catch (err) { setError(err instanceof Error ? err.message : "Could not search. Check your connection."); }
    finally { setBusy(false); }
  };

  const play = async (track: Track) => {
    const el = audio.current;
    if (!el) return;
    setCurrent(track); setError(""); setPlaying(false);
    el.pause(); el.removeAttribute("src"); el.load();
    for (const host of APIS) {
      const streamUrl = host + "/v1/tracks/" + encodeURIComponent(track.id) + "/stream?app_name=" + APP_NAME;
      try {
        el.src = streamUrl; el.load();
        await new Promise<void>((resolve, reject) => {
          const timeout = window.setTimeout(() => reject(new Error("Timed out loading stream")), 12000);
          const cleanup = () => { window.clearTimeout(timeout); el.removeEventListener("canplay", ready); el.removeEventListener("error", failed); };
          const ready = () => { cleanup(); resolve(); };
          const failed = () => { cleanup(); reject(new Error("Stream endpoint failed")); };
          el.addEventListener("canplay", ready, { once: true });
          el.addEventListener("error", failed, { once: true });
        });
        await el.play(); return;
      } catch { el.pause(); }
    }
    setError("Audius could not play this track from either stream provider. Try another track or check your connection.");
  };

  const fmt = (s?: number) => s ? `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}` : "";
  return <section className="phone-online">
    <form className="phone-online-search" onSubmit={search}>
      <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search online tracks" aria-label="Search online music"/>
      <button type="submit" disabled={busy} aria-label="Search"><Search size={20}/></button>
    </form>
    {busy && <p>Searching…</p>}
    {error && <p role="status" className="phone-error">{error}</p>}
    <div className="phone-online-results">{results.map(track=><button key={track.id} className="phone-online-row" onClick={()=>play(track)}>
      <img src={track.artwork?.["150x150"] || track.artwork?.["480x480"] || ""} alt="" />
      <span className="phone-online-meta"><b>{track.title}</b><small>{track.user?.name || "Unknown artist"}</small></span>
      <small>{fmt(track.duration)}</small>
      {current?.id===track.id && playing ? <Pause size={18}/> : <Play size={18}/>}
    </button>)}</div>
    {current && <footer className="phone-player"><b>{current.title}</b><small>{current.user?.name}</small><button className="phone-icon phone-play" onClick={()=>audio.current?.paused ? audio.current?.play() : audio.current?.pause()}>{playing?<Pause/>:<Play/>}</button></footer>}
    <audio ref={audio} preload="none" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>setPlaying(false)}/>
    <small className="phone-online-attribution">Music streams provided by Audius.</small>
  </section>;
}
