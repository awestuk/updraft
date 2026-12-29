# Updraft

Follow a pocket of rising air from the ground to its stopping height. See why some days stay clear, some produce shallow cumulus, and others can support a thunderstorm.

Download [index.html](index.html) and open the saved file in a modern browser. It works offline with no accounts or installation.

![An air parcel in cloud over the valley, with its dew point and the surrounding temperature](docs/updraft.jpg)

## Try it

1. Pick **Fair weather**. Press **Launch** or step through the climb. The parcel starts at 0 ft. The two dots meet when temperature reaches the dew point, around 3,470 ft. Watch the gold pulses as droplets form and release heat.
2. Choose **Blue skies**. Only the initial humidity changes. Why does the parcel stop before it can make a cloud?
3. Try **Trapped cloud** with and without forced lift. A cool parcel can form cloud when something pushes it upwards.
4. Open **Hidden instability** and push the air through the warm lid by increasing forced lift to 6,000 ft. Compare the result with **Thunderstorm**.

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

## Credits and further reading

The valley and cloud artwork come from [Cloud Lab](https://github.com/awestuk/cloud-lab). The bundled Inter typeface is distributed under the [SIL Open Font License](assets/inter/LICENSE). For observed and forecast weather profiles, explore [Skew-T Explorer](https://github.com/awestuk/skew-t-explorer).

- [FAA pilot handbook, Weather Theory](https://www.faa.gov/sites/faa.gov/files/14_phak_ch12.pdf)
- [NWS humidity and dew point](https://www.weather.gov/lmk/humidity)
- [NWS thunderstorm ingredients](https://www.weather.gov/spotterguide/ingredients)
- [OpenStax on molecular motion](https://openstax.org/books/chemistry-2e/pages/9-5-the-kinetic-molecular-theory)
