export type Task = {id:string, module:number,title:string,lesson:string,goal:string,steps:string[], hints:string[],example:string,starter?:string}
export const tasks:Task[]=[]
function add(module:number,id:string,title:string,lesson:string,goal:string,steps:string[],hints:string[],example:string,starter?:string){
 tasks.push({module,id,title,lesson,goal,steps,hints,example,starter})
}
add(0,'inspection','Meet your submarine','f1','Check your hardware before writing any autonomy.',[
'An AUV carries its own program. A remotely operated vehicle usually has a tether. A USV works on the surface. Find the nose, tail and navigation package on this AUV.',
'Face north. The chart uses east to the right, north up and depth positive down. Heading increases clockwise. Compare the compass with the nose.',
'Select Manual. Apply 40% propeller for five seconds. Release it. Drag keeps slowing the vehicle after power falls. Repeat with the rudder deflected.',
'Check the depth sensor and energy meter. In spatial mode a stopped, slightly buoyant hull rises. Complete the inspection record and select First program.'
],['Run a manual test with the controller stopped.','Look at speed before and after cutting power.'],'')
add(1,'startup','First program','l1','Print one non-empty startup message at the first tick.',[
'The editor contains a function. Its braces enclose the statements the computer executes. Vehicle& v names a connection to your own hardware.',
'Inside the braces call v.print with a message in double quotes. A semicolon ends the statement. This function runs only once on deployment.',
'Compile translates source to instructions and checks types. Run starts a fresh mission. Inspect Console for your text. Change the text and repeat.',
'Choose Assess to test two starts. Make a checkpoint so you can restore this working version.'
],['A comment starting with // does nothing.','Write v.print("Online"); on its own line inside the braces.'],'v.print("Nautilus online");')
add(1,'sensors','Read the instruments','l2','Print measured depth, heading and water temperature as three numbers, in order.',[
'Each sensor returns a double, a floating-point number that can hold a fraction. Store one reading in a named variable with the assignment operator.',
'Call v.getDepth(), v.getHeading() and v.getTemperature(). Print each value separately. This file runs on startup alongside your greeting.',
'Compare the numbers with the instruments. Depth is metres, compass degrees and temperature degrees Celsius. Change the starting depth and repeat.'
],['Parentheses call a function. Printing its name in quotes just prints text.','Try double d = v.getDepth(); then v.print(d);'],'double d = v.getDepth();\nv.print(d);\nv.print(v.getHeading());\nv.print(v.getTemperature());')
add(1,'propulsion','Drive the propeller','l2','Command 40% forward thrust for the whole trial. Observe the speed rise and settle.',[
'The program now runs 20 times per second. Each call represents 0.05 s. Motor commands range from zero to one. A value of 0.4 requests 40 percent.',
'Write a call to v.setPropeller inside the function. Compile and run. Watch speed increase until thrust balances quadratic drag.',
'At full efficiency the steady speed is 2.5 times the square root of the command. Predict the speed for 0.4, then try 0.8 and compare. Return to 0.4 before assessment.'
],['Pass a fraction, not the number 40.','Use v.setPropeller(0.4); inside the function.'],'v.setPropeller(0.4);')
add(1,'steering','Turn to starboard','l2','Use the existing motor and steer right by at least 25 degrees in eight seconds.',[
'The rudder redirects moving water. Use v.setRudder with a fraction between −1 for port and 1 for starboard. Positive yaw increases compass heading.',
'Begin with a small command. Watch the turn rate build after the motor starts. Compare a full command at rest with one at speed.',
'Estimate the turn radius as speed divided by yaw rate in radians per second. At 1.5 m/s and 15 degrees per second this gives 5.73 m.'
],['Check the propulsion file if speed stays zero.','Start with one third rudder.'],'v.setRudder(0.35);')
export const fileOf=(id:string)=> id+'.cpp'
export const starter=(t:Task,reference=false)=>`void ${t.id}(Vehicle& v) {
  ${(reference?t.example:t.starter||'// '+t.goal).replaceAll('\n','\n  ')}
}
`
export const sources=(reference=false)=>Object.fromEntries(tasks.slice(1).map(t=>[fileOf(t.id),starter(t,reference)])) as Record<string,string>
export const task=(id:string)=>tasks.find(t=>t.id===id)??tasks[0]
