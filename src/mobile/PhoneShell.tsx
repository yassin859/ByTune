/** One-column phone layout: search on top, the page, a mini player and bottom tabs. */
import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, Home, Library, Pause, Play, Search, Settings, SkipBack, SkipForward } from "lucide-react";
import { usePlayer, shownTrack } from "../stores/player";
import { useUI, type ViewName } from "../stores/ui";
import { upgradeArtwork } from "../lib/artwork";
import "./phone.css";

const TABS: { name: ViewName; label: string; icon: typeof Home }[] = [
  { name: "home", label: "Home", icon: Home },
  { name: "search", label: "Search", icon: Search },
  { name: "library", label: "Library", icon: Library },
  { name: "settings", label: "Settings", icon: Settings },
];

const time = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function FullPlayer({ onClose }: { onClose: () => void }) {
  const track = usePlayer(shownTrack);
  const playing = usePlayer((s) => s.playing);
  const position = usePlayer((s) => s.position);
  const duration = usePlayer((s) => s.duration);
  const { toggle, next, prev, seek } = usePlayer.getState();
  if (!track) return null;
  return (
    <div className="phone-full" role="dialog" aria-label="Now playing">
      <button className="phone-icon" onClick={onClose} aria-label="Close player">
        <ChevronDown />
      </button>
      <img className="phone-art" src={upgradeArtwork(track.thumb)} alt="" />
      <div>
        <h1>{track.title}</h1>
        <p>{track.artist}</p>
      </div>
      <div>
        <input
          type="range"
          aria-label="Seek"
          min={0}
          max={duration || 1}
          value={Math.min(position, duration || 1)}
          onChange={(e) => seek(Number(e.target.value))}
        />
        <div className="phone-times">
          <span>{time(position)}</span>
          <span>{time(duration)}</span>
        </div>
      </div>
      <div className="phone-transport">
        <button className="phone-icon" onClick={() => prev()} aria-label="Previous">
          <SkipBack />
        </button>
        <button className="phone-icon phone-play" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause /> : <Play />}
        </button>
        <button className="phone-icon" onClick={() => next(true)} aria-label="Next">
          <SkipForward />
        </button>
      </div>
    </div>
  );
}

export function PhoneShell({ children }: { children: ReactNode }) {
  const view = useUI((s) => s.view.name);
  const canBack = useUI((s) => s.navPast.length > 0);
  const query = useUI((s) => s.searchQuery);
  const { navigate, goBack, setSearchQuery } = useUI.getState();
  const track = usePlayer(shownTrack);
  const playing = usePlayer((s) => s.playing);
  const toggle = usePlayer((s) => s.toggle);
  const [full, setFull] = useState(false);
  const [draft, setDraft] = useState(query);

  return (
    <div className="phone-shell">
      <header className="phone-top">
        <button className="phone-icon" onClick={goBack} disabled={!canBack} aria-label="Back">
          <ChevronLeft />
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const text = draft.trim();
            if (!text) return;
            setSearchQuery(text);
            navigate({ name: "search" });
            (document.activeElement as HTMLElement | null)?.blur();
          }}
        >
          <input
            id="global-search"
            type="search"
            enterKeyHint="search"
            placeholder="Search songs, artists, albums"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </form>
      </header>

      <main className="phone-main">{children}</main>

      {track && (
        <div className="phone-mini">
          <button className="phone-mini-track" onClick={() => setFull(true)}>
            <img src={upgradeArtwork(track.thumb, 120)} alt="" />
            <span>
              <b>{track.title}</b>
              <small>{track.artist}</small>
            </span>
          </button>
          <button className="phone-icon" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause /> : <Play />}
          </button>
        </div>
      )}

      <nav className="phone-tabs">
        {TABS.map(({ name, label, icon: Icon }) => (
          <button key={name} aria-current={view === name ? "page" : undefined} onClick={() => navigate({ name })}>
            <Icon size={22} />
            {label}
          </button>
        ))}
      </nav>

      {full && <FullPlayer onClose={() => setFull(false)} />}
    </div>
  );
}
