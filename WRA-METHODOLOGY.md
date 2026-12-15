# WRA population calculations — 14 December 2026

Source: the user-specified `NGA_population_v3_0_agesex_f15_49.tif` (females aged 15–49). These are population estimates, displayed as whole numbers; calculations retain full precision.

## Zonal statistics

Ward, LGA and mapped-study-area totals sum valid population raster values whose cell centres fall inside each boundary. The native WGS84 grid is approximately 90 metres; it is not resampled. NoData and negative values are excluded, not replaced with estimated people. Totals therefore describe valid raster coverage. The supplied ward polygons define the study area; they can include water. Raster cells in these wards were checked for overlapping ward assignment: none occurred.

## Coverage and capacity

- Catchment population: WRA within the union of the selected 2 km scenario's polygons. Overlaps count once.
- Hard-to-reach WRA: WRA inside the selected boundary but outside that scenario's catchment union.
- For overlapping catchments, each population cell is assigned to the nearest facility **among facilities whose catchments cover that cell**. Distance is straight-line in EPSG:32631; an exact tie uses the lower facility ID. This allocation does not recalculate network travel distances.
- Capacity is applied once per facility across the mapped study area: **1,123 WRA for PHC**, **4,492 for PHCC**, as agreed with the user. The two scenarios are alternatives, not additive.
- Facility excess is `max(allocated WRA − capacity, 0)`. Each facility's excess is apportioned to its allocated population cells in proportion to demand. Ward and LGA excess totals sum these apportioned estimates. Capacity is not reset independently for every ward or LGA.
- Underserved WRA = hard-to-reach WRA + excess WRA. It is a capacity-model estimate, not a count of observed service use.

Secondary/tertiary coverage remains a separate overlay; no capacity assumption was supplied for it, so it is not added to PHC/PHCC capacity or underserved estimates.

Catchment map labels retain the supplied scenario `wra` value for the whole facility catchment, rounded to a whole number. They are not ward-clipped population totals and should not be added together. The population table uses the non-duplicated raster calculation above. Labels are attached to their facility coordinates, offset beneath the facility name, at approximately 1:15,000 and closer. A boundary filter shows facility WRA labels only for facilities inside the selected boundary. Ward labels use the ward zonal total.

Ward gap labels show `gap-<WRA>` for the active PHC/PHCC scenario at approximately 1:15,000 and closer. Each value is the entire ward's hard-to-reach WRA, not just the population of the fragment where the label is placed. There is one label per ward with a non-empty gap. Its anchor is an interior point of the largest uncovered polygon, computed from the full-resolution ward minus the scenario catchment union. Wards with gaps but no estimated gap population show `gap-0`; completely covered wards have no gap label. Secondary/tertiary is a separate reference overlay and does not change PHC/PHCC gap definitions.

Full-precision checks confirm that catchment population plus hard-to-reach WRA equals total WRA in every scope, and that excess never exceeds covered WRA. Independently rounded displayed values may differ by one person when summed.

## Updating

Display update: gap labels now end with `WRA`. Wards in Ikorodu, Alimosho, Ibeju Lekki, Badagry, Eti Osa and Ojo use a 1:18,000-or-closer threshold, 14-pixel text and yellow backgrounds. Other wards retain 1:15,000 and their existing style. This is determined per ward, including when viewing All LGAs. The area and population summary tables now include only the selected PHC/PHCC scenario; secondary/tertiary remains a separate map overlay. All catchments use 80% opacity (20% transparency) and normal layer/feature blending.

Regenerate `data/WraSummary.js` when the population raster, boundaries, facility positions or catchments change. Recompute `data/CatchmentSummary.js` for geometry changes. Preserve raster provenance and use the same capacity and allocation method unless the assumptions are explicitly changed.
