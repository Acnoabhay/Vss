(()=> {
 const ready=fn=>document.readyState==="loading"?document.addEventListener("DOMContentLoaded",fn,{once:true}):fn();
 ready(()=>{
  const root=document.getElementById("homeGallerySlider");
  const stage=document.getElementById("homeGalleryStage");
  if(root&&stage){
   const controls=root.querySelector(".home-gallery-controls");
   const count=document.getElementById("homeGalleryCount");
   const pause=document.createElement("button");
   pause.type="button";pause.className="gallery-autoplay-toggle";pause.textContent="Ⅱ";
   pause.setAttribute("aria-label","Pause automatic slideshow");pause.title="Pause slideshow";
   let userPaused=false,viewerPaused=false;
   const dispatchPause=on=>root.dispatchEvent(new Event(on?"mouseenter":"mouseleave"));
   pause.addEventListener("click",()=>{
    userPaused=!userPaused;pause.textContent=userPaused?"▶":"Ⅱ";
    pause.setAttribute("aria-label",userPaused?"Play automatic slideshow":"Pause automatic slideshow");
    pause.title=userPaused?"Play slideshow":"Pause slideshow";dispatchPause(userPaused);
   });
   if(controls&&count)controls.insertBefore(pause,count);
   const viewer=document.createElement("div");
   viewer.className="vss-gallery-viewer";viewer.hidden=true;viewer.setAttribute("role","dialog");viewer.setAttribute("aria-modal","true");viewer.setAttribute("aria-label","Event photo viewer");
   viewer.innerHTML='<button class="vss-gallery-viewer__close" type="button" aria-label="Close photo viewer">×</button><button class="vss-gallery-viewer__nav vss-gallery-viewer__prev" type="button" aria-label="Previous photo">‹</button><div class="vss-gallery-viewer__content"><div class="vss-gallery-viewer__media"><img alt=""><span class="vss-gallery-viewer__hint">ESC to close · ← → to navigate</span></div><div class="vss-gallery-viewer__caption"><p></p><span></span></div></div><button class="vss-gallery-viewer__nav vss-gallery-viewer__next" type="button" aria-label="Next photo">›</button>';
   document.body.appendChild(viewer);
   const media=viewer.querySelector(".vss-gallery-viewer__media"),photo=media.querySelector("img"),caption=viewer.querySelector(".vss-gallery-viewer__caption p"),position=viewer.querySelector(".vss-gallery-viewer__caption span");
   let current=0,restoreFocus=null,touchX=0;
   const items=()=>Array.from(stage.querySelectorAll(".home-gallery-slide")).filter(el=>el.querySelector("img"));
   function render(){
    const all=items();if(!all.length)return;
    current=(current+all.length)%all.length;const slide=all[current],img=slide.querySelector(":scope > img"),text=slide.querySelector("figcaption");
    photo.src=img.currentSrc||img.src;photo.alt=img.alt||"VSS event photograph";caption.textContent=text?.textContent||"VSS event gallery";position.textContent=(current+1)+" / "+all.length;
   }
   function open(index,trigger){
    const all=items();if(!all.length)return;restoreFocus=trigger||document.activeElement;current=index;render();viewer.hidden=false;requestAnimationFrame(()=>viewer.classList.add("is-open"));document.body.classList.add("vss-gallery-viewer-open");
    if(!userPaused){dispatchPause(true);viewerPaused=true;}
    viewer.querySelector(".vss-gallery-viewer__close").focus();
   }
   function close(){
    if(viewer.hidden)return;viewer.classList.remove("is-open");document.body.classList.remove("vss-gallery-viewer-open");
    window.setTimeout(()=>{viewer.hidden=true;photo.removeAttribute("src");if(viewerPaused&&!userPaused)dispatchPause(false);viewerPaused=false;if(restoreFocus?.focus)restoreFocus.focus();},220);
   }
   function move(delta){current+=delta;render();}
   stage.addEventListener("click",e=>{const slide=e.target.closest(".home-gallery-slide");if(!slide||!stage.contains(slide))return;const all=items();open(all.indexOf(slide),e.target);});
   viewer.querySelector(".vss-gallery-viewer__close").addEventListener("click",close);
   viewer.querySelector(".vss-gallery-viewer__prev").addEventListener("click",()=>move(-1));
   viewer.querySelector(".vss-gallery-viewer__next").addEventListener("click",()=>move(1));
   viewer.addEventListener("click",e=>{if(e.target===viewer)close();});
   document.addEventListener("keydown",e=>{
    if(viewer.hidden)return;
    if(e.key==="Escape"){e.preventDefault();close();}
    else if(e.key==="ArrowLeft"){e.preventDefault();move(-1);}
    else if(e.key==="ArrowRight"){e.preventDefault();move(1);}
   });
   media.addEventListener("touchstart",e=>{touchX=e.changedTouches[0].clientX;},{passive:true});
   media.addEventListener("touchend",e=>{const dx=e.changedTouches[0].clientX-touchX;if(Math.abs(dx)>45)move(dx<0?1:-1);},{passive:true});
  }
  const reduce=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if(!reduce&&"IntersectionObserver"in window){
   const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add("vss-visible");observer.unobserve(entry.target);}
   }),{threshold:.10,rootMargin:"0px 0px -35px 0px"});
   document.querySelectorAll(".vss-public-page main section:not(.hero) .section-head,.vss-public-page main section:not(.hero) .card,.vss-public-page main section:not(.hero) .team-card,.vss-public-page main section:not(.hero) .value,.vss-public-page main section:not(.hero) .contact-line").forEach((el,i)=>{
    el.classList.add("vss-reveal");el.style.setProperty("--vss-delay",Math.min(i%5,4)*65+"ms");observer.observe(el);
   });
  }else document.querySelectorAll(".vss-public-page .vss-reveal").forEach(el=>el.classList.add("vss-visible"));
 });
})();