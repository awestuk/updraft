# Updraft

Follow a pocket of rising air from the ground to its stopping height. See why some days stay clear, some produce shallow cumulus, and others can support a thunderstorm.

Download [index.html](index.html) and open the saved file in a modern browser. It works offline with no accounts or installation.

![An air parcel in cloud over the valley, with its dew point and the surrounding temperature](docs/updraft.jpg)

## How a cloud forms

On first opening, follow a pocket of air from a sunlit field to the top of a fair-weather cumulus. Predict what happens at 1,000 ft, then watch for two different temperature matches. The parcel reaching its dew point marks cloud base. Matching the outside temperature ends the modelled ascent.

Use **Intro** to replay the lesson without changing the simulator. Pause the animation or drag the timeline to examine a step. With reduced motion enabled, each step opens on its final frame. The browser remembers dismissal locally when storage is available. The standalone URL fragment `#intro` always opens the lesson.

The close-up exaggerates changes in molecular speed. The view of a speck of dust illustrates how [water molecules stick and escape](https://www.isu.edu/digitalatlas/climatology/) as the air cools. The time they spend on the surface is illustrative. Colours, particle counts, elapsed time and drop sizes are illustrative. See the [Met Office explanation of cloud formation](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/clouds) and the [College of DuPage guide to parcel stability](https://weather.cod.edu/sirvatka/parcel.html).

## Try it

1. Pick **Fair weather**. Press **Launch** or step through the climb. The parcel starts at 0 ft. The two dots meet when temperature reaches the dew point, around 3,470 ft. Watch the gold pulses as droplets form and release heat.
2. Choose **Blue skies**. Only the initial humidity changes. Why does the parcel stop before it can make a cloud?
3. Try **Trapped cloud** with and without forced lift. A cool parcel can form cloud when something pushes it upwards.
4. Open **Hidden instability** and push the air through the warm lid by increasing forced lift to 6,000 ft. Compare the result with **Thunderstorm**.
5. Choose **Thunderstorm** and press **Sky only**. Drag slowly from 30,000 ft to the top. Look for the shaded rain shaft, then watch the crown spread sideways. Press **Show parcel** to see the temperature difference disappear.

Choose **Cumulus vs storm** to send identical starting parcels through two skies. Change just the environmental lapse rate above 3,500 ft. Step through the shared cloud base, see why one ascent stops in the stable layer, then compare final heights on a common scale.

Select the information icons beside Parcel and Dew point for an explanation at the current height. **Chart** shows the temperature profile and a hypothetical dry path. **Compare** shows the same mass of dry air at launch and higher up. Turn off **Exaggerate slowdown** to show proportional changes in molecular speed.

## Model and limits

This is an idealised learning model. Never use it for flight planning. The atmosphere and weather days are synthetic. Heights are in feet above ground, temperatures in °C and pressure in hPa.

The parcel follows a dry cooling rate of 3°C per 1,000 ft until saturation and a variable liquid-water pseudoadiabat afterwards. The environmental lapse rate is adjustable. Standard lapse sets outside cooling to 1.98°C per 1,000 ft below 36,000 ft. After any forced lift, the climb stops at the first loss of positive temperature difference. A real thermal can mix with surrounding air or overshoot. The model omits momentum, virtual temperature corrections to buoyancy, ice physics and water loading. The particle animation illustrates the process. Particle counts and cloud shapes are schematic.

## Development

Use Node.js 20 or later. No third-party packages are required.

```sh
npm test
```

This builds the self-contained page from the source and runs the tests. Use `npm run build` to rebuild alone. Edit `src/` and commit the generated `index.html` with changes. Parcel calculations are in `src/physics.js`, rendering in `src/visual.js` and `src/particles.js`, and the teaching material in `src/app.js` and `src/guide.js`.

### Cloud rendering

The sky uses 72 pre-rendered stages of a three-dimensional cloud. Each stage grows individual turrets in a shared density field. The renderer traces light down through the droplets, then integrates the lit volume towards the viewer. The browser blends neighbouring stages at a fixed scale and keeps the base anchored to the condensation level. This works offline without WebGL.

The anvil illustrates [outflow beneath a stable layer](https://www.weather.gov/media/lwx/skywarn/Convection.pdf#page=31). For this illustration it develops over the last tenth of a deep ascent with a known stopping level of at least 33,500 ft and at least 26,500 ft of cloud. These are visual thresholds chosen for the examples. The model does not calculate the actual shape, precipitation or wind shear.

The rendered WebP files are included. To regenerate them after editing the cloud geometry, use a C++17 compiler and libwebp with pkg-config from the repository root.

```sh
c++ -std=c++17 -O3 scripts/volume.cpp $(pkg-config --cflags --libs libwebp) -o /tmp/updraft-volume
for h in $(seq 6 6 324) $(seq 326 2 360)
do
  /tmp/updraft-volume "$h" || exit 1
done
npm test
```

## Credits and further reading

The valley artwork and the original approach to cloud rendering come from [Cloud Lab](https://github.com/awestuk/cloud-lab). The bundled Inter typeface is distributed under the [SIL Open Font License](assets/inter/LICENSE). For observed and forecast weather profiles, explore [Skew-T Explorer](https://github.com/awestuk/skew-t-explorer).

- [FAA pilot handbook, Weather Theory](https://www.faa.gov/sites/faa.gov/files/14_phak_ch12.pdf)
- [NWS humidity and dew point](https://www.weather.gov/lmk/humidity)
- [NWS thunderstorm ingredients](https://www.weather.gov/spotterguide/ingredients)
- [OpenStax on molecular motion](https://openstax.org/books/chemistry-2e/pages/9-5-the-kinetic-molecular-theory)
