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
  /* Improve keyboard navigation and label controls that use icon-only buttons. */
  document.querySelectorAll("button").forEach(btn=>{
   if(!btn.getAttribute("aria-label")&&!btn.textContent.trim()&&btn.title)btn.setAttribute("aria-label",btn.title);
  });
  document.documentElement.dataset.vssEnhanced="true";
 });
})();