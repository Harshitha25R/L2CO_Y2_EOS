/* Drag and drop for the arrange questions. */
function stepHtml(id,text){
 const arrow=(dir,d)=>`<button class="move" data-dir="${dir}" aria-label="Move ${dir<0?"up":"down"}: ${esc(text)}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg></button>`;
 return `<li class="step" data-id="${id}"><span class="key"></span><svg class="grip" viewBox="0 0 10 16" aria-hidden="true"><circle cx="2" cy="2" r="1.6"/><circle cx="8" cy="2" r="1.6"/><circle cx="2" cy="8" r="1.6"/><circle cx="8" cy="8" r="1.6"/><circle cx="2" cy="14" r="1.6"/><circle cx="8" cy="14" r="1.6"/></svg><span class="text">${esc(text)}</span>${arrow(-1,"M5 15l7-7 7 7")}${arrow(1,"M5 9l7 7 7-7")}</li>`;
}
function numberSteps(){[...$("steps").children].forEach((el,i)=>{el.querySelector(".key").textContent=i+1;});}
function updateSteps(){
 const steps=[...$("steps").children];
 numberSteps();
 steps.forEach((el,i)=>{const [up,down]=el.querySelectorAll(".move");up.disabled=i===0;down.disabled=i===steps.length-1;});
 answers[index]=steps.map(el=>Number(el.dataset.id));
 setRun("Lock it in");
}
function slide(el,distance){if(!REDUCED)el.animate([{transform:`translateY(${distance}px)`},{transform:"none"}],{duration:150,easing:"ease-out"});}
function stageTop(){return $("stage").getBoundingClientRect().top;}
function enableStep(el){
 el.querySelectorAll(".move").forEach(btn=>btn.onclick=()=>{
  const dir=Number(btn.dataset.dir),other=dir<0?el.previousElementSibling:el.nextElementSibling;
  if(!other)return;
  el.parentNode.classList.remove("reveal");
  const gap=Math.abs(other.offsetTop-el.offsetTop);
  if(dir<0)other.before(el);else other.after(el);
  slide(el,-dir*gap);slide(other,dir*gap);
  updateSteps();say("Order changed. Press Lock it in when you’re happy with it.",true);
  (btn.disabled?el.querySelector(".move:not(:disabled)"):btn).focus();
 });
 el.onpointerdown=event=>{
  if(event.button!==0||event.target.closest(".move")||document.querySelector(".dragging"))return;
  event.preventDefault();
  const s=scale(),grab=event.clientY-el.getBoundingClientRect().top;
  el.parentNode.classList.remove("reveal");el.classList.add("dragging");
  const middleOf=n=>stageTop()+(n.offsetTop+n.offsetHeight/2)*s;
  const move=e=>{
   if(e.pointerId!==event.pointerId)return;
   el.style.transform="none";
   // Neighbours move around the dragged step, so it never leaves the page mid-drag.
   const middle=e.clientY-grab+el.offsetHeight*s/2;
   for(let n;(n=el.previousElementSibling)&&middle<middleOf(n);){const gap=el.offsetTop-n.offsetTop;el.after(n);slide(n,-gap);}
   for(let n;(n=el.nextElementSibling)&&middle>middleOf(n);){const gap=n.offsetTop-el.offsetTop;el.before(n);slide(n,gap);}
   numberSteps();
   el.style.transform=`translateY(${(e.clientY-grab-el.getBoundingClientRect().top)/s}px)`;
  };
  const stop=e=>{
   if(e.pointerId!==event.pointerId)return;
   removeEventListener("pointermove",move);removeEventListener("pointerup",stop);removeEventListener("pointercancel",stop);
   el.style.transform="";el.classList.remove("dragging");
   if(el.isConnected){updateSteps();say("Press Lock it in when you’re happy with the order.",true);}
  };
  addEventListener("pointermove",move);addEventListener("pointerup",stop);addEventListener("pointercancel",stop);
 };
}

