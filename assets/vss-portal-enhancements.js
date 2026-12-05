/* VSS portal usability enhancements — presentation only; existing auth/data logic remains unchanged */
(()=>{
 const ready=fn=>document.readyState==="loading"?document.addEventListener("DOMContentLoaded",fn,{once:true}):fn();
 ready(()=>{
  const body=document.body;
  const main=document.querySelector("main")||document.querySelector(".main")||document.querySelector("#appView")||body;
  if(main&&!main.id)main.id="main-content";
  if(!document.querySelector(".vss-skip-link")){
   const skip=document.createElement("a");skip.className="vss-skip-link";skip.href="#main-content";skip.textContent="Skip to main content";document.body.prepend(skip);
  }
  /* Keep the public homepage journey in a clear, visitor-first order. */
  if(body.classList.contains("vss-public-page")){
   const host=document.querySelector("main");
   const order=["home","home-updates","home-gallery","about","work","initiatives","events","alumni","vss-family","team","future","join","faq","contact"];
   if(host)order.forEach(id=>{const node=document.getElementById(id);if(node&&node.parentElement===host)host.appendChild(node);});
   const toggle=document.getElementById("menuToggle"),panel=document.getElementById("mobilePanel");
   if(toggle&&panel){
    const sync=()=>toggle.setAttribute("aria-expanded",panel.classList.contains("open")?"true":"false");
    toggle.setAttribute("aria-controls","mobilePanel");sync();
    toggle.addEventListener("click",()=>queueMicrotask(sync));
    panel.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{panel.classList.remove("open");sync();}));
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&panel.classList.contains("open")){panel.classList.remove("open");sync();toggle.focus();}});
   }
  }

  /* Keep section navigation in sync with the visitor's position. */
  const sectionLinks=[...document.querySelectorAll(".links a[href^='#'],.member-nav a[href^='#']")];
  if(sectionLinks.length&&"IntersectionObserver" in window){
   const targets=sectionLinks.map(link=>document.querySelector(link.getAttribute("href"))).filter(Boolean);
   const byId=new Map(sectionLinks.map(link=>[link.getAttribute("href").slice(1),link]));
   const observer=new IntersectionObserver(entries=>{
    const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
    if(!visible)return;
    sectionLinks.forEach(link=>link.removeAttribute("aria-current"));
    const active=byId.get(visible.target.id);
    if(active)active.setAttribute("aria-current","location");
   },{rootMargin:"-22% 0px -62% 0px",threshold:[0,.15,.35,.6]});
   targets.forEach(target=>observer.observe(target));
  }

  /* Improve keyboard navigation and label controls that use icon-only buttons. */
  document.querySelectorAll("button").forEach(btn=>{
   if(!btn.getAttribute("aria-label")&&!btn.textContent.trim()&&btn.title)btn.setAttribute("aria-label",btn.title);
  });
  document.documentElement.dataset.vssEnhanced="true";
 });
})();

/* VSS Sequoia Mist visual refresh — presentation-only, preserving portal/data logic. */
(()=> {
 const css = `
 @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Serif+Display:ital@0;1&display=swap');
 :root{--vss-forest:#172b24;--vss-pine:#294338;--vss-moss:#687a5d;--vss-paper:#f4f2e9;--vss-paper-2:#eae9de;--vss-ink:#1d2b25;--vss-muted:#68756b;--vss-line:rgba(35,55,44,.14);--red:var(--vss-pine);--red2:var(--vss-moss);--ink:var(--vss-ink);--muted:var(--vss-muted);--paper:var(--vss-paper);--soft:var(--vss-paper-2);--card:rgba(255,255,250,.78);--line:var(--vss-line);--shadow:0 22px 70px rgba(27,43,34,.09);--radius:24px}
 html{background:var(--vss-paper);scroll-padding-top:88px}body{font-family:'DM Sans',sans-serif;background:var(--vss-paper);color:var(--vss-ink);letter-spacing:-.012em}
 h1,h2,h3,.statement{font-family:'DM Serif Display',Georgia,serif;font-weight:400;letter-spacing:-.035em}h1{font-size:clamp(3.6rem,8vw,7.8rem);line-height:.91;letter-spacing:-.055em}h2{font-size:clamp(2.5rem,5vw,4.3rem);line-height:.99}h3{font-size:clamp(1.35rem,2vw,1.75rem)}
 .wrap{width:min(1240px,calc(100% - 56px))}
 header{background:rgba(244,242,233,.76)!important;border-bottom:1px solid rgba(255,255,255,.52)!important;backdrop-filter:blur(24px) saturate(150%)!important;box-shadow:0 8px 34px rgba(23,43,36,.055)!important}
 .brand img{border-radius:50%!important;background:rgba(255,255,255,.8)!important;box-shadow:0 8px 24px rgba(23,43,36,.12)!important}.brand>span strong{font-family:'DM Serif Display',Georgia,serif;font-size:17px!important;font-weight:400!important}
 .brand>span small,.eyebrow,.tag{color:var(--vss-moss)!important}.links{color:#536258!important;font-size:12px!important;letter-spacing:.02em}.links a[aria-current="location"],.links a:hover{color:var(--vss-forest)!important}
 .btn{background:var(--vss-forest)!important;border-color:var(--vss-forest)!important;color:#f7f6ee!important;border-radius:999px!important;padding:13px 21px!important;box-shadow:0 9px 24px rgba(23,43,36,.16)!important;font-size:12px!important;letter-spacing:.015em}.btn:hover{background:var(--vss-pine)!important;box-shadow:0 15px 34px rgba(23,43,36,.2)!important}.btn.secondary{background:rgba(248,248,240,.13)!important;border-color:rgba(255,255,255,.45)!important;color:inherit!important;box-shadow:none!important}
 .iconbtn,.menu-btn{background:rgba(255,255,250,.65)!important;border-color:var(--vss-line)!important;color:var(--vss-forest)!important}
 .hero{position:relative;isolation:isolate;display:flex;align-items:center;min-height:min(850px,calc(100svh - 72px));padding:clamp(100px,13vh,160px) 0 110px!important;overflow:hidden;background:#233a30!important;color:#f7f6ee!important}
 .home-hero-backdrop{position:absolute!important;inset:0!important;z-index:-3!important;overflow:hidden!important;background:linear-gradient(120deg,#243b30,#6d7d68)!important}.home-hero-backdrop .home-hero-photo{position:absolute;inset:0;opacity:0;transition:opacity 1.8s ease}.home-hero-backdrop .home-hero-photo.active{opacity:.56}.home-hero-backdrop img{width:100%;height:100%;object-fit:cover!important;object-position:center 42%;filter:saturate(.7) contrast(.92)!important}
 .home-hero-shade{position:absolute!important;inset:0!important;z-index:-1!important;pointer-events:none;background:linear-gradient(90deg,rgba(13,29,23,.88) 0%,rgba(18,39,30,.72) 42%,rgba(18,39,30,.25) 100%),linear-gradient(0deg,rgba(12,28,22,.55),transparent 44%,rgba(12,28,22,.12))!important}
 .hero .wrap{position:relative;z-index:2}.hero-grid{display:block!important;max-width:1240px}.hero-grid>div{max-width:790px}.hero .eyebrow{color:#d1dcc4!important;letter-spacing:.2em!important}.hero .eyebrow:before{background:#b8c4aa!important}.hero h1{max-width:850px;margin:26px 0 25px!important;color:#fbfaf3!important}.hero h1 span{color:#c4d1b5!important;font-style:italic}.hero .lead{max-width:650px;color:rgba(248,248,239,.82)!important;font-size:clamp(15px,1.5vw,19px)!important;line-height:1.75}.hero-actions{margin:32px 0 24px!important;gap:12px}.hero-actions .btn.secondary{color:#f6f5ec!important}.hero-note,.hero-principle{color:rgba(246,246,236,.7)!important}.hero-principle{font-size:11px;letter-spacing:.16em;text-transform:uppercase}
 .vss-head-highlight{background:rgba(245,246,236,.12)!important;border-color:rgba(245,246,236,.22)!important;box-shadow:0 18px 55px rgba(0,0,0,.12)!important;backdrop-filter:blur(20px)!important}.vss-head-highlight strong{color:#fff!important;font-family:'DM Sans',sans-serif!important;font-size:15px!important}.vss-head-highlight small{color:#c5d2b8!important}.vss-head-highlight span{color:rgba(255,255,255,.68)!important}.vss-head-highlight img{border-color:rgba(255,255,255,.4)!important}
 .stats{margin-top:35px!important;gap:25px!important}.stat{border-left:1px solid rgba(213,224,202,.6)!important;padding-left:16px!important}.stat strong{color:#f8f7ef!important;font-family:'DM Serif Display',Georgia,serif;font-size:23px!important;font-weight:400!important}.stat span{color:rgba(245,245,235,.65)!important}
 .home-updates,.quick-links,.home-gallery,section{position:relative}.home-updates{padding:64px 0 36px!important;background:var(--vss-paper)!important}.updates-banner{border:0!important;background:transparent!important}.updates-banner h2{color:var(--vss-forest)!important}.updates-slider-card,.updates-slider{border-radius:24px!important}.updates-slider-card{background:rgba(255,255,250,.84)!important;border:1px solid var(--vss-line)!important;box-shadow:var(--shadow)!important}
 .quick-links{padding:38px 0 68px!important;background:var(--vss-paper)!important}.quick-card{background:rgba(255,255,250,.7)!important;border:1px solid var(--vss-line)!important;border-radius:18px!important;box-shadow:0 12px 35px rgba(23,43,36,.045)!important}.quick-card:hover{background:#fff!important;border-color:rgba(41,67,56,.32)!important}.quick-icon{background:#e6e9dd!important;color:var(--vss-pine)!important}
 section{padding:clamp(72px,9vw,124px) 0!important}section.soft{background:var(--vss-paper-2)!important}.section-head{margin-bottom:42px!important}.section-head p,.lead{color:var(--vss-muted)}.eyebrow{font-size:10px!important;letter-spacing:.19em!important}
 .card,.value,.contact-line,.alumni-gallery{background:rgba(255,255,250,.72)!important;border:1px solid var(--vss-line)!important;border-radius:22px!important;box-shadow:0 14px 45px rgba(23,43,36,.045)!important;backdrop-filter:blur(16px)}.card{padding:30px!important}.card p,.timeline-item p,.faq p{color:var(--vss-muted)!important;line-height:1.75}.card:hover,.value:hover{transform:translateY(-6px);box-shadow:0 24px 60px rgba(23,43,36,.1)!important;border-color:rgba(41,67,56,.25)!important}.feature-icon{background:#e4e9df!important;color:var(--vss-pine)!important;border-radius:15px!important}.statement{color:var(--vss-forest)!important;font-size:clamp(28px,3.4vw,44px)!important}.statement span{color:var(--vss-moss)!important}.pill{border-color:var(--vss-line)!important;color:#5d6d60!important;background:rgba(255,255,250,.4)}.value{padding:22px!important}.timeline{border-color:rgba(41,67,56,.2)!important}.timeline-item:before{background:var(--vss-moss)!important;box-shadow:0 0 0 5px rgba(104,122,93,.13)!important}.avatar{background:linear-gradient(145deg,#dfe5d8,#f4f2e9)!important;color:var(--vss-pine)!important}.team-card{padding:0!important;overflow:hidden}.team-info{padding:22px!important}.team-info small{color:var(--vss-moss)!important}.gallery-tile{border-radius:20px!important}.alumni-photo{border-radius:18px!important}
 .cta{background:linear-gradient(120deg,#1b3329,#385343 68%,#697d62)!important;border-radius:30px!important;box-shadow:0 24px 70px rgba(23,43,36,.16)!important}.cta .eyebrow{color:#d6e0cb!important}.cta p{color:rgba(250,250,242,.78)!important}.cta .btn{background:#f4f2e9!important;color:var(--vss-forest)!important;border-color:#f4f2e9!important}
 .faq{border-color:var(--vss-line)!important}.faq summary{font-family:'DM Sans',sans-serif!important;color:var(--vss-forest)!important}.contact-line strong{color:var(--vss-forest)!important}.form input,.form textarea{background:rgba(255,255,250,.78)!important;border-color:var(--vss-line)!important;color:var(--vss-ink)!important}
 footer{background:#14271f!important;color:#f3f2e9!important}.footer-col a,.footer-brand p{color:rgba(243,242,233,.65)!important}.copyright{border-color:rgba(243,242,233,.15)!important;color:rgba(243,242,233,.5)!important}
 .vss-bottom-bar{background:rgba(244,242,233,.82)!important;border-color:rgba(255,255,255,.65)!important;box-shadow:0 18px 50px rgba(17,35,27,.18)!important;backdrop-filter:blur(28px) saturate(160%)!important}.vss-bottom-bar a,.vss-bottom-bar button{color:#607064!important}.vss-bottom-bar a.active,.vss-bottom-bar a:hover,.vss-bottom-bar button:hover{background:#e4e9df!important;color:var(--vss-forest)!important}.mobile-panel{background:rgba(244,242,233,.94)!important}.notice{background:rgba(231,235,224,.65)!important;border-color:rgba(41,67,56,.22)!important;color:#607064!important}.vss-skip-link:focus{background:#fff!important;color:#172b24!important}.home-gallery-heading h2{color:var(--vss-forest)!important}.updates-flash-label,.updates-type{color:var(--vss-moss)!important}
 @media(max-width:900px){.wrap{width:calc(100% - 40px)}.hero{min-height:760px!important;padding:105px 0 92px!important}.hero-grid>div{max-width:720px}.hero h1{font-size:clamp(3.5rem,11vw,6.2rem)}}
 @media(max-width:600px){.wrap{width:calc(100% - 30px)}.hero{min-height:780px!important;padding:90px 0 86px!important}.hero .lead{font-size:15px!important}.hero h1{font-size:clamp(3.2rem,15vw,5rem);line-height:.94}.hero-actions{display:grid!important;grid-template-columns:1fr 1fr;gap:9px!important}.hero-actions .btn{padding:12px 11px!important;font-size:10px!important}.hero-actions .btn:first-child{grid-column:1/-1}.stats{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:10px!important}.stat{padding-left:9px!important}.stat strong{font-size:17px!important}.stat span{font-size:9px!important}.vss-head-highlight{max-width:100%!important}section{padding:68px 0!important}.card{padding:23px!important}.cta{padding:30px!important}.vss-bottom-bar{background:rgba(244,242,233,.92)!important}}
 @media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation:none!important;transition:none!important}}
 `;
 const style=document.createElement('style');style.id='vss-sequoia-mist-theme';style.textContent=css;document.head.appendChild(style);
 const backdrop=document.getElementById('homeHeroBackdrop');
 if(!backdrop||backdrop.querySelector('.vss-forest-canvas'))return;
 const canvas=document.createElement('canvas');canvas.className='vss-forest-canvas';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;opacity:.72';backdrop.appendChild(canvas);
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;let w=0,h=0,raf=0,particles=[];
 function resize(){const dpr=Math.min(window.devicePixelRatio||1,1.5);w=backdrop.clientWidth;h=backdrop.clientHeight;canvas.width=Math.max(1,Math.floor(w*dpr));canvas.height=Math.max(1,Math.floor(h*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);particles=Array.from({length:Math.min(42,Math.floor(w/28))},()=>({x:Math.random()*w,y:Math.random()*h,r:.5+Math.random()*1.8,v:.12+Math.random()*.3,a:.12+Math.random()*.28,p:Math.random()*6.28}));}
 function tree(x,base,scale,alpha){ctx.save();ctx.translate(x,base);ctx.scale(scale,scale);ctx.globalAlpha=alpha;const trunk=ctx.createLinearGradient(-9,0,9,0);trunk.addColorStop(0,'#172a21');trunk.addColorStop(.5,'#8d8064');trunk.addColorStop(1,'#1a3026');ctx.fillStyle=trunk;ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(-1,-310);ctx.quadraticCurveTo(0,-350,3,-310);ctx.lineTo(8,0);ctx.closePath();ctx.fill();ctx.strokeStyle='#253d30';ctx.lineWidth=5;ctx.lineCap='round';for(let i=0;i<10;i++){const y=-35-i*27,len=(i+1)*10+18;ctx.beginPath();ctx.moveTo(0,y);ctx.quadraticCurveTo(-len*.45,y-8,-len,y-34);ctx.moveTo(2,y-5);ctx.quadraticCurveTo(len*.45,y-12,len*.85,y-37);ctx.stroke();}ctx.restore();}
 function draw(t){ctx.clearRect(0,0,w,h);for(let i=0;i<9;i++){const x=(i/8)*w+w*.03;tree(x,h*.99,Math.min(1.05,w/1050)*(.55+(i%3)*.14),.1+(i%3)*.035);}const fog=ctx.createLinearGradient(0,h*.45,0,h);fog.addColorStop(0,'rgba(218,226,207,0)');fog.addColorStop(.55,'rgba(211,222,205,.08)');fog.addColorStop(1,'rgba(220,226,209,.2)');ctx.fillStyle=fog;ctx.fillRect(0,0,w,h);particles.forEach(p=>{p.y-=reduced?0:p.v;if(p.y<0)p.y=h;ctx.globalAlpha=p.a*(.7+.3*Math.sin(t*.0007+p.p));ctx.fillStyle='#e4ead9';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();});ctx.globalAlpha=1;if(!reduced)raf=requestAnimationFrame(draw);}
 const start=()=>{cancelAnimationFrame(raf);resize();draw(0);};if('ResizeObserver'in window)new ResizeObserver(start).observe(backdrop);else window.addEventListener('resize',start,{passive:true});start();if(!reduced)document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(raf);else start();});
})();
