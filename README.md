# Lagos RISE community sites, facilities and catchments

Public map: https://mucsworld.github.io/Lagosrisemapping/

Updated 9 December 2026: **8,229 community sites** (672 markets, 2,920 men gathering points, 1,112 women gathering points, 3,002 community leader houses, 523 motor parks), plus the existing **356 health facilities**.

Updated 14 December 2026: **Catchment Area (within 2km distance)** contains mutually exclusive PHC (449.2–1,123 WRA) and PHCC (2,246–4,492 WRA) scenarios, classified Below range (light blue), Within range (teal), and Above range (red). Walking scenarios are removed from the map and summaries. Secondary/tertiary 2 km coverage is separate. Catchments have 80% opacity (20% transparency), with normal layer and feature blending. Catchment labels show whole-number WRA from the supplied scenario attributes.

Use either the ward panel or Attribute Table Studio's LGA/ward dropdowns to filter boundaries, catchments, sites, facilities and summaries together. The summary shows only the selected geography. Area and WRA tables show only the active PHC/PHCC scenario; PHC and PHCC remain mutually exclusive, while secondary/tertiary coverage can be toggled separately. Secondary/tertiary coverage remains available as a map overlay but is omitted from these summary tables. Search and community filters remain local to the attribute table. Clear filters resets the shared geographic selection. See [calculation notes](WRA-METHODOLOGY.md).

Ward labels show at approximately 1:100,000 and closer; site/facility labels at 1:5,000 and closer. Ward label backgrounds use the boundary purple at 50% opacity; site label backgrounds are smaller. Overlapping site labels are reduced. Facility colours/labels, Attribute Table Studio, CSV downloads and both basemaps are preserved.

See [update instructions](UPDATING.md).

## Density heatmap — 15 December 2026

Enable **Density heatmap · women + markets** in the legend to show concentrations of the 1,112 women gathering points and 672 markets (1,784 records in total). Every recorded point has weight 1, including coincident records. The independent heatmap is off initially, and uses the LGA/ward filter even when the individual women/market marker layers are hidden. With a boundary selection, only its matching points contribute and the rendered heatmap is clipped to that boundary.

This is a descriptive visual heatmap, not a statistical significance test or a measure of population, attendance, demand or accessibility. Leaflet.heat uses a 25-pixel radius with 20-pixel blur, maximum intensity 8 and maximum-intensity zoom 13. Colours show relative concentration; the smoothing distance and appearance change with zoom, so compare places at the same zoom. The gradient runs from blue (lower) to red (higher); no absolute density units are implied. Source marker coordinates and prior survey coverage limitations are unchanged.

All PHC, PHCC and secondary/tertiary catchments use normal blending and 80% opacity (20% transparency). The standard OpenStreetMap symbols are part of raster basemap tiles and cannot be individually hidden in this map. Select Satellite imagery for a background without those map symbols; use the Health facilities checkboxes to control the separate survey facility icons.

The compact summary tables are stacked: community sites first, followed by area and population summaries. Site types are rows and LGAs are columns. Ward labels include a bold gold WRA total on the second line. The population summary follows the selected PHC/PHCC scenario and boundary filter. See [WRA calculation notes](WRA-METHODOLOGY.md).

