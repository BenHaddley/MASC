# MASC-01 Nautilus

Nautilus is an original, fictional civilian AUV. The source model lives in scripts/nautilus.py. Run Blender with a fresh background scene and that script to regenerate public/nautilus.glb. The 15 named assemblies share a metre coordinate system. The model faces +X, with +Z up in Blender. The renderer maps north to +X, east to −Z and depth to −Y. The vehicle panel changes simulation parameters. Model proportions remain nominal.

|Quantity|Default|Interpretation|
|---|---:|---|
|Length / diameter|2.0 / 0.30 m|Ideal outer spherocylinder, excluding fin span|
|Dry mass / payload|120 / 0 kg|Payload increases inertia and requires more sealed volume|
|Density|1025 kg/m³|Fixed reference seawater even in the training pool|
|Buoyant margin|0.18 kg|1.766 N upward after trim|
|Full motor force|150 N|Nominal maximum steady speed 2.5 m/s in still water|
|Battery|600 Wh|A begins full, B begins at 70%. Reset initialises the configured charge|

With radius 0.15 m the ideal envelope is π r² (L − 2r/3) = 0.13430 m³. At the nominal density the fully sealed envelope would displace about 137.66 kg. The model assumes water floods the fairing outside a sealed fraction equal to (mass + payload + trim)/(density × volume). At launch about 87.3% is sealed. The trim allocator rejects fractions outside (0,1] and impossible dimensions. This is an ideal volume check. It does not establish pressure tolerance, strength or manufacturability.

## Inspection sequence

1. Orbit the shell and identify the sonar window and camera lenses. Explode the assembly to separate the electronics and cells. Select each item by name if it is obscured.
2. Check the navigation package and verify that GPS is absent at depth. Compare the compass with the chart.
3. Start Manual with positive motor output. Measure the delay before a rudder command changes course. Zero the motor and watch drag.
4. Switch on spatial dynamics in Vessel. A stationary hull with neutral actuators should rise slowly. Reset independently of C++.
5. Record the reserve, planned area and abort point before launching the expedition.

The recovery pack and radio are illustrative. Radio is a surface availability concept. The simulated sonar is a single-range and habitat instrument. See [sensors](SENSOR_MODELS.md), [equations](PHYSICS_MODELS.md) and [programming](PROGRAMMING_API.md).
