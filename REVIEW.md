# Calculation and data notes — 9 December 2026

## Counts and spatial filters

Community coordinates use the GPS latitude/longitude fields in the five supplied CSVs. All 8,229 rows passed coordinate validation. Existing 356 health facilities are retained. Fifteen community sites and one facility lie outside the supplied ward polygons and are available in the unfiltered map. Source fields and original reported ward/LGA values are preserved; area selection uses spatial membership.

The summary table excludes health facilities and counts each community site once per LGA, independent of visibility checkboxes. No community site in this update is assigned to multiple LGAs. Ward selection narrows the same table to the ward. Attribute Table Studio's own search filters narrow that table, not the LGA summary.

## Catchment categories and rendering

Seven supplied GeoPackages are used. PHC scenarios use the PHC field and PHCC scenarios use the PHCC field. Classes are taken from the source, not recalculated from rounded WRA values. Secondary/tertiary coverage is shown separately in light blue. PHC and PHCC polygons have the same footprints for each travel option; their classifications differ, so their total catchment areas match.

Individual facility catchments are clipped to ward polygons for display. Filtering displays only fragments in the selected ward(s), including catchments from facilities outside the selection that reach into it. Overlap remains visible through Multiply blending on individual features and their scenario pane. Each pane has 70% transparency (30% opacity). Display geometry is simplified by 1 metre and rounded to six decimal degrees for web performance; numerical metrics use full source geometry.

## Area methodology

All area calculations use the GeoPackages' native metre-based EPSG:32631 (UTM zone 31N). Each scenario's full catchment geometry is unioned before area measurement so overlaps count once. The selected boundary is the union of the supplied wards for that LGA, ward name or all areas.

Catchment km² = area of selected boundary intersected with the scenario union / 1,000,000.

Service gap km² = area of selected boundary outside the scenario union / 1,000,000.

Catchment plus gap is checked against the selected boundary area for every scenario and scope. The full supplied boundary union is approximately 2,994.456142 km². Boundaries can include water; these are geographic coverage gaps, not population estimates, demand estimates or proof of actual access to care. Secondary/tertiary catchments are a separate comparison, not silently combined with PHC/PHCC. Scenario visibility changes the map display only; the area table always compares complete scenarios.

## Label scale

Web map scale is estimated using ground distance at the map centre and 96 CSS pixels per inch; actual physical display scale varies by screen/browser. Ward names appear at denominators no larger than 100,000, community and facility names at no larger than 15,000. Ward label backgrounds use rgba(107,50,148,0.5). Facility coloured text outlines are retained.

## Rebuilding

Run the local prepare_dec09_data.py for the point data and SiteDetails.js. Run prepare_catchments.py to rebuild data/catchments/*.json and CatchmentSummary.js from the supplied scenario GeoPackages and current Wards.js. Review outputs/dec09-data-validation.json and outputs/catchment-validation.json. Rebuild catchment clips and area metrics whenever ward geometry or scenario geometry changes.

Display adjustments, 10 December: one PHC/PHCC scenario can be selected across all travel options; secondary/tertiary coverage is an independent reference overlay. The summary panels are side by side when an LGA is selected and stacked for All LGAs. Detailed methodology remains in this documentation rather than the map panel.

