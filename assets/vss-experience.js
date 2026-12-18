/* VSS Experience Motion · accessible reveal and navigation polish */
(()=>{'use strict';
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 document.documentElement.classList.add('vx-ready');
 if(reduce||!('IntersectionObserver'in window)){document.querySelectorAll('.vx-reveal').forEach(el=>el.classList.add('vx-visible'));return;}
 const targets=[
  '.vss-public-page main section .section-head',
  '.vss-public-page main section .card',
  '.vss-public-page main section .team-card',
  '.vss-member-page .member-info-grid .info-card',
  '.vss-member-page .portal-feed',
  '.vss-admin-page .main>.tab>.panel',
  '.vss-admin-page .main>.tab>.stats'
 ].flatMap(sel=>[...document.querySelectorAll(sel)]);
 const unique=[...new Set(targets)].filter(el=>!el.closest('.hidden'));
 const observer=new IntersectionObserver((entries,obs)=>{
  entries.forEach(entry=>{
   if(!entry.isIntersecting)return;
   entry.target.classList.add('vx-visible');
   obs.unobserve(entry.target);
  });
 },{threshold:.08,rootMargin:'0px 0px -35px 0px'});
 unique.forEach((el,i)=>{
  el.classList.add('vx-reveal');
  el.style.transitionDelay=(Math.min(i%5,4)*55)+'ms';
  observer.observe(el);
 });
 document.querySelectorAll('a[href^="#"]').forEach(link=>{
  link.addEventListener('click',()=>{
   const id=link.getAttribute('href').slice(1),target=document.getElementById(id);
   if(target)target.setAttribute('tabindex','-1');
  },{passive:true});
 });
})();