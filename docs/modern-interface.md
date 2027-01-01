# Modern interface

Modern is an optional presentation of the same OTT-play catalogue, playback
session and controls. Classic remains available and remains the default for
new and existing installations.

## Enable or return to Classic

Open **Settings → Interface settings → Interface mode**, choose **Modern** or
**Classic**, and save. Cancelling the settings draft keeps the previous mode.
The preference is stored for the client, so selecting a provider or restarting
the player does not reset it.

The matching remote setting is `interfaceMode`:

```sh
ott t1 setting interfaceMode
ott t1 setting interfaceMode 1
ott t1 setting interfaceMode 0
```

`1` requests Modern; `0` selects Classic. Replace `t1` with the target player.
The stored key is `sInterfaceMode`; only integer values `0` and `1` are valid.
Unset or invalid saved values use Classic. The setting is application-scoped,
not part of an individual provider's settings.

Remote setting responses separate the saved value from `effective_value`.
While the renderer loads, application is reported as deferred with
`view_loading`; a failed load reports `effect_failed` while Classic remains
active. Read the setting again to confirm the effective mode.

**Interface mode** and **Interface theme** are separate settings. The theme
continues to control the existing palette, background and opacity settings.
Studio 2026 remains the default theme. Switching presentation preserves the
theme, including saved Classic custom colours. Modern adds its own consistent
card selection treatment and surface shapes.

## What changes

- The library fills the window, with a top navigation capsule for Home, the
  current library, Favorites and search. Provider and settings controls sit
  separately in the corner; category selection belongs to the catalogue
  heading. The provider control is labelled **Folders** and remains the
  management route for sources, visibility, order and settings; it is no
  longer described as a mandatory "Choose provider" step. Available navigation
  follows the same provider and access rules as Classic.
- Provider folders appear in a horizontal rail above catalogue content when
  enabled folders are discovered from the host configuration
  (configured M3U, Plex, Xtream, Stalker, VPortal, Torrent and Local profiles,
  plus recent or active entries). Each folder shows its provider name and
  lazy state: ready with item count, loading, empty, sign-in required,
  offline or unavailable. Folder order can be provided by the host; disabled
  or hidden folders are omitted.
- Media catalogues open in **Home**: a large selected-item backdrop, title,
  collection and available description above horizontal category shelves. Each
  source category keeps its own row and position; the All row also includes
  items without a category. Play
  and Description actions appear when the current screen supplies those
  actions. **Media library** switches to a poster grid of the same catalogue;
  it preserves selection and does not reload the source or start playback.
  The old split-screen preview does not take space away from the catalogue;
  playback continues in the same session.
- In **Media library** the provider rail starts with an **All** chip followed
  by the enabled provider folders. Choosing a folder reveals only that
  provider's categories (for example `M3U · News`) without switching the
  active provider; **All** restores the full grid. Home keeps its provider
  folder rail without **All**. Global search and Favorites stay available
  across all providers while a library folder is selected.
- Live channel catalogues use the same card and shelf components as media:
  artwork slot for the channel logo, the same title/meta text block, number
  badge, programme text and progress. Linear channel lists use landscape
  cards with the logo contained in the shared artwork slot; focused and
  playing cards use the same ring and badge as media cards.
- Media catalogues and mixed Favorites share both views. Home cards use a
  landscape artwork frame; Media library uses 2:3 posters. A title, available
  collection metadata and distinct playing/focus indicators identify each
  card. Plex uses `thumb` for posters and `art` for backdrops, with the other
  image as fallback; the access token is resolved at paint time and is never
  stored in catalogue records. Missing or failed artwork leaves a readable
  title and a simple letter placeholder.
  HTTP-only posters use the bounded native artwork bridge in Tauri and the
  local server bridge on HTTPS loopback pages. Hosted deployments need explicit
  HTTPS image-directory mappings. The visible window requests at most four
  bridged images at once and keeps a bounded, memory-only cache; leaving the
  source discards pending results. See [artwork transport](artwork-transport.md).
  VPortal previews show the synopsis rather than repeating the title, year and
  duration above it; Description keeps the full formatted source metadata.
- Settings and categories use a spacious single-column list inside the same
  navigation shell. Search and text entry use a scrollable editor with visible
  confirmation and cancellation controls. Context menus, dialogs, track
  selection and the playback OSD use the same surfaces and focus treatment.
- Playback uses an inset bottom sheet following the native LG presentation.
  Its background is 72% opaque, so the video remains visible underneath while
  text, icons and controls stay fully visible. Custom surface colours keep the
  same transparency.
  Context and a two-line title sit above one line of next-programme information
  or, when that is absent, the synopsis. A horizontal transport row sits below
  the metadata; the focused control expands to show its label. The timeline
  and its clocks follow the controls. On narrow screens the controls scroll
  horizontally so the last action remains reachable.
- The lower **Info** control opens the current programme or video's full
  description and available artwork. It reads playback metadata, independently
  of the last selected catalogue row. Long descriptions scroll by touch, wheel
  or Up/Down; Close and Back return to playback information.
- Favorites uses the existing client-wide store and source identity. Its
  indicator reports known membership and the toggle waits for the shared
  operation to finish. Channel list returns to the active mixed Favorites or
  provider view. Seek, audio and subtitle controls follow the current player's
  actual capabilities; changing the visual mode does not add decoder support.
- Previous and Next use the current shared media queue, channel list or mixed
  Favorites navigation. They appear only when that source proves a neighboring
  item; a media queue with repeat disabled stops at its bounds. Temporary
  playback commands retain the configured provider. These controls do not
  construct or persist a second playlist.
- The overlay follows live, archive and VOD state from the existing session.
  It opens on the normal info gesture or a pointer tap, auto-hides with the
  configured info timeout, and dismisses on Back, a click outside the panel or
  when a dialog, number entry, popup or list takes over. Play/Pause uses the
  same live pause, VOD resume and archive resume paths as Classic.
- Media descriptions, existing controls and their callbacks retain their
  original ownership. Actions and input handling remain shared with Classic.

This is a new presentation of the existing libraries, not a separate library
or recommendation service. System file pickers and operating-system permission
dialogs retain their native appearance.

## Design system: Plex as the reference

Modern uses one sans-serif family and one type scale for media and live
channels alike. The family is `--modern-font-family`; it overrides the
Classic font-family preference while Modern is active, so Liberation, Roboto
and PTSansNarrow are never mixed inside a Modern screen. Classic keeps its
existing font setting and styles unchanged.

Typography tokens are declared on `body.interface-modern` and consumed by
both card types and the shared hero:

| Token | Role |
| --- | --- |
| `--modern-font-family` | one sans-serif stack for the whole Modern UI |
| `--modern-type-hero-title`, `--modern-type-hero-title-home` | hero title and Home hero title |
| `--modern-type-hero-meta`, `--modern-type-hero-summary` | hero metadata and synopsis/programme |
| `--modern-type-card-title`, `--modern-type-card-meta` | media card and channel card title/meta |
| `--modern-type-badge` | channel number, playing badge and play glyph |
| `--modern-type-shelf-title`, `--modern-type-shelf-count` | shelf heading and counter |
| `--modern-type-eyebrow`, `--modern-type-caption`, `--modern-type-action` | eyebrow, caption and action buttons |

Shape, surface and focus tokens are shared by `.modern-card` (media/Plex) and
`.modern-channel` (TV channels), which always appear together:

| Token | Role |
| --- | --- |
| `--modern-card-surface`, `--modern-card-surface-selected`, `--modern-card-border` | card surface and border |
| `--modern-card-radius`, `--modern-art-radius`, `--modern-badge-radius` | card, artwork and badge corners |
| `--modern-card-shadow`, `--modern-card-shadow-selected` | resting and focused elevation and focus ring |
| `--modern-card-copy-padding`, `--modern-card-title-line-height`, `--modern-card-meta-line-height` | text block metrics |
| `--modern-card-title-lines`, `--modern-card-meta-lines` | title clamp (two lines) and single meta line |
| `--modern-shelf-gap`, `--modern-hero-gap` | shelf and hero rhythm |
| `--modern-hero-art-radius`, `--modern-hero-art-shadow` | shared hero artwork slot |
| `--modern-progress-height` | EPG and hero progress bar |

Both card kinds render the same DOM slots: `.modern-number`, `.modern-art`
(logo or backdrop/poster), `.modern-copy` with `.modern-title` (clamped to
two lines) and `.modern-meta`, plus `.modern-progress` for live channels.
Shelves use the same `.modern-shelf`, `.modern-shelf-heading` and
`.modern-shelf-track` for media and channels, with the same row height,
caption budget, hover/focus ring and playing badge. The hero block is shared
too: `#modernHero` holds the eyebrow, title, meta, progress bar, summary and
actions for both Plex media (art/poster and synopsis) and channels (logo or
banner, current programme and EPG progress). Sizes use `em`/`vh`/`vw` so
both 1920x1080 and 1280x720 TV viewports keep readable proportions, and long
titles wrap to at most two lines instead of overflowing the card.

## Navigation and shared state

In a poster grid, Left/Right move between cards and Up/Down move by the visible
column count. At list boundaries the selection stays within the available
items. Enter/OK activates the selected item through the same action as Classic.
Back, category selection, search and context actions retain their existing
behavior. Channel catalogues retain their linear navigation.

Home uses the categories supplied by the active channel-backed media
catalogue or Plex, followed by preview shelves from every other enabled
provider on the same screen. Left/Right stay within the focused category or
provider shelf; Up/Down and the mouse wheel move between all category and
provider rows. Returning to a row restores its previous position. Touch swipes
follow the same row and card navigation. Clicking a different card selects its
exact occurrence; clicking the selected card or pressing Enter/OK activates
it. For the active catalogue, activation runs the existing host action; for a
provider preview row, Enter/OK or the hero Play action hands the canonical
`{ providerId, itemId, kind }` reference to the host playback hook without
visiting **Choose provider** / **Folders** first. No decoder is started merely
by changing the presentation. Mixed global Favorites keeps its own shared
list, and screens without a category projection retain the single-row Home
view.

The active provider catalogue is not duplicated as a preview row. Preview
rows are bounded to 64 shelves and 500 items per shelf (and 2000 per provider
in the browse model), and are read lazily with at most two concurrent loads.
Each preview runs in an isolated temporary driver with memory-only storage, so
reading another provider does not replace the active session. Leaving the
screen, hiding Modern, switching to a menu or moving to Classic cancels queued
and in-flight previews, and late results are ignored; preview updates repaint
only when the shelf projection changes.

Playing from a non-active provider first switches the active provider through
the policy-checked host route (parental, kiosk and distribution rules are not
bypassed). The handoff then waits boundedly for the new provider driver and
channel catalogue to become ready (up to 15 seconds, or 30 seconds when a
parental PIN route is pending), aborts when a newer load supersedes it, and
falls back to opening the provider's folder list at the item when the entry is
a non-playable folder. Standby, kiosk and provider-allowlist checks are
re-validated before playback starts.

Up from the first category shelf enters the provider folder rail when enabled
folders are available. Left/Right move between folder chips and Enter/OK opens
the focused folder through the policy-checked host provider selection route.
Down or Back returns to the same catalogue content; Up from the folder rail
reaches the Home actions or top navigation capsule. When no folder model is
available, Up from the first shelf keeps the previous Home-actions/navigation
path; otherwise Up from a catalogue screen still reaches the selected item's
Play/Description actions and then the navigation capsule.
Down returns through the actions to the same selected catalogue item; Back
returns directly to it. Home and Media library change presentation only;
Favorites, search, category, provider and settings controls use the existing
host routes. An open text editor or confirmation dialog keeps input ownership
until it closes; covered navigation cannot change the provider behind it.
Option pages do not expose a hidden catalogue-category action.

During full-screen playback with playback controls inactive, the default **Up**
button selects the next channel or file and **Down** selects the previous one,
in both Classic and Modern. This
also applies while watching an archive or VOD item. Navigation follows the
current category, mixed Favorites or temporary media queue, including its
existing order and wrapping policy. Custom mappings apply when an active queue
or control panel does not own the buttons; the separate minute-seek actions
remain available. Temporary Plex queues keep their existing Up/Down behavior:
next/previous item in the queue.

An information banner displayed automatically after a channel or programme
change is passive. It does not focus the scrubber or take over the playback
keys: repeated Up/Down presses continue through the list, and ordinary PC
Left/Right presses keep controlling volume. Info or a pointer action opens the
interactive controls. Enter/OK activates their keyboard navigation when the
automatic banner is already visible; when the banner is hidden, Enter/OK keeps
its normal playback or channel/media-list action.
Programme updates and seek feedback retain the current interaction mode. If
you open the controls while a new item is loading, its later arrival does not
take away that focus. A newly accepted channel, Favorite or queue selection
starts with passive information again.

On PC, showing playback information alone does not take over the arrow keys:
Left/Right keep controlling volume and Up/Down keep selecting the next/previous
item. Tab or directly selecting a control enters control navigation. The
existing modified-arrow seek shortcuts still reach the shared playback handler.
With deliberate control focus, Left/Right seek on the scrubber or move between
buttons in the action row, and Enter activates the selected control.

Remote navigation follows the vertical layout: Up from the timeline reaches
the action row; Down reaches the lower Info control when available. Down from
the actions and Up from Info return to the timeline. Up from the action row
and Back dismiss the panel. A dialog or text entry keeps input priority.
Kiosk restrictions remain
in force and are not relaxed by switching the presentation.

The two modes share the current provider, category, global Favorites, selected
item, source order, playback position, volume and track choices. Switching the
mode redraws the visible catalogue; it does not reload the playlist, restart
the decoder or create a new Favorites store. A different number of visible
cards may move the selected item's screen position while keeping the same
selection.

## Large libraries and small screens

The grid renders only the current page. It does not create an image element
for every item in a large local, Plex or VPortal catalogue. Existing background
catalogue loading and source availability rules still apply.

Column and row capacity adapt to the available catalogue area and interface
font scale. Category Home mounts at most two rows of eight cards, advancing the
visible window as the selection moves; single-row sources mount at most eight
cards. Media library mounts at most two rows and sixteen cards. Category
membership is retained by the host rather than flattened or copied on repaint.
The top navigation becomes more compact
on narrow windows; text editors and dialogs remain scrollable. Modern does
not overwrite the saved Classic row count. The
existing font family and **Font size, %** setting continue to apply; subtitle
styling remains separate. Focus decoration avoids layout-changing animation,
and the small decoration transitions are disabled when the platform requests
reduced motion. No backdrop blur, new web font or external artwork service is
required.

The shared web presentation does not synthesize chapter markers or a credits
countdown when the current provider/player does not supply those capabilities.
Native-only playback features remain platform-specific. The native LG package
has its own build; this frontend change reaches the web, Tauri and Capacitor
packages through their shared Modern asset.

The playback reference is the installed native LG 0.3.0 build from FOSS
`609f1b5dd3df3613164b65f91d98603a0638a299`, rather than an unverified current
branch. Its inset sheet, metadata hierarchy, focused button captions and
actions–timeline–Info navigation are adapted to the existing web theme and
responsive layout. The web implementation retains its shared progress element,
provider commands and decoder; the elapsed clock stays below the timeline's
left edge. This is a common frontend implementation, not an embedded native
LG executable.

## Availability and fallback

The shared browser, OTT-server, Tauri and Capacitor frontend uses the same
Modern presentation asset. TV wrappers loading that frontend use the same
setting. A device must receive the updated frontend and its matching optional
asset before Modern can be used; this is not a claim that every physical TV
model has been certified.

Classic startup does not load the Modern JavaScript asset. When Modern is
requested, the player loads that asset with a bounded timeout. If it cannot be
loaded or initialized, or the rendering engine lacks CSS Grid support, Classic
remains usable and the player displays a message. The requested preference is
retained separately from the effective
mode. Select Classic, then Modern to retry; verify the installed frontend
version and asset availability if the message returns.

## Implementation and validation

The catalogue, playback overlay and focus treatment are an independent
implementation built on the player's existing HTML/CSS, fonts, data models and
actions. No third-party source code, logo, screenshots or demonstration artwork
is bundled. Runtime artwork comes from the selected provider or media source.

The overlay is one optional asset with the catalogue renderer; Classic startup
loads neither. Its layout is responsive from phone portrait and landscape to
the ten-foot television layout, honors safe-area insets, uses semantic buttons
and a slider, and keeps at least 44 CSS-pixel touch targets. Release validation
must cover the actual frontend bundles, settings persistence, switching while
playing, keyboard/pointer/touch navigation, dialogs and number entry over
playback, missing artwork and the responsive layouts.
