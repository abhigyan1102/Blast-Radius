/* global document, window, location, ResizeObserver, fetch, AbortSignal */
/* Drop-in, local-only navigation guide. The host owns sessions and authorization. */
(() => {
  if (document.querySelector('blast-guide')) return
  const catalog = [
    ['dashboard','Repository workspace','Sign in, then open your workspace to connect and inspect a repository.','repository repositories repo github connect integration scan private project'],
    ['simulator','Simulator','Choose a practice scenario or a component and change type. Run the simulation to see which downstream components may be exposed.','simulate simulation simulator what-if change blast radius run'],
    ['infrastructure','Infrastructure','Explore the component graph. Use workspace search (Ctrl or Command K) to find a loaded component by name, ID, or owner.','graph topology infrastructure component dependencies dependency map owner search'],
    ['mitigation','Mitigation','After a simulation, review the recommended checks and actions for the affected teams.','mitigation mitigate prevent next steps actions recommendations tests'],
    ['report','Impact report','Run or select a scenario first, then open its impact report for the findings and affected components.','report reports results summary impact findings affected'],
    ['evidence','Evidence','Inspect the evidence behind a dependency. An uncertain path needs verification before you rely on it.','evidence proof uncertain unknown why confidence telemetry'],
    ['changes','Practice cases','Browse the supplied practice changes. Select the corresponding case in Simulator to explore its consequences.','practice cases scenarios examples exercises ch013'],
    ['overview','Dataset','Inspect the benchmark dataset for its components, domains and declared dependencies.','dataset workbook inventory coverage totals data'],
    ['evaluation','Evaluation','Open Evaluation for the benchmark evaluation view.','evaluation benchmark evaluate comparison'],
    ['login','Log in','Sign in to open your repository workspace.','login signin log sign account'],
    ['reset','Reset password','Use the site’s password reset form. Enter your email there.','forgot reset password recovery'],
    ['signup','Create account','Create your workspace with your name, email, and password.','signup sign up register create account new workspace']
  ]
  const host = document.createElement('blast-guide')
  const shadow = host.attachShadow({mode:'open'})
  shadow.innerHTML = `<style>
  :host{font:15px/1.45 system-ui,sans-serif;color:#f6f8f1;position:fixed;z-index:9999;right:16px;bottom:14px;text-align:left}
  *{box-sizing:border-box} button,input,a{font:inherit} button,a{cursor:pointer}button{color:inherit}
  button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #86d9ff;outline-offset:2px}
  .toggle{position:relative;display:grid;place-items:center;width:88px;height:88px;border:0;background:transparent;padding:0;touch-action:none;user-select:none;cursor:grab;filter:drop-shadow(0 3px 3px #0005)}
  .toggle:active{cursor:grabbing}.toggle svg{width:100%;height:100%;pointer-events:none}
  section{position:fixed;width:min(404px,calc(100vw - 16px));border:1px solid #455744;border-radius:20px;background:#171c18;box-shadow:0 14px 45px #0006;overflow:auto;overscroll-behavior:contain;max-height:calc(100dvh - 80px)}
  header,form,.options{display:flex;align-items:center;gap:8px;padding:12px 15px}header{background:#222c23;justify-content:space-between}small{display:block;color:#b7c6b6;font-size:12px}button{border:1px solid #526153;background:#273228;border-radius:18px;padding:6px 10px}
  .log{padding:10px 14px;overflow:auto;max-height:min(44vh,365px)}.msg{margin:5px 0 10px;padding:10px 12px;background:#262e27;border-radius:12px;overflow-wrap:anywhere}.user{background:#354b37;margin-left:20px}a{color:#b8f5cd;display:block;margin-top:6px}.options{flex-wrap:wrap;padding-block:2px}.options button{font-size:12px}
  form input{min-width:0;flex:1;border:1px solid #5b685c;border-radius:12px;background:#111612;color:white;padding:9px}form button{background:#b8f5cd;color:#142419} [hidden]{display:none!important}
  </style><section hidden aria-label="BlastRadius Guide"><header><div><strong>BlastRadius Guide</strong><small class="where"></small></div><button class="close" aria-label="Close guide">×</button></header><div class="log" role="log" aria-live="polite"></div><div class="options"></div><small style="padding:8px 15px 0">Questions are sent to Gemini when available.</small><form><input maxlength="500" aria-label="Ask the guide" placeholder="Where can I find…?" autocomplete="off"><button>Send</button></form></section><button class="toggle" aria-expanded="false" aria-label="Ask guide" title="Snorlax · Drag to move · Tap to chat · Arrow keys to reposition">
<svg viewBox="0 0 100 100" aria-hidden="true">
  <g stroke="#17383c" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">
    <!-- Seated silhouette, pointed ears and heavy arms -->
    <path fill="#305960" d="M23 42Q21 33 25 24L24 9Q24 6 28 8L40 17Q50 13 60 17L72 8Q76 6 76 10L75 25Q80 34 77 43Q87 48 92 62Q95 71 89 72Q85 72 80 66Q86 83 73 89Q50 98 27 89Q14 84 19 66Q13 75 9 71Q5 67 12 54Q16 47 23 42Z"/>
    <!-- Cream muzzle rises into two peaks on either side of its forehead -->
    <path fill="#f6e6bb" stroke="none" d="M27 34Q28 23 38 22Q45 22 50 29Q55 22 62 22Q72 23 74 34Q77 45 65 48Q50 52 35 48Q23 45 27 34Z"/>
    <path fill="#f6e6bb" stroke="none" d="M50 46C65 44 78 57 79 71Q81 88 53 90Q22 91 21 75C21 60 34 47 50 46Z"/>
    <path fill="none" d="m33 33 8 2m18 0 8-2M38 40q12 4 24 0"/>
    <path fill="#fff9e9" stroke-width="1" d="m38 40 1-4 3 5m16 0 3-5 1 4"/>
    <g transform="rotate(-23 24 83)"><ellipse cx="24" cy="83" rx="13" ry="10" fill="#eddfb8"/><ellipse cx="24" cy="84" rx="6" ry="4.5" fill="#ae8867" stroke="none"/><path fill="#fff9e9" stroke-width="1" d="m14 78 1-5 4 4m2-2 2-5 3 5m3 1 3-4 1 6"/></g>
    <g transform="rotate(23 76 83)"><ellipse cx="76" cy="83" rx="13" ry="10" fill="#eddfb8"/><ellipse cx="76" cy="84" rx="6" ry="4.5" fill="#ae8867" stroke="none"/><path fill="#fff9e9" stroke-width="1" d="m66 78 1-5 4 4m2-2 2-5 3 5m3 1 3-4 1 6"/></g>
  </g>
</svg></button>`
  const get = selector => shadow.querySelector(selector)
  const log = get('.log'), panel=get('section'), input=get('input'), toggle=get('.toggle')
  function context(){
    const hash=location.hash.slice(1)
    const current=catalog.find(page=>page[0]===hash)
    return {pages:catalog,current}
  }
  function say(text,links=[],user=false,anchor=null){
    const msg=document.createElement('div')
    msg.className='msg'+(user?' user':'');msg.textContent=text
    for(const [label,url] of links){const a=document.createElement('a');a.textContent=label+' →';a.href=url
      a.addEventListener('click',()=>opened(false))
      msg.append(a)}
    if(anchor && anchor.parentNode===log)log.insertBefore(msg,anchor)
    else log.append(msg)
    log.scrollTop=log.scrollHeight
  }
  let previousQuestion=""
  let screenGeneration=0
  async function ask(raw){
    const trimmed=raw.trim(), q=trimmed.toLowerCase();if(!q)return
    const screen=screenGeneration
    const priorQuestion=previousQuestion
    previousQuestion=trimmed
    say(raw,[],true);input.value=''
    const c=context(), link=p=>[p[1],'#'+p[0]]
    if (/^(hi+|hey+|hello+|namaste|good (morning|afternoon|evening))[!. ]*$/i.test(q)) {
      say("Hey! I’m Snorlax. Are you exploring a repository, or trying to see what a change might affect?");return
    }
    if (/^(thanks|thank you|thankyou|shukriya)[!. ]*$/i.test(q)) {say("You’re welcome! I’m here if you get stuck.");return}
    const pending=document.createElement('div')
    pending.className='msg';pending.textContent='Snorlax is thinking…';log.append(pending);log.scrollTop=log.scrollHeight
    try {
      const response=await fetch('/api/guide/chat',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({message:trimmed,page:c.current?.[0] || 'home',previous_question:priorQuestion}),signal:AbortSignal.timeout(15000)})
      if(!response.ok) throw new Error('Guide unavailable')
      const {answer}=await response.json()
      if(typeof answer!=='string' || !answer.trim()) throw new Error('Empty reply')
      if(screen!==screenGeneration)return
      const links=c.pages.filter(p=>answer.toLowerCase().includes(p[1].toLowerCase())).slice(0,2).map(link)
      say(answer,links,false,pending);return
    } catch {
      if(screen!==screenGeneration)return
      say("I can’t reach Gemini right now. I can still help you find your way around.",[],false,pending)
    } finally {pending.remove()}
    if(screen!==screenGeneration)return
    if(/password|reset/.test(q)){say(catalog[10][2],[link(catalog[10])],false,pending);return}
    if(/what.*(happen|going|here)|current (screen|page|status)|where am i|kya ho raha/.test(q)){
      say((c.current?'You’re on '+c.current[1]+'. '+c.current[2]: 'The repository workspace is for connected projects. The benchmark starts in Simulator.'),c.current?[]:[link(catalog[1])],false,pending);return
    }
    if(/\b(admin|permissions?|approve|approval|manage users)\b/.test(q)){
      say('I can guide you to repository management. The published navigation lists no separate admin or approvals page. For account permissions, contact your workspace owner.',[link(catalog[0])],false,pending);return
    }
    if(/where.*start|getting started|first step|how.*use/.test(q)){
      const p=catalog[1];say(p[2],[link(p)],false,pending);return
    }
    const tokens=q.replace(/[^a-z0-9 -]/g,' ').split(/\s+/).filter(t=>t.length>1)
    const scores=c.pages.map(p=>({p,score:tokens.reduce((n,t)=>n+(p[1].toLowerCase().split(' ').includes(t)?3:p[3].split(' ').includes(t)?1:0),0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score)
    if(scores.length){const best=scores[0];say(best.p[2],scores.filter(x=>x.score===best.score).slice(0,2).map(x=>link(x.p)),false,pending);return}
    say('Which task are you trying to do? Here are the places I can guide you to.',c.pages.slice(0,9).map(link),false,pending)
  }
  function refresh(){
    const c=context();get('.where').textContent='Website guide · '+(c.current?.[1]||'BlastRadius')
    const options=get('.options');options.replaceChildren()
    for(const q of ['What’s happening here?','Where is the simulator?']){
      const b=document.createElement('button');b.textContent=q;b.onclick=()=>ask(q);options.append(b)}
  }
  const margin=8
  const clamp=(value,min,max)=>Math.max(min,Math.min(value,max))
  let position=null, gesture=null, swallowClick=false
  function layout(){
    const viewport=window.visualViewport
    const left=viewport?.offsetLeft ?? 0, top=viewport?.offsetTop ?? 0
    const width=viewport?.width ?? window.innerWidth, height=viewport?.height ?? window.innerHeight
    const size=toggle.offsetWidth
    const x=clamp(position?.x ?? left+width-size-18,left+margin,left+width-size-margin)
    const y=clamp(position?.y ?? top+height-size-18,top+margin,top+height-size-margin)
    Object.assign(host.style,{left:x+'px',top:y+'px',right:'auto',bottom:'auto'})
    if(panel.hidden)return
    const panelWidth=Math.max(1,Math.min(404,width-2*margin))
    panel.style.width=panelWidth+'px'
    const above=y-top-margin*2, below=top+height-y-size-margin*2
    const beside=Math.max(x-left,left+width-x-size)>=panelWidth+margin*2
    panel.style.maxHeight=Math.max(60,beside?height-2*margin:Math.max(above,below))+'px'
    const w=panel.offsetWidth,h=panel.offsetHeight
    const px=beside?(x-left>=w+margin*2?x-w-margin:x+size+margin):x+size-w
    const py=beside?y+size-h:(above>=below?y-h-margin:y+size+margin)
    panel.style.left=clamp(px,left+margin,left+width-w-margin)+'px'
    panel.style.top=clamp(py,top+margin,top+height-h-margin)+'px'
  }
  toggle.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return
    const rect=toggle.getBoundingClientRect()
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left,top:rect.top,dragging:false}
    swallowClick=false
    toggle.setPointerCapture(e.pointerId)
  }
  toggle.onpointermove=e=>{
    if(gesture?.id!==e.pointerId)return
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
    if(!gesture.dragging && Math.hypot(dx,dy)<5)return
    gesture.dragging=true
    position={x:gesture.left+dx,y:gesture.top+dy}
    layout()
  }
  toggle.onpointerup=toggle.onpointercancel=toggle.onlostpointercapture=e=>{
    if(gesture?.id!==e.pointerId)return
    swallowClick=gesture.dragging
    gesture=null
  }
  toggle.onkeydown=e=>{
    const steps={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
    if(!Object.hasOwn(steps,e.key))return
    e.preventDefault()
    const rect=toggle.getBoundingClientRect(),[dx,dy]=steps[e.key],distance=e.shiftKey?40:12
    position={x:rect.left+dx*distance,y:rect.top+dy*distance}
    layout()
  }
  function opened(on){panel.hidden=!on;toggle.setAttribute('aria-expanded',String(on));if(on){refresh();layout();input.focus()}else toggle.focus()}
  toggle.onclick=e=>{if(!swallowClick || e.detail===0)opened(panel.hidden);swallowClick=false}
  window.addEventListener('resize',layout)
  window.visualViewport?.addEventListener('resize',layout)
  window.visualViewport?.addEventListener('scroll',layout)
  new ResizeObserver(layout).observe(panel)
  get('.close').onclick=()=>opened(false)
  get('form').onsubmit=e=>{e.preventDefault();ask(input.value)}
  shadow.addEventListener('keydown',e=>{if(e.key==='Escape')opened(false)})
  window.addEventListener('hashchange',()=>{screenGeneration++;previousQuestion='';log.replaceChildren();say('What would you like to find on this screen?');refresh()})
  document.body.append(host);layout();say('Hey, I’m Snorlax! What are you trying to do today?');refresh()
})()
