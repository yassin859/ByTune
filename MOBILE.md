# ByTune on Android: starter and porting plan

## Status

This is a starting point, **not a working mobile app**. It adds a phone layout and a
Capacitor config. Nothing that depends on the desktop backend works on a phone yet:
search, streaming, downloads, lyrics, accounts and saved library.

| Added | Where |
|---|---|
| Phone shell: search, tabs, mini player, full player | `src/mobile/` |
| Switch to the phone shell on small screens | `src/App.tsx` |
| Guest entry when there is no desktop bridge (mobile build only) | `src/lib/session.ts` |
| `npm run build:mobile` | `package.json` |
| Capacitor config | `capacitor.config.json` |

The pages themselves (Home, Search, Library, Settings and so on) are still the desktop
ones with less padding. Expect overflow and hover-only controls.

## What the APK does today

The phone build (`VITE_TARGET=mobile`) shows `src/mobile/LocalPlayer.tsx`: pick audio files,
search them by file name, play, pause, seek and skip. The picked list is not saved between
launches, and background or screen-off playback is untested. Online search and streaming
are not built.

## Build the APK

Needs Node, Android Studio and the Android SDK. Check the Capacitor docs for the
versions its current release requires.

```bash
npm ci
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
npm run build:mobile
npx cap add android
npx cap sync android
npx cap open android     # then Run on a device
```

## What has to be rewritten

The UI talks to Electron through `window.bytune` (`electron/preload.ts`). A phone needs
its own implementation of that interface, backed by web code and native plugins.

| Area | Desktop files | Android approach | Size |
|---|---|---|---|
| Saved library and settings | `persist.ts` | Capacitor Preferences or SQLite | Small |
| Catalog and search | `ytm.ts`, `music-service.ts` | Reuse the parsing; send requests through native HTTP to avoid CORS | Medium |
| Stream URLs and PO tokens | `po-token.ts`, `po-page.ts`, `music-service.ts` | Replace JSDOM with a hidden WebView | Large, highest risk |
| Audio proxy and background play | `stream-proxy.ts`, `media-controls.ts` | Native Media3 service with notification controls | Large |
| Lyrics | `lyrics.ts` | Reuse most of it; replace Node-only parts | Medium |
| Accounts, sync, Rooms | `supabase.ts`, `sync.ts`, `rooms.ts` | Reuse logic; new secure storage and deep links | Medium |
| Downloads and local files | `downloads.ts`, `local-library.ts` | Filesystem and MediaStore plugins | Large |
| Mini player window, tray, updater | `pip.ts`, `updater.ts` | Drop | None |

Equalizer, crossfade and Automix use Web Audio in the UI code. They need testing with the
screen off, and may have to move into the native player.

## Suggested order

1. Build the APK and check the layout on a real phone.
2. Prove one song can be resolved and played with the screen off. If this fails, stop and
   rethink before porting anything else.
3. Storage, search and library.
4. Lyrics, accounts, Rooms.
5. Downloads and local files.

## Risks

- **Store listing:** an app that streams from YouTube without its permission is likely to
  be rejected by Google Play and the App Store, and may breach YouTube's terms. Plan on
  direct APK installs, and consider a local-files-only edition for stores.
- **iPhone:** needs a Mac with Xcode and a separate native audio layer. Not covered here.
- **License:** the project is GPL-3.0, so a distributed mobile build must publish its source.
