// Load before the lesson body. Also supports data-masc-lesson on a stable host.
const titles = new Map([
 [
  "Introduction to marine robotics",
  "f1"
 ],
 [
  "Sensors, actuators and the mission loop",
  "f2"
 ],
 [
  "Feedback and steering",
  "f4"
 ],
 [
  "Prepare a robotics workstation",
  "l1"
 ],
 [
  "Write a C++ route calculator",
  "l2"
 ],
 [
  "Functions, classes and debugging",
  "objects"
 ],
 [
  "A vehicle made of processes",
  "l3"
 ],
 [
  "How the IvP Helm decides",
  "l6"
 ],
 [
  "Connect two vehicle communities",
  "l7"
 ],
 [
  "Design a coverage pattern",
  "l10"
 ],
 [
  "Budget an acoustic link",
  "l12"
 ],
 [
  "Choose a decision threshold",
  "threshold"
 ],
 [
  "Measure an ocean front",
  "l19"
 ],
 [
  "Navigate between position fixes",
  "l21"
 ],
 [
  "Adapt a transect to the front",
  "adapt"
 ],
 [
  "Build the research mission",
  "l26"
 ]
])
let current
function dismiss() {
  if (!current) return
  const {frame} = current
  current = null
  frame.remove()
}
function sync() {
  const heading = Array.from(document.querySelectorAll('[data-masc-lesson], main h1, main h2, article h1, article h2, #root h1'))
    .find(h => h.getClientRects().length && (titles.has(h.textContent.trim()) || [...titles.values()].includes(h.dataset.mascLesson)))
  const id = heading && (heading.dataset.mascLesson || titles.get(heading.textContent.trim()))
  if (current && current.heading === heading && current.id === id && (current.closed || current.frame.isConnected)) return
  dismiss()
  if (!heading || !id) return
  const frame = document.createElement('iframe')
  frame.title = 'Before the lab • '+heading.textContent.trim()
  frame.style.cssText = 'display:block;width:100%;height:440px;border:0;border-radius:12px;margin:16px 0;grid-column:1/-1'
  frame.allow = 'autoplay; fullscreen; encrypted-media'
  frame.src = new URL('./MASC-Explainers.html?lesson='+id,import.meta.url).href
  current = {id,heading,frame}
  heading.after(frame)
}
window.addEventListener('message',event=>{
  if(!current || current.closed || event.origin!==location.origin || event.source!==current.frame.contentWindow || event.data?.id!==current.id) return
  const {type,height} = event.data
  if(type==='masc-height' && Number.isFinite(height)) current.frame.style.height=Math.min(2400,height+3)+'px'
  if(type==='masc-pause') {
    window.speechSynthesis?.cancel()
    document.querySelectorAll('audio,video').forEach(media=>media.pause())
  }
  if(type==='masc-continue'){
    current.closed=true
    current.frame.remove()
    current.heading.tabIndex=-1
    current.heading.focus({preventScroll:true})
    current.heading.scrollIntoView({block:'center'})
  }
})
let pending=false
new MutationObserver(()=>{
  if(pending)return
  pending=true
  requestAnimationFrame(()=>{pending=false;sync()})
}).observe(document.querySelector('#root') || document.body,{childList:true,subtree:true,characterData:true})
sync()
