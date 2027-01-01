# Full-screen workbench

Open [Heading control](https://benhaddley.github.io/MASC/#/lab/heading). A new profile starts a compiled example. Saved projects open stopped for inspection. Use **Build & Run** to start from the configured launch point. Selecting MASC returns to the course. Click the exercise title to change laboratories and see the guide. Escape closes a tool panel.

| Area | Controls |
|---|---|
| Rail | File explorer, project search, Run and debug, Diagnostics. Click again to collapse. Resize the open drawer by dragging its right edge. |
| Editor | Select a tab or close it without deleting the file. Ctrl or Command with S saves, Enter builds and F searches. Ctrl Space opens completion. Hover a method for its signature. Select Run and debug for Format, Explain line and editor size. |
| Console | Select its title for variables, events or sensor flags. Hover the bar or tab through it for clear, copy, timestamps, scroll lock, download and expand. Use × to collapse and Show console in the status strip to restore. Select a compiler location to jump to it. |
| Viewport | Nautilus selects vehicle, settings, overlays or screenshot. The camera menu selects views or recentres. The speed menu changes simulated time per real second. |
| Instruments | Select a telemetry measurement to inspect its source and history. Sensors includes fault and calibration shortcuts. Select a different measure or change the four slots. |
| Graph | Click the title to select a variable, freeze, compare, export or reset. Drag to pan, scroll to zoom and click a point to pin a sample. Legend entries independently toggle traces. |
| Project | Run and debug → Versions provides checkpoints, comparison, branch copies and import or export. Record stores telemetry for Replay. Diagnostics can recover the previous build. |
| Status | Confirmed writes show Saved. Saving, recovery and faults are separate states. The live indicator reports the mission. Clicking C++ opens tools. |

## Sizing

The root grid fills the dynamic viewport height. Widths use 58/1672 and 544/1672 of the page. The console and graph use 222/834 and 255/834 of workspace height. Toolbar, footer, tab and instrument heights scale against 941. The smaller of the horizontal and vertical scales governs normal text. The editor font is local JetBrains Mono. The page uses the local Inter variable face.

Separators accept pointer drag, arrow keys, double-click and Home. Run and debug → Restore default layout resets panel proportions and source size together. Up to 740 CSS px wide the source sits above the viewport. Narrow readouts and the graph menu have compact styles.

