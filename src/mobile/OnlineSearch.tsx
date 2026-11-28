import { useState } from "react";
import { Search, Play, ExternalLink } from "lucide-react";

type Video = { id: string; title: string; channel: string; thumbnail: string };
const KEY_STORE = "bytune.youtube.apiKey";

export function OnlineSearch() {
  const [query, setQuery] = useState("");
  const [apiKey, setApiKey] = useState(() => { try { return localStorage.getItem(KEY_STORE) || ""; } catch { return ""; } });
  const [results, setResults] = useState<Video[]>([]);
  const [current, setCurrent] = useState<Video | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const saveKey = (value: string) => {
    setApiKey(value);
    try { localStorage.setItem(KEY_STORE, value.trim()); } catch {}
  };

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim()) return;
    if (!apiKey.trim()) { setError("Add a YouTube Data API key below first."); return; }
    setBusy(true); setError(""); setResults([]); setCurrent(null);
    try {
      const url = "https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=20&q=" + encodeURIComponent(query.trim()) + "&key=" + encodeURIComponent(apiKey.trim());
      const response = await fetch(url);
      const json = await response.json();
      if (!response.ok) throw new Error(json?.error?.message || "YouTube search failed (HTTP " + response.status + ").");
      const items = (json.items || []).map((item: any) => ({
        id: item.id?.videoId,
        title: item.snippet?.title || "Untitled",
        channel: item.snippet?.channelTitle || "Unknown channel",
        thumbnail: item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url || "",
      })).filter((v: Video) => v.id);
      setResults(items);
      if (!items.length) setError("No results found.");
    } catch (err) { setError(err instanceof Error ? err.message : "Search failed. Check your internet connection and API key."); }
    finally { setBusy(false); }
  };

  return <section className="phone-online">
    <label className="phone-online-key"><span>YouTube API key</span><input type="password" value={apiKey} onChange={e=>saveKey(e.target.value)} placeholder="Paste your Google API key" autoComplete="off"/><small>Saved on this device. You need a YouTube Data API v3 key from Google Cloud.</small></label>
    <form className="phone-online-search" onSubmit={search}>
      <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search YouTube music" aria-label="Search YouTube"/>
      <button type="submit" disabled={busy} aria-label="Search"><Search size={20}/></button>
    </form>
    {busy && <p>Searching YouTube…</p>}
    {error && <p role="status" className="phone-error">{error}</p>}
    <div className="phone-online-results">{results.map(video=><button key={video.id} className="phone-online-row" onClick={()=>setCurrent(video)}>
      <img src={video.thumbnail} alt=""/>
      <span className="phone-online-meta"><b>{video.title}</b><small>{video.channel}</small></span>
      <Play size={18}/>
    </button>)}</div>
    {current && <div className="phone-youtube-player"><div className="phone-youtube-frame"><iframe title={current.title} src={"https://www.youtube.com/embed/" + current.id + "?autoplay=1&playsinline=1"} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen/></div><b>{current.title}</b><small>{current.channel}</small><a href={"https://www.youtube.com/watch?v="+current.id} target="_blank" rel="noreferrer"><ExternalLink size={14}/> Open on YouTube</a></div>}
    <small className="phone-online-attribution">Playback uses the official YouTube embedded player; ads and player controls may be shown.</small>
  </section>;
}
