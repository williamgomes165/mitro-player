=== Mitro Player ===
Contributors: williamnicholasgomes
Tags: video, audio, accessibility, youtube, vimeo
Requires at least: 6.0
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.2.3
License: GPL-3.0-or-later
License URI: https://www.gnu.org/licenses/gpl-3.0.html

Free, open source media player built first for disabled people, and for children and young people with SEND: captions, transcripts, audio description.

== Description ==

Mitro Player is built first for disabled people, and for children and young people with SEND. That is not a slogan added afterwards; it is the order the features were built in. A deaf reader gets captions and a full transcript that follows the media. A blind reader gets audio description. A reader who finds sound hard to follow, or who reads more easily than they listen, can read along with a poem or a story instead of only hearing it. A reader who cannot use a mouse gets full keyboard control with focus they can see. A reader who needs to stop, rest and come back finds the player remembering where they left off, on their own device, with nothing about them sent anywhere by the player itself. Nothing plays with sound until the reader chooses it.

Mitro Player gives a WordPress site a single, consistent player for:

* YouTube and Vimeo films, behind a light click-to-play facade in the site's own styling, so pages stay fast until a reader presses play
* Self-hosted video files, with poster images, WebVTT captions and WebVTT chapters
* Audio, for readings and audiobook samples, with optional caption tracks
* Playlists of YouTube or Vimeo parts, switched without leaving the page
* One accent colour, set once in Settings, applied to every player on the site

Accessibility is designed in from the start:

* An interactive transcript, built from the captions file (or a dedicated transcript file): each line highlights as the media plays, and selecting a line plays the media from that moment. For a poetry reading or an audiobook sample, a reader can read along, or read instead.
* Audio description in two forms: a descriptions file (WebVTT) spoken aloud by the visitor's own device voice, and a described version of the media file, offered as a switch.
* A clickable chapter list alongside the player, with the current chapter marked.
* Full keyboard operation and screen reader support, through the Plyr engine, with clear visible focus on every control the plugin adds.

For YouTube and Vimeo embeds, supply a transcript or captions file of your own (transcript="...") and the transcript panel works with the embedded player too.

New in 1.2.0, each piece designed to be calm and reader-led:

* Presets: name a look once in Settings and apply it to any player with preset="Name"; changing the preset changes every player that uses it.
* Resume: the player can remember where a visitor stopped and carry on from there. The position is stored only in the visitor's own browser. Mitro Player itself collects nothing, tracks nobody and phones nothing home.
* A sticky player that keeps a playing video in the corner while a reader scrolls, with a clear way to close it.
* A silent moving preview for self-hosted video, which never plays sound until the reader chooses to watch, and which stands still for readers who prefer reduced motion.
* Start times (start="90"), so a link can begin a reading at the exact poem or chapter.
* A closing panel shown when the media ends: one calm message and one link, set by the editor, never a form and never a demand.
* Picture-in-picture, AirPlay and a download button for self-hosted files, so a reader can take a sample away and listen in their own way.

== Installation ==

Upload the plugin zip in Plugins, Add New, Upload Plugin, then activate. Use the [wng_player] shortcode:

[wng_player youtube="VIDEO_ID"]
[wng_player vimeo="VIDEO_ID"]
[wng_player src="https://example.com/film.mp4" poster="https://example.com/poster.jpg" captions="https://example.com/captions.vtt"]
[wng_player audio="https://example.com/sample.mp3"]
[wng_player youtube="ID1" playlist="ID2,ID3"]
[wng_player src="https://example.com/film.mp4" captions="https://example.com/captions.vtt" chapters="https://example.com/chapters.vtt" descriptions="https://example.com/descriptions.vtt" described="https://example.com/film-described.mp4"]
[wng_player audio="https://example.com/poem.mp3" captions="https://example.com/poem.vtt" preset="Readings" resume="yes"]

== External services ==

Mitro Player itself sends no data anywhere: no tracking, no analytics, no accounts. Two things involve third parties, both under the reader's control:

* YouTube and Vimeo films are shown behind a click-to-play facade. Nothing is loaded from YouTube or Vimeo until the reader presses play, except the film's thumbnail image, which is loaded from YouTube's image CDN (i.ytimg.com). After play is pressed, the film plays in the standard YouTube or Vimeo embedded player, under those services' own terms and privacy policies (YouTube: https://policies.google.com/privacy; Vimeo: https://vimeo.com/privacy).
* Caption, transcript, chapter and description files are loaded from the addresses the site editor puts in the shortcode, normally the site's own media library.

Playback positions and preferences (volume, speed, captions) are stored only in the visitor's own browser, on their own device, and are never transmitted.

The bundled Plyr engine is MIT licensed; its full source is at https://github.com/sampotts/plyr

== Changelog ==

= 1.2.3 =
* The bundled Plyr library is updated from 3.7.8 to 3.8.5, the current stable release.
* The readme's privacy wording is made exact: the player itself collects nothing, tracks nobody and phones nothing home, and the description now says so in the same terms as the External services section, which discloses the YouTube thumbnail loaded before play.

= 1.2.2 =
* Review-proofing: translators comments added, preset index output escaped, tested-up-to brought current, the short description trimmed to the directory limit, and the start-time and resume restore made resilient. No reader-facing change.

= 1.2.1 =
* Submission build for the WordPress.org directory: every user-facing string is translation-ready under the mitro-player text domain (admin, shortcode and player controls alike), the contributor name and text domain are corrected, tag order and the external-services disclosure are in place.

= 1.2.0 =
* Built first for disabled people, and for children and young people with SEND: the descriptions, the settings page and the feature order now say so and mean it.
* Presets: named looks saved in Settings, applied with preset="Name", updated everywhere at once.
* Resume playback, stored only in the visitor's own browser; playback preferences (volume, speed, captions) remembered the same way.
* Sticky player, silent preview for self-hosted video (reduced-motion safe), start times, a calm closing panel with one editor-set link.
* Picture-in-picture, AirPlay and download controls where the media allows them.

= 1.1.0 =
* Interactive transcript panel (from the captions file, or a dedicated transcript file), with follow-along highlighting and click-to-play lines.
* Audio description: a descriptions WebVTT spoken by the visitor's own device voice, and a described-version switch for self-hosted media.
* Clickable chapter list with the current chapter marked.
* Visible focus styling on every control the plugin adds.

= 1.0.0 =
* First release: YouTube, Vimeo, self-hosted video and audio; facades; captions and chapters; playlists; accent colour setting.
