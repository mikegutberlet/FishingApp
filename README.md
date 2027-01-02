# Tackle Box: a private fishing app

A Fish Deeper–style app that keeps all of your data on your own device. No account, no server, no analytics.

<img src="docs/screenshot-conditions.png" width="300" alt="Lake conditions screen">

## What it does (MVP)

| Area | What you get | Data source |
|---|---|---|
| Map | Satellite/street map, your lakes, every catch pinned, depth maps overlaid | OpenStreetMap / Esri tiles |
| Conditions | Now, next 24 h, 7 days: temp, wind speed/direction/gusts, pressure + trend, clouds, rain chance, sunrise/sunset, moon phase | Open-Meteo (free, no key), moon computed locally |
| Water | Flow, gauge height and water temp from the nearest USGS gauges | USGS Water Services (free, no key) |
| Windy | Live Windy wind map embedded on each lake, plus a link that opens Windy with your Premium login | Windy embed |
| Depth charts | Import your Deeper soundings (CSV, GPX, KML) and see them as a colored depth map | Your own exports |
| Stocking | Stocking history per lake, totals by year, CSV import, link to the state report | You / state DNR downloads |
| Lake info | Acres, max depth, clarity, species, regulations, access, DNR links | You / state DNR pages |
| Catch log | Species, length, weight, depth, water temp, lure, technique, photos, GPS spot, released. Weather, wind, pressure trend and moon are captured automatically, also for catches logged later | Device |
| Notes | Per-lake notes, optionally pinned to a spot | Device |
| Stats | By species, lake, lure, hour, pressure trend, moon phase, depth band | Device |
| Backup | Export/import one JSON file (photos included), optionally password-encrypted, to move devices or keep a copy | Device |

It is a PWA: open it once in Safari/Chrome, choose **Add to Home Screen**, and it behaves like an app and opens with no signal (map tiles you've already viewed are cached).

## Conditions and forecasting

* **Bite windows:** solunar major periods (2 h around moon overhead and underfoot) and minor periods (1 h around moonrise and moonset), computed on the device, rated 0–4 stars by moon phase and overlap with sunrise/sunset. Marked on the 24-hour strip and listed for each of the 10 days.
* **Weather alerts:** National Weather Service alerts in effect at the water show as a banner on Conditions.
* **Rain radar:** map layer *Rain radar* (RainViewer, last 2 hours, play or scrub). RainViewer's free tiles stop at zoom 7, so it is blocky up close.
* **Wind on the water:** which bank the wind is blowing into, with the next big shift; map layer *Wind on my lakes* puts a wind arrow on each saved water.
* **Flow vs normal:** for USGS stream gauges, today's flow as a percent of the median for this date over the gauge's record, with a fishable / high / blown-out read on rivers.
* **Today (home screen):** your starred waters at a glance: weather, wind and which bank it's blowing into, the next bite window, 7-day level change, and new or upcoming CDFW plants, with NWS alerts flagged. Star a water with ☆ on its page.
* **Your day (weather call for your craft):** pick shore, float tube, kayak or small boat once. Each water gets a green / amber / red strip of safe hours ("Float tube: good till 11, off by 1") with storm timing ("Thunderstorms 1–5 pm: off the water by noon"), on Conditions, Today and Plan a trip. The Conditions card adds the trip-day lines: dawn and tonight's low, rain, smoke (Open-Meteo air quality), water temperature with a PFD reminder, and last light with when to start walking out.
* **Day plan:** wake, leave-by, on the water (first light, a bite window or your own time), wind up and turnaround, worked back from your typed drive time (kept with the water, never sent anywhere) and the walk from Getting there, as calendar alarms (.ics).
* **Weather-turning watch:** on the trip screen, the next 2 hours for your craft and a loud banner when gusts, storms, rain or a new NWS warning are coming ("Gusts 22 mph by 12:15. Head for the ramp."). It refreshes every 5 minutes while the screen is open; iPhones run nothing in the background.
* **River rising line:** each USGS gauge shows the change over the last hour ("Up 0.6 ft in the last hour: rising fast"), with a banner on rivers when it jumps.
* **Plan a trip:** pick a day in the next 10 and your saved waters are ranked 0–10 by wind, rain, temperature, pressure trend, solunar rating, days since the last plant and lake-level trend, with the reasons and the best time to be on the water.

## Logging and journal

* **Trip mode** (Journal → Start a trip, or the Log view): records your GPS track while the app is open, with big one-tap **Catch / Bite / Lost** buttons and a species picker built from your recent catches. Each tap is stamped with the time and your spot; add a length and photo right away or later. iPhones stop location updates when the screen locks, so trip mode keeps the screen on by default. The end-of-trip page shows time on the water, fish per hour, bites and lost fish, distance, and the track with every catch on a map.
* **Journal**: a rating, who you fished with, a write-up and photos for each trip, or for a past day without trip mode. The timeline lists trips, catches and notes newest first.
* **Search and filters** (Journal → Timeline): search species, lures, notes and waters, and filter by species, water, kept or released and dates; matching catches are listed whether or not they were on a trip.
* **Catch page**: tap any catch for its photos large (swipe, tap for full screen), size, water, lure, conditions and moon, a pin on the map, older/newer, and Edit / Share / Delete (`views/catch.js`).
* **Photos on the catch form**: add several per catch. The first photo of a new catch fills in When and the spot (and picks your saved water) from the photo's own time and GPS, read on the device.
* **Weather for catches logged later**: a catch logged more than 3 hours after the fact, or saved offline, gets that hour's weather from Open-Meteo's free archive (only the water's coordinates and the date are sent). Journal → Stats offers to fill it in for older catches that have none (`past-weather.js`).
* **Faster logging**: *Same as last* copies the water, species, lure, technique, depth, clarity, spot and tags from your newest catch; *How many* logs a stringer in one go (the size, photos and notes go on the first). Tags (boat, shore, tournament…) with one-tap chips of the ones you use, and a Tag filter in the Journal.
* **Never lose a catch**: a new catch you've started is kept on the device (without photos) if the app closes, and deleting a catch shows an Undo bar instead of a confirm box.
* **Calendar** (Journal → Calendar): each month with every day shaded by fish caught, trip and note marks; tap a day for its trips, catches and notes (`views/calendar.js`).
* **Spreadsheet export**: Settings → *Catch log as a spreadsheet (CSV)*, or *Export* on filtered Journal results (`catch-csv.js`). Sizes in your units; no photos.
* **Catch temps in °C**: Settings → Units → Water & air temp converts water temp on the form and the water and air temps on catch cards, the catch page and the CSV. Stored in °F.
* **Personal bests and life list**: every species you've caught, when and where first, longest and heaviest, overall and per water. A blank weight is estimated from length with standard-weight formulas for the species (shown with ≈).
* **Tackle box**: your lures and baits with photos; pick one on the catch form and see how many fish each has caught.

## Before you go, on the water, after

* **Before you go** (a water's page, Plan a trip, or the Start trip form): one checklist for a water and a day. The license that water takes (your saved licenses now carry a state; Topaz Lake and Lake Tahoe take either California's or Nevada's, the Columbia and Snake border reaches either neighbor's), add-ons like report cards and two-rod validations, boat rules when you bring one (each state's mussel sticker or AIS decal, and waters that inspect every boat), passes (Adventure Pass and Northwest Forest Pass only where the water or the forest around it needs one), bear canisters for a night out, layers from the forecast, the lures that worked on your days most like this one (and whether you have any left), whether the map is saved for offline, last trip's "next time" note, and your own items for every trip, this water or overnight. Hand-kept rules live in `trip-rules.js` (`views/before-go.js`).
* **Bag count in trip mode**: today's kept fish against the daily limit and what you hold against the possession limit, read from the state's regulations for the water (California special and statewide rules, NDOW region and special limits, ODFW zone limits and exceptions). Untick *Released* to count a fish as kept (`bag.js`).
* **Troll / drift readout**: big speed and heading from the GPS in trip mode; while it's on, each fish and bite saves the speed, and the trip page says what speeds the fish came at (`troll.js`).
* **Lost lure**: one tap logs a snag, takes one off what you have on hand, and puts it on the **restock list** (Journal → Tackle box), with *Bought* and *Copy the list* (`lost-lure.js`).
* **Debrief at the truck**: after *End trip*, what worked (chips from the day's catches) and a "next time" note that comes back when you start a trip there again; **share card** makes a picture of the day with no map or spot, the water's name optional (`views/debrief.js`).
* **Not sure?**: on the catch form and in trip mode, tips for fish that look alike when the rules differ (bull vs brook trout, coho vs Chinook, hatchery vs wild, rainbow vs steelhead, green vs white sturgeon, cutthroat vs rainbow, wiper vs striper, the black basses), only in the states where it matters (`lookalikes.js`).
* **Report lines**: the latest NDOW fishing report or ODFW Recreation Report line for Nevada and Oregon waters on Plan a trip and the Today cards (`report-line.js`).
* **From photos**: pick old fish photos and Tackle Box reads the date and GPS on the device, matches the water (yours or any California water), and makes draft catches to confirm.
* **Units**: inches or cm, pounds or kg, feet or meters (⚙️ gear, top right). Records are stored in inches, pounds and feet.

## Water data and safety

* **Regs & safety tab** on every water: special regulations that name the water (Title 14 §7.50 trout, §7.40 salmon/steelhead, §5.00 black bass, §5.15 catfish, plus county-wide rules), matched by name, kind of water and county, with 🟢/🔴 for open or closed today; the statewide rules for the species; current toxic algae advisories; and OEHHA advice on how often you can eat each fish. The CDFW booklet and posted signs are still the final word.
* **Toxic algae banner** at the top of a water's page when the Water Boards have a Caution, Warning or Danger advisory on it, and a *Toxic algae advisories* map layer (on by default).
* **Getting there** tab on every water: whether you can drive to it and in what (paved road, dirt road fine for cars, high-clearance only, OHV only, or hike-in and how far), which nearby trails allow hiking, mountain bikes, motorcycles or ATVs, seasonal open dates, locked gates, who manages the land (and what that means for passes and permits) and a Wikipedia summary. Looked up live from the USFS Motor Vehicle Use Maps, USFS roads and trails, BLM routes, USGS PAD-US, OpenStreetMap and Wikipedia; every fact links to the record it came from, and *Show roads & trails on map* draws them. Big lakes and rivers ask which shore or stretch you mean. Answers stay on the device for 90 days (`access-lookup.js`, `access-rules.js`, `views/tabs/access.js`).
  * **The walk in**: the shortest way along mapped trails from a drivable road to the shore, with its elevation profile (Open-Meteo), climb, time each way by Naismith's rule, and directions to where you start walking.
  * **Today**: measured snow at the nearest NRCS SNOTEL station (or the Open-Meteo model at the water's elevation) and the snowfall forecast; wildfires and prescribed burns within about 30 miles (NIFC WFIGS, with InciWeb pages and the forest's closure orders); seasonal roads say whether they're open now (`access-now.js`).
  * **Cell signal**: what you and your crew noted per carrier, and the nearest cell mast mapped in OpenStreetMap.
  * **Your access notes** on each water (what it takes, the road, where to park with a pin, launch, gates and gate code, signal, photo), shared with friends through *Share with your crew*; a gate code goes only when you tick it (`access-notes.js`).
* **Camping** tab on every water: the campgrounds within about 10 miles of the shore, closest first, with who runs them, sites, fees, season, open or closed now, drinking water, toilets, showers, hookups, dump stations, RV length, reservable or first-come, and a Recreation.gov or ReserveCalifornia booking link; filters for free, reservable, drinking water and RVs; *Check open sites this weekend* counts the open Friday and Saturday sites at reservable federal campgrounds. **Dispersed camping** says, from the land manager within about 2 miles of the shore, whether free camping outside a campground is generally allowed (National Forest, BLM), backpack-only (wilderness) or not (state parks, Reclamation, private…), with the stay limits (36 CFR 261.58, 43 CFR 8365.1-2), the forest's closure orders, the Forest Service's mapped dispersed camping areas, and the state's campfire rules (California campfire permit). *Show campgrounds on map* adds a *Campgrounds* layer. Looked up live from USFS recreation sites (INFRA) and recreation opportunities, Recreation.gov, BLM recreation sites, California State Parks, OpenStreetMap and PAD-US; every fact links to its record; kept on the device for 7 days (`camping.js`, `camping-rules.js`, `views/tabs/camping.js`; dev check `scripts/dev/check-camping.mjs`).
* **Access & facilities** on the Getting there tab: boat ramps, fishing piers, parking near them, campgrounds, marinas, boat rentals and bait & tackle from OpenStreetMap, with distance and directions; map layer *Ramps & access* when zoomed in. California, Nevada and Oregon each get a monthly build (`scripts/build-state-access.mjs`), and the same lists feed the *Getting on the water* filter, the map's cards and Compare.
* **The archive** (`docs/corpus/`): a durable copy of what the app knows about every stocked water, one JSON file per water with every fact's source and date, hand-kept notes and book excerpts that survive refreshes, a readable catalogue per state and a changelog. It is private: `scripts/build-corpus.mjs` runs nightly on your own computer into a folder you keep (NAS, Google Drive), not in this repo, and packs it into one file the app imports (⚙️ gear → Import, `private-corpus.js`). When a live source doesn't answer or you're offline, Getting there and Camping fill in from the archive and say so; the Info tab shows the water's archive card (`corpus.js`, `views/corpus-card.js`).
* **Plant calendars:** each stocked water has a calendar feed (`data/ca/ics/<stockId>.ics`); *Subscribe to plants* on the Stocking tab adds it to Apple or Google Calendar, with no server knowing who subscribed.
* **New since last visit:** the lake list badges saved waters with CDFW plants added since you last opened their Stocking tab.
* **Catch form warnings:** as you log a catch, a *Check the regs* box above Save flags a closed season, catch-and-release-only rules, wild fish that must go back, size minimums and the daily bag limit (counting what you've kept there that day). It never blocks saving. `CA.regsFor(lake)` and `CA.catchWarnings(lake, catch)` are the API behind it.

## Ice fishing

Nobody publishes measured ice thickness for lakes in California, Nevada or Oregon, so the app ranks what there is by how much to trust it and says which is which.

* **Ice card** (Game plan tab, on waters high enough to freeze; the report and estimate rows show October to May, the ice-on and ice-off dates all year):
  * **Your last hole**: tap *Log a hole* after you drill: inches of ice, clear or white ice, snow on top, a note and where you stood. It is the only measurement the app has, it leads the card, and it corrects the estimate for 30 days. Drill more than one in a day and the thinnest leads.
  * **Reported**: what the state agency wrote about ice on this water, with its date and a link (NDOW's weekly reports in Nevada, ODFW's zone reports in Oregon). A line counts for three weeks; an undated one never does. Only wording that is plainly about ice thickness gives a figure (fish lengths, snow on the ice and "you need 4 inches" advice are left out). "Unsafe ice" from the agency goes on top in red and removes the estimate. California publishes no ice reports, so the card says so and offers a search.
  * **Estimate**: a rough range ("roughly 7 to 12 in") grown from the season's daily air temperatures at the water: freezing days build ice, thaws melt it, snowfall adds weaker white ice, bigger lakes freeze later. Tuned against 17 past agency and resort ice figures from Wildhorse, Cave Lake, Comins, Illipah, Ruby Lake, South Fork and Caples (its range overlaps 16 of them and is never wholly above one; the table is `scripts/test/fixtures/ice-cases.json`). **It is not a measurement** and the card says so every time. Waters bigger or deeper than those (over 3,000 acres or 150 ft) get no number: big, deep lakes freeze late, in part or not at all. With no signal the card uses the weather it saved, says from which day, and gives no estimate once that is more than three days old.
  * **Stay off** warnings after two days above 36°F or rain on the ice, and when the ice is going out.
  * **Watch out today**: avalanche danger where the water is (avalanche.org: the Sierra, Shasta, Bridgeport and Eastern Sierra centers in California and the Oregon centers; no center forecasts in Nevada), the coldest it will feel and frostbite risk, and a reservoir dropping under its ice.
  * **How thick is enough**: the Minnesota DNR's guide for new clear ice (4 in on foot, 5 to 7 in for a snowmobile), doubled for white ice.
* **Today**: an *Ice reports* card lists every current ice line in Nevada's and Oregon's reports, newest first (tap a Nevada water to open it), and each favorite water that is iced shows one ice line.
* **Before you go**: iced waters get an *On the ice* section: what is known about the ice, frostbite cold, avalanche danger of Considerable or worse, and the gear (ice picks, spud bar, auger, cleats, throw rope, dry clothes).
* **Getting there**: the Today card shows the avalanche danger where a center forecasts.

## Insights, privacy and sharing

* **Days like today** (Journal → Stats, and the Today screen): every catch is scored by how much its day resembles today (date in the season, pressure trend, air temp, wind, moon, time of day, same water), and the card says which species, lures, depths, hours and waters produced on the most similar days. Computed on the device.
* **Stats** (a section of the Journal): catch rate (fish per hour) from trips, by water and by hour of day; catches by lure color and water clarity (a new optional field on the catch form), with the best color for each clarity; and a **Year in review** page.
* **App lock** (⚙️ gear, top right): a 4–8 digit passcode, plus Face ID / Touch ID / fingerprint through the phone's own authenticator (WebAuthn, no server). Locks on open and after a chosen time in the background. It guards the screens; files that leave the phone should use the encrypted backup.
* **Encrypted backup**: the whole backup locked with a password (AES-256-GCM, key from PBKDF2-SHA256 with 600,000 rounds), saved through the share sheet (Save to Files → iCloud Drive, or Drive) or a folder you pick on a computer. Optional reminder when the last backup is older than a week, two weeks or a month. Plain JSON backups still import as before.
* **Crew sharing**: pick catches or a spot and send them as a file (AirDrop, Messages, email) or a QR code, optionally protected by a passphrase. The QR code holds the whole share in the link's `#` fragment, which browsers never send to the website. Shared photos are redrawn so camera and GPS data are gone, and catches leave out the exact spot unless you tick it. Friends' catches go to a separate Crew list (the water's **Crew** tab and the *Crew* map layer), never into your own stats.
* **License and report cards**: store your CDFW license and report-card dates; the app reminds you 30 days ahead and can make a calendar file with alerts.

## California

* **Find stocked waters**: Lakes → *Find California stocked waters* lists every CDFW-stocked lake and river, filtered to recent and upcoming plants, with one-tap *Add*. The map also has a *CA stocked waters* layer (green = planted in the last 30 days).
* **Stocking per lake**: the Stocking tab shows CDFW plants for that water (upcoming plants, last plant, plants per year, full list). CDFW publishes week and species but not fish counts.
* **History**: CDFW's public schedule only goes back about a year, so the nightly job merges each day into `data/ca/plants.json`. History builds from 2025-10 onward.
* **Lake level**: for reservoirs, Conditions shows CDEC elevation, 7- and 30-day change, and storage. The nearest gauge within 25 km is used; set a station id under Edit if it picks the wrong one.
* **Compare**: a card's *Compare* button picks its water (up to three), and *Compare (2)* on the map puts them side by side: distance, fish, last plant, the picked day's weather for your craft, lake level, elevation, size, drive-up or hike-in and access (`map-compare.js`). The picks last until the app is closed.
* **Best-bet score**: in the filters' Weather block, *Show a best-bet score (1 to 10) for that day* puts the trip planner's score on every pin for the day you picked: wind, rain, temperature, the pressure trend, bite windows, recent plants and lake level (`best-bet.js`, which calls the planner's own `scoreDay`). The drawer, the list (*Best bet for the day* under Sort), the card and Compare show it too, with the two things that moved it most. It needs the same forecasts as the weather filter, so a water with no forecast has no score.

Data is refreshed daily by `.github/workflows/update-data.yml` running `scripts/update-ca-data.mjs`. It runs on GitHub because the state sites don't let a browser app fetch from them directly. It is all public data, and the job never sees anything from your phone.

**Nevada and Oregon**: same shape, as `states/nv.js` and `states/or.js` plus nightly and weekly scripts each (below).

## Every California lake and river

* **Labels on the map** for every named lake, reservoir and river in California (zoom in for the small ones). Tap a label or the water itself to open it.
* **Tap any water** for current weather and a 10-day forecast, CDFW stocking and upcoming plants, lake level, depth, history and basic facts (size, elevation), all before you save it. *Save to my lakes* adds it to your list for catches and notes.
* **Lakes → Any California water** searches the whole list by name.
* **Depth:** max and average depth where a published survey exists, and full depth-contour charts for lakes USGS has surveyed (Calaveras, San Antonio, Whiskeytown and more as they appear), drawn as depth at today's level when the lake has a CDEC gauge.
* **History tab:** *Stocking by year* for the water, as far back as the records go (tap a year for species and the source), then introductions and plantings recorded at that water back to the 1870s, plus a statewide timeline of how the state's waters were stocked.
* **Stocking by year** (`scripts/build-stock-history.mjs`, weekly, `data/<st>/stock-history.json`):
  * Oregon: ODFW's Fish Propagation Annual Reports, 2006 on, with the number of fish released per water and species (the 2003–2005 reports only total each watershed).
  * Nevada: NDOW's stocking report pages as saved by the Internet Archive, 2003–2021 (date, number, size, species), joined with NDOW's current site. The archive missed some weeks, so older years can be short.
  * California: CDFW's plant schedule as saved by the Internet Archive, 2007 on (week, water and species; CDFW has never published trout counts), and CDFW's salmon and steelhead hatchery release spreadsheets, 2001 on, with counts. CDFW's full planting database is staff-only.

### Where the statewide data comes from

| Data | Source | Refresh |
|---|---|---|
| Lake and river names, size, elevation | USGS National Hydrography Dataset | weekly |
| Max and mean depth | LAGOS-US DEPTH (published lake depth surveys), Wikidata for lakes it misses | weekly |
| Estimated average depth, volume, shoreline | HydroLAKES (modelled from lake shape and terrain, every lake over 25 acres) | monthly |
| Depth contour charts | USGS ScienceBase bathymetric surveys | monthly |
| Historical introductions and plantings | USGS Nonindigenous Aquatic Species database, plus documented early events (Fish Bulletin 178) | weekly |
| Current plants and stocking history | CDFW planting schedule | nightly |
| Lake levels | CDEC | nightly |
| Toxic algae advisories | California Water Boards FHAB bloom reports (data.ca.gov) | nightly |
| Plant calendar feeds | built from the CDFW planting schedule | nightly |
| Fishing regulations | California Code of Regulations Title 14 (Cornell LII), county lines from US Census TIGERweb | weekly |
| Fish consumption advisories | OEHHA (data.ca.gov) | weekly |
| Ramps, piers, parking, campgrounds, marinas, tackle shops | OpenStreetMap via Overpass | monthly |

### What the records can and can't tell you

* CDFW's digital planting records begin in the 2000s, and the public schedule shows about a year; the app keeps every day it sees, and the archived copies of the schedule fill in 2007 onward (see *Stocking by year*).
* Before that, the record is species introductions: the state Fish Commission (founded 1870), the U.S. Fish Commission and private parties moved shad, carp, bass, catfish, brown and brook trout into California waters from 1871 on. Those events, where they were recorded, show on the History tab.
* Native fish planted inside their native range, such as most rainbow trout plants in Sierra streams, were rarely logged by water before the 1930s and are not in any public database. Miners and settlers did carry trout into fishless high-country lakes from the 1870s; the golden trout transplant of 1876 is the best documented.

## Nevada

Pick the state at the top of **Lakes** (or *📍 Where I am*). The map labels every named lake and river in whichever state you're looking at, and the *Stocked waters* layer shows both states. A water belongs to the state it sits in (or the state saved on it), so Topaz Lake and Lake Tahoe use Nevada's data when you open them from the Nevada side.

* **Stocked waters**: every water NDOW publishes a page for (about 550 lakes, ponds, rivers and creeks), with each stocking's **date, number of fish and average length**. NDOW's pages keep a few years of stockings; the nightly job keeps everything it has seen, so history only grows.
* **NDOW fishing report** for the water (Stocking tab) and NDOW's write-up, history and angler guides (Info tab).
* **Lake levels**: USGS lake gauges (Walker, Topaz, Lahontan, Weber, Marlette, Wild Horse and others) and Reclamation's daily Lake Mead and Lake Mohave levels and storage. River flows come live from USGS for any water, as in California.
* **Regs & safety tab**: the special regulations NDOW lists for the water (season, hours, daily limit, notes), the region's general limits, closed waters in the county, statewide rules, active toxic algae advisories (HAB Watch / Warning / Danger) and mercury advisories on eating fish.
* **Depth**: HydroLAKES estimates, Wikidata max depths and any USGS survey the monthly job can contour.

| Data | Source | Refreshed |
|---|---|---|
| Waters, stockings, fishing reports | NDOW water pages (ndow.org) | nightly |
| Map points for NDOW waters | USGS NHD names, NDOW fishable-waters layer, OpenStreetMap (cached) | nightly |
| Lake levels | USGS Water Services, Reclamation RISE (Mead, Mohave) | nightly |
| Toxic algae | Nevada Office of State Epidemiology HAB list | nightly |
| Regulations, mercury advisories | Nevada Fishing Regulations on eRegulations (linked from NDOW) | weekly |
| Lakes and rivers, history | USGS NHD, USGS NAS | weekly |
| Depth surveys, HydroLAKES | USGS ScienceBase, HydroSHEDS | monthly |

NDOW pages don't carry coordinates, so each water is placed by matching its name (and the county or mountain range in names like "Carson River – Douglas" or "Willow Creek- Santa Rosa Range"). A few dozen small creeks and ponds have no point yet and show only in search; the job's report (`data/nv/update-report.json`) lists them.

## Oregon

Pick *Oregon* at the top of **Lakes**, or just pan the map north: Oregon's lakes and rivers label themselves as soon as the map shows part of the state.

* **Stocked waters**: every water on ODFW's weekly trout stocking schedule, with the **week and the number of legal, trophy, brood and fingerling trout** planned or stocked. ODFW shows two years; the nightly job keeps everything it has seen, so history only grows.
* **ODFW Recreation Report** entry for the water (Stocking tab), and ODFW's stocking-map notes on access, ramps and other species (Info tab).
* **Lake levels**: USGS lake gauges, the Army Corps' Willamette and Rogue reservoirs (Detroit, Green Peter, Lookout Point, Hills Creek, Lost Creek…) and Reclamation's central and eastern Oregon reservoirs (Wickiup, Crane Prairie, Prineville, Owyhee, Phillips…). River flows come live from USGS for any water.
* **Regs & safety tab**: the water's angling zone (from ODFW's zone map), the exceptions ODFW lists for it, the zone's general bag limits and seasons, statewide rules, Oregon Health Authority toxic algae advisories and its fish consumption advice (meals a month, for kids and pregnant or nursing people and for everyone else).
* **Depth**: HydroLAKES estimates, Wikidata max depths and any USGS survey the monthly job can contour.

| Data | Source | Refreshed |
|---|---|---|
| Stocking schedule and history | ODFW weekly trout stocking schedule (myodfw.com) | nightly |
| Fishing reports | ODFW Recreation Report, by zone | nightly |
| Map points for stocked waters | ODFW trout stocking maps, USGS NHD names, OpenStreetMap (cached) | nightly |
| Lake levels | USGS Water Services, Army Corps CWMS, Reclamation Hydromet | nightly |
| Toxic algae | Oregon Health Authority advisories | nightly |
| Regulations, angling zones | Oregon Sport Fishing Regulations on eRegulations, ODFW zone map | weekly |
| Fish consumption advisories | Oregon Health Authority | weekly |
| Lakes and rivers, history | USGS NHD, USGS NAS | weekly |
| Depth surveys, HydroLAKES | USGS ScienceBase, HydroSHEDS | monthly |

ODFW writes waters in short form ("HENRY HAGG LK", "SILVER CR RES"); the job spells them out and places them by name within their zone. Any it can't place are listed in `data/or/update-report.json`.

## Maps, depth and offline

* **A pin for every lake**: the map puts a pin on every named lake and reservoir in California, Nevada and Oregon, on each stocked river and creek the state gives a spot for, and on your saved waters (`map-pins.js`). Zoomed out, pins share numbered bubbles; tap one to zoom into it. Zoomed in, a pin is green when the water was planted in the last 30 days or a plant is coming, blue when fish are on record (stocking reports, USGS records of introduced fish, your catches), grey when the app has no fish records yet; a star marks your saved waters and an orange dot the ones you've caught fish on. *Key* under the chips explains the colors, the count says how many waters are in view, and the *📍 Pins* chip switches them off. Everything comes from lists already on the phone, so pins show with no signal.
* **The card a pin opens**: distance, last plant, the fish there and where that comes from, a toxic algae advisory, the access on record, then *Open*, *Save* and *Directions*. It reads the same lookups as *Where should I go?* (`water-facts.js`).
* **Filters, one set for the list and the map**: Lakes → *🧭 Where should I go?* and the map's *Filters* button share one set of filters (`water-filter.js`, `views/filter-form.js`): the fish you want, how you get on the water, distance from where you are or from home, lake or stream, size (under 10 acres, 10 to 500, over 500), elevation (below 4,000 ft, 4,000 to 7,000, above), stocked lately, likely ice-free, only your saved waters, only waters you've caught fish on, and hiding toxic algae advisories. The map shows every pin until you filter there: change a filter, tap *🐟 Stocked lately*, or tap *Show on map* in the list, and only matching pins stay, with a dashed ring at your distance, a chip for each filter that is on (tap one to drop it) and a count such as "37 waters match within 50 mi". *Clear* brings every pin back and keeps the settings; *List* opens the same results as a list (`map-filters.js`). Limits: size and elevation come from the states' lake lists, so stocked rivers and creeks (and any lake with neither on record) drop out when you filter by them, and the note under the chips says how many; access places cover California only; "likely ice-free" is an estimate from elevation, the season and your ice notes; with location off and no home set, distance isn't applied and the map says so. Nothing leaves the phone.
* **Good weather filter**: in the same filters, pick a day (today to a week out) and *Good* or *Good or fair*, and only waters where that day suits your craft stay, in the list and on the map (`weather-grid.js`). The grade uses the craft limits the rest of the app uses (`boat-weather.js`): a good day has six hours in a row of wind your craft can take and no storms, a fair day three. On the map a pin's color becomes its weather (green good, amber fair), and each row and card leads with the day: "Sat: Kayak: good till 11, off by 1 · 58°F / 34°F". Forecasts come from Open-Meteo per square of a tenth of a degree (about 7 by 5 miles), only for squares holding a water that passed every other filter, nearest first, at most 300 a view and 1,500 an hour; only the squares' centers are sent. A square's forecast is kept three hours and saved on the phone for two days (Cache API `tb-wx-grid`), so the filter still works with no signal; a water with no forecast at all is kept and the note says weather isn't applied to it, and it is tried again when the signal returns. Today is graded on the daylight that's left, and once it's dark nothing is hidden for today.
* **Results drawer**: the map's *List* button opens a drawer under the map with the waters that are showing, closest first: every water inside the distance ring, or the ones in view when there is no ring (it follows the map as you move it). Tap a row and the map goes to that water and opens its card. Swipe the head up for a taller list; *Full list* opens *Where should I go?* (`map-results.js`).
* **Lake level**: a water's card says whether its level is rising, steady or falling over the last week (half a foot either way is steady), and the filters have *Lake level* to keep only those. It reads the gauge readings already on the phone (`lake-level.js`), and only counts a gauge named for the water or the one you pinned under Edit, so a pond beside a dam doesn't borrow the reservoir's level. A gauge silent for more than four days gives no trend. About 230 reservoirs and lakes have one.
* **Drive-up or hike-in**: a water's card, its row in the list and Compare say whether a road reaches the shore, a dirt track does, or how far the nearest road is (half a mile, a mile, then 1 to 2, 2 to 3, 3 to 5 or more than 5 miles), and the filters have *Drive-up or hike-in* with *Drive-up*, *Short walk* (up to a mile) and *Hike-in*. A monthly job measures every OpenStreetMap road against each lake and located stocked water in all three states (`scripts/build-reach.mjs` → `data/<st>/reach.json`, read through `reach-core.js`). The shore is the lake's own outline where OpenStreetMap draws one around the water's point and its size fits (so a canyon reservoir with the road at the dam is a drive-up); otherwise it is the water's middle and size, as on the Getting there tab, and a boat ramp or marina on record makes a big water a drive-up all the same. It says how near a road comes, not whether the road is open today. A water with no record can't pass the filter.
* **What's in here**: a water's Stocking tab opens with the fish the state's own lists name for it, each with how it is known (`views/fish-here.js`): *Stocking planned* with the size class and months from California's stocking document for the year, *Lives here* from Nevada's list of fishable waters and Oregon's fish distribution maps (with wild or hatchery where Oregon says), and the record weight and year from Nevada's record-fish book. The same lists feed the fish on a water's card and the fish filter in *Where should I go?* and on the map, so a lake that is never stocked (Pyramid Lake, Crane Prairie, Lake Owyhee) now shows its bass, kokanee or cutthroat, and a California water says which trout instead of plain "trout". A monthly job builds one small file per state (`scripts/build-species.mjs` → `data/<st>/species.json`); a record is tied to a water by name and place, and fish the app's list doesn't carry (suckers, chubs, sculpins) are left out. In Oregon the same job adds the lakes and ponds the state's maps name that the national lake list doesn't (about 115: Mirror Pond, McNary Ponds, Kirk Pond and many small high lakes; `data/or/lakes-extra.json`, read with the lake list in `states/common.js`), and ties a lake the state still lists under an older name to the map's lake at that spot. A state's list can be years old, and a plan is not a promise. After the state's fish the list adds *Seen nearby*: fish someone recorded close to the water, with the number of records and the latest year, from museum collections, agency surveys and iNaturalist observations as [GBIF](https://www.gbif.org) gathers them (`scripts/build-sightings.mjs` → `data/<st>/sightings.json`). A sighting can be of a stream beside the lake or a century old, so these are shown on this list only and never feed the fish filters. Each collection is credited under the list with its licence; only counts and years are kept, never an observer's name or photo. About nine in ten of the records are iNaturalist's, licensed for non-commercial use (CC BY-NC): `node scripts/build-sightings.mjs --open-only` rebuilds the files without them.
* **Save a lake for offline**: open a water → *⬇ Offline*. It downloads the satellite map for the lake's area (zoom 10–17, capped at about 6,000 tiles with a size estimate first), its USGS depth chart and the California data the lake page uses. Saved lakes are listed under Data → *Offline maps*, where you can delete them. The street map isn't downloaded in advance because OpenStreetMap's tile policy doesn't allow offline prefetching; street areas you've already viewed stay cached.
* **Ready for no signal**: Today → *📴 Ready* (or Data → *Offline maps*) saves, for each water you tick (favorites come pre-ticked): the forecast, weather alerts, Getting there with the walk in, snow and fires, Camping, and the map pack with the state's regs, stocking and depth data (`ready.js`). Each water's ⬇ Offline sheet does the same for one water.
* **Saved forecast**: every forecast that arrives is kept on the phone (Cache API `tb-forecast`, 14 days). With no signal, Today, Conditions, the planner and the wind layer use the saved copy and say how old it is; "now" is read from the forecast hour you're in (`forecast.js` `savedForecast`, `forecastAge`). NWS alerts are kept the same way, minus the ones that have ended.
* **Topo map**: the map's base layers include USGS Topo (contours, trails, Forest Service roads; public domain, offline saving allowed, zoom ≤16). Offline packs can include it, plus a corridor along the walk in and your GPX routes (zoom 12–16, ~600 m either side).
* **Region maps from your archive**: with an archive server set up (⚙️ gear → *Your private archive*, `server/README.md`), it pre-downloads whole regions of the USGS topo map (Eastern Sierra, state overviews; `data/maps/regions.json`) and the card lists them with a *Download* button, so the map works between lakes with no signal, not only around the ones you saved (`views/region-maps.js`, `offline.js` `downloadRegion`).
* **GPX routes**: Getting there → *Your routes* imports a GPX track or route from Gaia, CalTopo, AllTrails or onX (stored in the `routes` store, drawn on the map's *Routes* layer, included in backups). The walk in exports as GPX for Gaia or CalTopo (`routes.js`).
* **Real spot on every tap**: in trip mode, Catch, Bite and Lost ask the GPS for a fresh fix unless the track has one from the last 15 seconds, and move the record there, so a fish caught after the screen slept lands where it was caught. *Battery saver* (on the start form or mid-trip) skips the track and the screen lock and keeps just those spots.
* **Contour map from your Deeper scans**: Depth tab → *Contour map*. Every scan of the lake is merged on the phone into one grid (inverse-distance weighting over nearby soundings; areas you haven't scanned stay blank), traced into labeled contour lines with optional shading. On import the app asks for the scan date (read from the file when it has timestamps) and fills in that day's lake level from CDEC when the gauge has it, so scans taken at different water levels line up; the map is drawn at today's level.
* **Water temperature**: Depth tab → *Water temperature*. Surface temperature by date from Deeper scans that carry a temperature column (a Deeper floats, so it measures the surface) and from catches, a map of each scan's surface temperature, and temperature-by-depth profiles you enter from a drop thermometer, with the thermocline marked.
* **Catch heatmap**: map layers → *Catch heatmap*, filtered by species and season.
* **Waypoints**: long-press the map, or tap *📌 Mark* and use GPS or a tap, to mark a spot, structure, brush pile, drop-off, hazard or ramp with a name and note. They show as a *Waypoints* map layer, are listed on the lake's Depth tab, export as GPX, and go with a shared lake only if you include your notes and spots.

## Sharing with friends

* Everyone installs the same link. Each person's catches, notes and spots stay on their own phone. There are no shared accounts.
* **Invite a friend**: ⚙️ gear → *Invite a friend* sends the app's link (or shows a QR code). If you set your name, the link ends in `#hi=<name>` so the welcome says who sent it; nothing else goes with it.
* **Share a water**: open a lake, river or pier → *Share*:
  * *Send a link* / *QR code*: opens the same water in your friend's app. The link carries only the water's public facts (name, place, size, state ids) after `#water=`. A water you added by hand asks first, since its location could be your own spot.
  * *Send with my depth maps*: a small file with the lake, your Deeper depth maps and (if you choose) your notes, pinned spots and waypoints. Catches are never included. Your friend opens the app → ⚙️ gear → *Import backup or shared lake*.
  * *Send catches or spots*: the crew share (⚙️ gear → *Share with your crew*), as a file, QR code or texted link.
* On iPhone a link opens in Safari, which keeps its data apart from the home-screen app, so the app offers to copy it; then ⚙️ gear → *Invite a friend* → *Open a link a friend sent*.
* **Friend guide**: [`guide.html`](https://mikegutberlet.github.io/FishingApp/guide.html) covers install, privacy, first steps, sharing and moving to a new phone.

## Installing on iPhone and Android

* **iPhone**: open the link in Safari → Share (under ⋯ on newer Safari) → *Add to Home Screen*. Install before logging: the home-screen app has its own storage, and Safari can clear site data after 7 days unused.
* **Android**: open the link in Chrome → *Install* (the app shows its own button when Chrome offers it) or ⋮ → *Install app*.
* Links opened inside Instagram, Facebook or the Google app can't install; the app says to open them in Safari or Chrome.

A first-run welcome (once, for new people) walks through what the app is, what stays on the phone, the install steps for that phone, and a name for sharing. ⚙️ gear → *Install* shows the steps again. Long-press the home-screen icon on Android for shortcuts: Log a catch, Map, SOS card (`#go=log|map|sos`).

## Privacy model

* Catches, notes, photos, spots, depth data and stocking records live only in the browser's IndexedDB on your phone.
* The only outbound calls are: lake coordinates to Open-Meteo and USGS for conditions (and to Open-Meteo for the season's daily temperatures behind the ice estimate), the avalanche.org danger map (the same request for everyone: no coordinates are sent), map tile requests, and Windy when you open that panel. None carry your catch data or your ice notes.
* Because nothing is stored server-side, the app can be hosted anywhere static (even public GitHub Pages) without exposing data. Back up regularly: if you clear the browser's site data, the data goes with it.

## Running it

GPS and "Add to Home Screen" need HTTPS. Options, simplest first:

1. **GitHub Pages** (private repo + Pages, or public repo; data still stays on the phone).
2. **Your own machine**: `python3 -m http.server 8080` in this folder for desktop use; use Tailscale (`tailscale serve 8080`) to reach it from your phone over HTTPS.
3. Any static host (Netlify, Cloudflare Pages, a NAS).

No build step: it is plain HTML/JS with Leaflet vendored in `vendor/`.

## Getting your Deeper data in

In Fish Deeper, open Lakebook, pick the scan, and export (on the web at maps.fishdeeper.com, or share/export from the phone app). Import the CSV under **Lakes → your lake → Depth**. The importer looks for latitude, longitude and depth columns by name and converts meters to feet if the column or the units picker says meters. GPX/KML with depth or elevation per point also works.

Reverse-engineering other apps isn't needed: the public sources above cover conditions, and your own Deeper exports are the best depth data you can have for the water you fish.

## Windy and MyRadar

* **Windy**: your Premium subscription unlocks features on windy.com and in their app, but it is not an API key. The app embeds Windy's free map widget per lake and deep-links to windy.com where your Premium login applies. If you want Windy numbers *inside* the app (e.g. their ECMWF point forecast in the catch snapshot), that needs a separate Windy Point Forecast API key, which Windy sells separately. That would be a small addition (a key field in settings, stored only on the device).
* **MyRadar**: no public API for subscribers, so the app links out to it. Radar inside the app could come from free sources (NOAA/NWS radar or RainViewer tiles) if you want it.

## Next steps

* Oregon stocking and lake levels.
* Depth contour lines (not just colored points) and spot waypoints with icons.
* Water-temp/thermocline log from Deeper readings.
* Optional encrypted sync between your own devices (e.g. to a folder you control) if you want phone + desktop.

## Files

* `index.html`, `styles.css`: UI
* `app.js`: views, map, catch log, stats
* `db.js`: IndexedDB storage and backup
* `data-sources.js`: Open-Meteo, USGS, moon phase, CSV/GPX/KML parsers
* `states/index.js`: which state's data serves a water, and the state picked in Lakes
* `states/ca.js`: California stocking, reservoir, statewide water, depth-survey and history lookups
* `states/nv.js`, `states/common.js`: Nevada, built on lookups shared by states added after California
* `ice.js`, `ice-model-core.js`, `ice-words-core.js`, `avalanche-core.js`, `views/ice-card.js`, `views/ice-today.js`: ice fishing (the evidence for a water, the thickness estimate and its rules, the reader for agency ice lines, avalanche zones, the Ice card and the Today pieces)
* `scripts/update-ca-data.mjs`: nightly CDFW plants, stocked waters and CDEC levels → `data/ca/`
* `scripts/build-ca-waters.mjs`, `build-ca-history.mjs`: weekly statewide water list and history
* `scripts/build-ca-bathymetry.mjs`: monthly depth contours → `data/ca/bathymetry/`
* `scripts/build-ca-hab.mjs`, `build-ca-ics.mjs`: nightly algae advisories → `data/ca/hab.json`, plant calendars → `data/ca/ics/`
* `scripts/build-ca-regs.mjs`, `build-ca-oehha.mjs`, `build-state-access.mjs`: weekly regulations and county lines, fish advisories; monthly access → `data/ca/` (the same access script builds `data/nv/access.json` and `data/or/access.json` from `.github/workflows/build-access.yml`)
* `scripts/build-reach.mjs`, `scripts/reach-roads.sh`: monthly, how far the nearest road is from each lake and stocked water. The workflow downloads each state's OpenStreetMap extract from Geofabrik, `reach-roads.sh` cuts the roads and lake shorelines out with osmium, and the script measures every road against every shore → `data/<st>/reach.json`, from `.github/workflows/build-reach.yml` (its log is `data/ca/logs/build-reach.log`)
* `scripts/build-sightings.mjs`: monthly, in the same workflow, the fish recorded near each water from GBIF's public API → `data/<st>/sightings.json`; `--open-only` leaves out records licensed for non-commercial use
* `scripts/build-species.mjs`, `scripts/ca-lake-names.mjs`, `scripts/species/nv-record-fish.json`: monthly, the fish each agency lists per water → `data/<st>/species.json` (`.github/workflows/build-species.yml`). California's stocking document is a PDF read with `pdftotext`; Nevada's record-fish table is kept in the repo and refreshed by hand when NDOW posts a new Trophy Fish Book. A planned California water the lists don't have by that name is looked up in CDFW's lake list under other forms of it ("Bowman Reservoir" is the map's Bowman Lake). `ca-lake-names.mjs` also gives the nightly job names for stocked lakes the schedule hasn't listed lately
* `data/ca/logs/`: output of each data job, committed so problems can be read from the repo
* `scripts/nv/update-nv-data.mjs`: nightly NDOW waters, stockings and reports, lake levels, algae → `data/nv/`
* `scripts/nv/build-nv-regs.mjs`: weekly regulations and mercury advisories
* `states/or.js`, `views/tabs/or-safety.js`: Oregon
* `scripts/or/update-or-data.mjs`: nightly ODFW stocking schedule and Recreation Report, lake levels, algae → `data/or/`
* `scripts/or/build-or-regs.mjs`: weekly regulations, fish advisories and angling zones
* `scripts/build-state-waters.mjs`, `build-state-history.mjs`, `build-state-bathymetry.mjs` with `scripts/states.mjs`: the California jobs, for any other state (`node scripts/build-state-waters.mjs nv`)
* `sw.js`, `manifest.json`: offline + install
* `welcome.js`, `welcome.css`: first-run welcome, install steps, invite a friend, app shortcuts
* `share-water.js`: the Share sheet on a water and `#water=` links
* `guide.html`: getting started guide for friends
