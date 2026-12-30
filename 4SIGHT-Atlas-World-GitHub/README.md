# 4SIGHT Atlas · Pyramid Bakti

A Malaysia-centred public data map for reviewing traffic cameras, airport conditions, weather, marine observations and regional alerts.

![Atlas interface, captured with test responses](preview.png)

## World cameras

Choose **Cameras → World cameras**. Filter by publisher, country label or media type, then search by name or city. Click a numbered map cluster to zoom. Selecting a record opens its details and requests media on demand. The country label MY currently includes Tanjung Karang, Sungai Buloh and Kapar. Provider labels are preserved, so a country may appear by name and code.

The offline directory combines two public OSIRIS all-region responses on 30 December 2026 UTC. It contains 65,005 listings across 236 provider labels. Listings can overlap. 20 of 157 region groups were pending on both pulls and individual group retries. The pending list is visible in the app. The snapshot is a directory, not a recording archive. No footage is bundled.

**Sync all regions** requests https://osirisai.live/api/cctv?region=all and replaces this tab's index after a successful response. Counts vary. Reload restores the bundled index. Use the Python relay when direct access fails. Neither Atlas nor the relay circumvents publisher permissions. A directory entry is not evidence of an active camera. Links that require unsupported HTTP, IP literals or apparent credentials have been omitted. Some records only link to a publisher. HLS playback depends on browser, codec and cross-origin support. Media requests go to the publisher or its OSIRIS-hosted public route.

Data attribution: [OSIRIS](https://github.com/simplifaisoul/osiris) and the credited operators. The public directory is sourced from the OSIRIS API. See OSIRIS-LICENSE.txt for the project's MIT notice and HLS-LICENSE.txt for hls.js 1.6.16. These software notices do not grant permission to redistribute operator footage or guarantee database republication rights. Check provider terms before public or commercial publication.

## Run locally

Use Python 3.10 or later. There are no package installs or API keys.

```sh
python3 relay.py
```

Open http://127.0.0.1:8787 in a browser. The server listens only on loopback and relays the public URLs in sources.json. Stop with Ctrl+C. The relay caches responses for 55 seconds. It does not proxy camera footage or imagery.

## GitHub Pages

Upload the extracted files at the repository root. Choose the root of the main branch as the Pages source. The site works without a build. On Pages and in the standalone HTML, requests go straight to providers. Browser cross-origin rules and provider limits can block some layers, particularly news. Use the local relay for broader coverage. No secrets or private deployment files belong in the public repository.

## Review a location

1. Open Cameras and choose a publisher. Selecting a camera switches to a closer 2D view. Expand a snapshot or try the video button where available. The directory time may differ from frame capture time.
2. Select a nearby observation to compare its source and time. Nearby means within 100 km, with up to five results. Overlapping locations can also be found using Search.
3. Switch layers using the checkboxes. Select a name for the source status and record list. A zero count may mean a valid empty result. A failed refresh is marked and previous results may remain visible.
4. Brief downloads enabled public records as JSON, including non-geographic entries. It excludes session cameras and the private registry. The export is not restricted to the viewport. Review publisher terms before sharing data.
5. Session feeds accept authorised, public HTTPS images or browser-playable video URLs without credentials or query strings. They disappear on reload. Publisher links are separate from embedded feeds.

## Coverage and attribution

| Area | Connections and limits |
| --- | --- |
| Cameras | OSIRIS world directory plus Singapore LTA via data.gov.sg, Transport for London JamCam, Caltrans District 4. Camera availability changes. No footage bundled. |
| Air | ADSB.lol near Kuala Lumpur, NOAA Aviation Weather Center METARs at 10 airports, optional OpenSky regional positions. OpenSky returned 503 during testing. Aircraft details omit personal identifiers. |
| Maritime | Open-Meteo wave conditions at four points. The 39 ports and 10 passages are approximate static references. No AIS vessel feed. |
| Hazards | USGS earthquakes, GDACS RSS and NASA EONET open events. Category windows vary between 7 and 60 days. EONET layers may overlap and include only point geometry. Wildfire events are not FIRMS thermal detections. |
| Weather | MET Malaysia via data.gov.my, NEA Singapore rain stations, Open-Meteo weather and air quality at 10 cities. Warnings and forecasts without coordinates stay in the record list. |
| Space | Where the ISS at?, NOAA SWPC planetary Kp and space weather bulletins. No full satellite catalogue. |
| News | BBC World and Al Jazeera RSS headlines link to publishers. No inferred conflict coordinates. |
| Maps | Natural Earth via world-atlas, simplified borders for orientation only. NASA GIBS Terra imagery requests the date two days before browser time, with Blue Marble fallback. Clouds, delays and gaps are possible. |

The 28 controls include 24 original network sources, one global camera index with online sync, two reference layers and one session camera list. Counts include overlapping observations. Provider timestamps may be old. Neither the globe nor its simplified 2D map is suitable for navigation, emergency decisions or precise site boundaries.

The public project is independent of the company’s authenticated deployment. The fixed endpoint list is mirrored in config.js for static use. Keep both copies consistent when editing providers. Third-party content remains subject to its publishers’ terms. Verify commercial display and attribution rights before deployment.
