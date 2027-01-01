# MASC-01 Nautilus

[Editable Blender scene](../../assets/models/nautilus/MASC-01.blend) · [Generator](../../scripts/nautilus.py) · [Web models](../../public/models/nautilus)

Rebuild from the repository root with `blender --background --factory-startup --python-exit-code 1 --python scripts/nautilus.py`. Blender 5.3.1 creates an original two-metre training AUV. It saves the high-detail mesh before joining objects by functional assembly for glTF. Dimensions are in metres. The generator uses the local Arial Narrow Bold outline when installed and Blender’s font otherwise. No system font file goes into the web download.

| GLB | Triangles | Application |
|---|---:|---|
| MASC-01-low | 12,276 | Low, software renderer fallback |
| MASC-01-medium | 30,392 | Medium |
| MASC-01 | 54,452 | High and Ultra |

The lathed bow, aft taper and duct are separate from the carbon rotor. The white housing has a triangulated stencil on both sides. Its vertices follow the hull radius. Subdividing before projecting the lettering prevented long triangles from disappearing inside the body. Other details include an acrylic dome, camera barrels, survey lights, seals, access-panel sockets, lifting fixtures, electronics, battery cells and a grated thruster.

The glTF root is `MASC_01_ROOT`. Hull groups Nose, EquipmentHousing and NavigationLights. Motor carries PropellerShroud. Cameras groups CameraLens and Headlight. Radio carries Antenna. Modem carries SensorDome. The upper and lower rudder meshes have local hinges inside Rudder. The two dive planes pivot independently inside Planes. Propeller turns around the physical shaft. This grouping keeps all 15 inspection categories accessible.

The live viewport, written geometry requirements and the visible section of the supplied interface established the design. A dedicated model sheet was unavailable for independent dimensional comparison. The model is educational geometry, unsuitable for fabrication or pressure calculations.

