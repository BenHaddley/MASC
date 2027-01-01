import { strToU8, strFromU8, zipSync, unzipSync } from 'fflate'
import { snapshot, migrate, type Store, type Project, type Version, type RecordRun } from './storage'
import { projectEntry, support, header, order, isSource } from './program'
import { round } from './engine'
import { sequence, coverage } from './missions'
import { fileOf, tasks } from './curriculum'
import { sites } from './model'
import { csv } from './Instruments'
export function checkpoint(p: Project, title: string, description = '', stable = false): Version {
  return { ...snapshot(p), title, description, stable, date: new Date().toISOString() }
}
function observations(r: RecordRun) {
  const f = r.history.at(-1),
    c = r.source.c
  if (!f) return ['Assessment trials with fixed starting conditions']
  const temps = r.samples.map((s) => s.temp).filter(Number.isFinite)
  const a = coverage(c, r.samples)
  const detected = r.history.find((v) => v.CLASS)
  return [
    'Duration ' +
      round(f.t) +
      ' s · path ' +
      round(f.distance) +
      ' m · consumption ' +
      round(f.energy) +
      ' Wh · reserve ' +
      round(f.battery) +
      '%',
    'Current ' +
      c.current +
      ' m/s east · tidal amplitude ' +
      c.tide +
      ' m/s · line spacing ' +
      c.spacing +
      ' m · sample interval ' +
      c.interval +
      ' s',
    r.samples.length +
      ' observations · ' +
      round(a.percent) +
      '% footprint coverage · ' +
      a.repeat +
      ' repeated cells',
    ...(temps.length
      ? ['Water temperature ' + round(Math.min(...temps)) + ' to ' + round(Math.max(...temps)) + ' °C']
      : []),
    ...(detected
      ? [
          'First front report at ' +
            round(detected.t) +
            ' s near E ' +
            round(detected.NAV_X) +
            ' m, N ' +
            round(detected.NAV_Y) +
            ' m',
        ]
      : []),
    'Estimated range to launch ' +
      round(f.HOME) +
      ' m · final position error ' +
      round(f.uncertainty) +
      ' m',
    ...(r.packets?.length
      ? [
          'Delivery count ' +
            r.packets.filter((v) => v.done && v.success).length +
            ' / ' +
            r.packets.length,
        ]
      : []),
  ]
}
export function portfolio(p: Project) {
  return [
    '# ' + p.name,
    'Branch ' + p.branch,
    '## Milestones',
    ...tasks.map((t) => '- [' + (p.passed.includes(t.id) ? 'x' : ' ') + '] ' + t.title),
    '## Software history',
    ...p.versions.map((v) => '- ' + v.date + ' ' + v.title + ' ' + v.description),
    ...Object.entries(p.notes).map(([k, v]) => '## ' + k + '\n\n' + v),
    '## Sea trials',
    ...p.runs.map((r) =>
      [
        '### ' + r.source.id + ' · ' + r.date,
        'Version ' + r.version + ' · ' + sites[r.source.c.site] + ' · seed ' + r.source.c.seed,
        ...observations(r),
        ...r.reports.map(
          (a) => '- ' + (a.passed ? 'Pass' : 'Retry') + ' · ' + a.detail + ' / ' + a.expected,
        ),
      ].join('\n\n'),
    ),
  ].join('\n\n')
}
export function configuration(p: Project) {
  return `ServerHost = localhost
ServerPort = 9023
Community = Nautilus
ProcessConfig = ANTLER
{
  Run = MOOSDB @ NewConsole = false
  Run = pNautilus @ NewConsole = false
}
ProcessConfig = pNautilus
{
  AppTick = ${p.c.controlHz}
  CommsTick = 20
}
// Simulated apps ${p.c.apps.join(', ')}
// Subscriptions ${p.c.subscriptions.join(', ')}
`
}
export function native(p: Project) {
  const on = p.c.hooks.length ? new Set(p.c.hooks) : sequence(p.id)
  return String.raw`#include <map>
#include <string>
#include <iostream>
#include <cmath>
#include "main.cpp"
static std::map<std::string,double> db={
 {"DESIRED_HEADING",${p.c.target}},{"DESIRED_DEPTH",${p.c.demand}},{"DESIRED_SPEED",${p.c.speed}},
 {"NAV_SPEED",${p.c.cruise ? 1.5 : 0}},{"MOTOR",${p.c.cruise ? 0.36 : 0}},
 {"NAV_HEADING",${p.c.heading}},{"NAV_DEPTH",${p.c.depth}},{"KP",${p.c.kp}},{"KD",${p.c.kd}},{"KI",${p.c.ki}},
 {"TEMP",${p.c.temp}},{"BATTERY",${p.c.charge}},{"DT",1.0/${p.c.controlHz}},{"CTD_OK",1},{"TEAM",1}};
static std::map<std::string,double> written;
extern "C" double readChannel(const char* k){return db[k];}
extern "C" void writeChannel(const char* k,double v){db[k]=written[k]=v;}
extern "C" void printText(const char* s){std::cout << s << '\n';}
extern "C" void printNumber(double x){std::cout << x << '\n';}
extern "C" int active(int i){
 static const bool enabled[]={${order.map((k) => on.has(k))}};
 return i>=0 && i<${order.length} && enabled[i] && ((${order.indexOf('startup')}!=i && ${order.indexOf('sensors')}!=i)||db["TIME"]==0);
}
#ifdef USE_MOOS
#include "MOOS/libMOOS/MOOSLib.h"
class NautilusBridge:public CMOOSApp{
 bool OnConnectToServer() override{
   for(auto key:{"NAV_X","NAV_Y","NAV_DEPTH","NAV_HEADING","NAV_SPEED","TEMP","DESIRED_SPEED","DESIRED_HEADING","DESIRED_DEPTH"}) Register(key,0);
   return true;
 }
 bool OnNewMail(MOOSMSG_LIST& mail) override{
   for(auto& msg:mail) if(msg.IsDouble())db[msg.GetKey()]=msg.GetDouble();
   return true;
 }
 bool Iterate() override{
   written.clear(); tick();
   for(auto const& it:written)Notify("LAB_"+it.first,it.second);
   db["TIME"]+=db["DT"];
   return true;
 }
};
int main(int argc,char** argv){ if(argc<2)return 1; NautilusBridge app;app.Run("pNautilus",argv[1]); }
#else
int main(){
 double servo=0,yaw=0,motor=db["MOTOR"];
 for(int i=0;i<400;i++){
  db["TIME"]=i*.05;
  if(i%(20/${p.c.controlHz})==0){ written.clear(); tick(); }
  double &s=db["NAV_SPEED"], &h=db["NAV_HEADING"];
  motor+=.05*(clamp(db["MOTOR"],0,1)-motor)/.4;
  servo+=.05*(clamp(db["RUDDER"],-1,1)-servo)/.18;
  s+=.05*(150*motor-24*s*s)/132;
  yaw+=.05*(${p.c.cruise ? 16 : 42}*servo*clamp(s*s/1.6,0,1)-yaw)/${p.c.cruise ? 2.55 : 0.78};
  h=fmod(h+.05*yaw+360,360);
  if(i%20==0)std::cout<<db["TIME"]<<" s  "<<s<<" m/s  "<<h<<" deg\n";
 }
}
#endif
`
}
export function zipProject(p: Project, desk: Store) {
  const files: Record<string, Uint8Array> = {}
  const put = (k: string, v: string) => (files[k] = strToU8(v))
  put('project.json', JSON.stringify({ ...desk, projects: [p], index: 0 }))
  for (const [name, src] of Object.entries(p.files)) if (isSource(name)) put('src/' + name, src)
  put('src/main.cpp', projectEntry(p.c.pilot, p.c.cruise))
  put('include/vehicle.hpp', header)
  for (const [key, value] of Object.entries(support)) if (!(key in p.files)) put('src/' + key, value)
  put('src/host.cpp', native(p))
  put('missions/training.moos', configuration(p))
  put(
    'missions/waypoints.bhv',
    `// Educational waypoint fragment for a local simulator
Behavior = BHV_Waypoint
{
 name = nautilus
 pwt = 50
 condition = DEPLOY = true
 speed = ${p.c.speed}
 points = ${p.c.route.map((pt) => pt.join(',')).join(':')}
 capture_radius = 2.4
}
`,
  )
  put('config/vehicle.json', JSON.stringify(p.c, null, 2))
  put('PORTFOLIO.md', portfolio(p))
  put(
    'CMakeLists.txt',
    `cmake_minimum_required(VERSION 3.16)
project(Nautilus LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
include_directories(include)
add_executable(tank src/host.cpp)
find_package(MOOS CONFIG QUIET)
if(MOOS_FOUND)
 add_executable(pNautilus src/host.cpp)
 target_compile_definitions(pNautilus PRIVATE USE_MOOS)
 target_link_libraries(pNautilus PRIVATE MOOS::MOOS)
endif()
enable_testing()
add_test(NAME bench COMMAND tank)
`,
  )
  p.runs.forEach((r, i) => {
    put('logs/run-' + i + '.csv', csv(r.history))
    put('logs/science-' + i + '.csv', csv(r.samples))
    if (r.packets?.length) put('logs/channel-' + i + '.csv', csv(r.packets))
    put('tests/trial-' + i + '.json', JSON.stringify(r.reports))
  })
  put(
    'README.md',
    `# Nautilus local workbench

Review code before running it locally. The native process has no browser sandbox.

1. Run **cmake -S . -B build** to configure a C++17 compiler. Expect a generated build directory.
2. Run **cmake --build build** to link the active project. If MOOS is discoverable it also builds pNautilus.
3. Run **./build/tank** to see student prints and a 20-second speed and heading trace. The native bench is a two-state smoke test. Use the browser for sensor, route, channel and full dynamics tests.
4. Optionally start **MOOSDB missions/training.moos** in one terminal. Run **./build/pNautilus missions/training.moos** in another. In a local training community use uPokeDB to set NAV_HEADING and inspect LAB_RUDDER with uXMS. The bridge forwards numeric inputs and prefixes the student outputs with LAB_. It supplies no live vehicle drivers.
5. Restore project.json or this ZIP in Versions. MONITOR uses 4 Hz telemetry. The .bhv is a fragment to adapt for a local IvP mission.

Active exercise ${p.id}. Files in src are included by main.cpp in one translation unit. Do not compile each hook as a separate executable.`,
  )
  const blob = new Blob([new Uint8Array(zipSync(files, { level: 3 }))], { type: 'application/zip' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'Nautilus.zip'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export async function readProject(file: File) {
  if (file.size > 32e6) throw Error('Archive exceeds 32 MB')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const text =
    bytes[0] === 80
      ? strFromU8(
          unzipSync(bytes, { filter: (f) => f.name === 'project.json' && f.originalSize < 64e6 })[
            'project.json'
          ],
        )
      : strFromU8(bytes)
  const s = migrate(JSON.parse(text))
  return s.projects[s.index]
}
