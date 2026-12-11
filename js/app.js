/* Screens, scoring and controls. Questions are in questions.js, drag and drop in arrange.js, the brick breaker in game.js.
   Points and badge limits match the original package. */
const POINTS={"Remember/Understand":4,"Application":6,"HOTS":10};
/* One entry for each scenario, in question order. "pieces" are added one per question. */
const PARTS=[
 {topic:"Number guess",part:"Random launch",pieces:["Launch point","Five launch arrows","Arrow numbers"],skill:"Random Ranger",code:"random.randint(1, 5)",does:"picks which way the ball launches"},
 {topic:"Spiral art",part:"Coloured bricks",pieces:["First row of bricks","Second row of bricks","Third row of bricks"],skill:"Loop Artist",code:"colours[i % len(colours)]",does:"gives each row its colour"},
 {topic:"Round shape",part:"Ball",pieces:["Ball outline","Ball colour","Ball shine"],skill:"Function Builder",code:"drawRound(size, filled)",does:"draws the ball"},
 {topic:"Text box",part:"Player name",pieces:["Name box","Player name","Typing cursor"],skill:"App Maker",code:"entry.get()",does:"reads the name you typed"},
 {topic:"Score and timer",part:"Scoreboard",pieces:["Scoreboard","Score counter","Timer"],skill:"Score Keeper",code:"global score, TimeLeft",does:"updates the score and time"},
 {topic:"Paddle limits",part:"Paddle",pieces:["Left side of the paddle","Middle of the paddle","Right side of the paddle"],skill:"Logic Master",code:"move_paddle(x)",does:"keeps the paddle on the screen"}
];
const RANKS={Gold:"Game Maker",Silver:"Code Builder",Bronze:"Code Explorer"};
/* Time limits in minutes, counted from Start assessment. Answers are submitted automatically at ANSWER_MINUTES,
   which leaves a minute for the results and the game before TOTAL_MINUTES. */
const TOTAL_MINUTES=20,ANSWER_MINUTES=19;
const TOTAL=QUESTIONS.length,PER_PART=3,PER_MILESTONE=6;
const REDUCED=matchMedia("(prefers-reduced-motion:reduce)").matches;

let screen="intro",index=0,answers=[],order=[],sound=false,revealTimer=null,game=null,startedAt=0,clockTimer=null,warned=false;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const isSequence=q=>q.type==="Arrange/Sequence";
const isTrueFalse=q=>q.type==="True/ False";

/* ---------- Shell ---------- */
function scale(){return Math.min(innerWidth/1920,innerHeight/1080);}
function fit(){$("stage").style.transform=`scale(${scale()})`;if(game)game.resize();}
addEventListener("resize",fit);

function say(text,good){$("console").textContent=text;$("console").classList.toggle("good",!!good);}
function setRun(label,enabled=true){$("runBtn").textContent=label;$("runBtn").disabled=!enabled;$("runBtn").hidden=false;}
function setAlt(label){$("altBtn").hidden=!label;$("altBtn").textContent=label||"";}
function setWhere(text){$("where").textContent=text;}

/* Every screen goes through here, so the old canvas always stops. */
function show(name,html,mode){
 if(game)game.stop();
 game=null;screen=name;clearTimeout(revealTimer);
 $("panel").className=`panel ${name}`;$("panel").innerHTML=html;
 $("helpBtn").textContent=name==="question"?"Hint":"Help";setAlt("");
 const canvas=$("game");
 if(canvas){
  const built=name==="intro"?0:name==="question"||name==="milestone"?index:TOTAL;
  game=new Game(canvas,built);game.calm=REDUCED;if(mode)game.setMode(mode);
 }
 updateMusic();
}
const canvasHtml=label=>`<canvas id="game" role="img" aria-label="${label}"></canvas>`;

/* ---------- Time limit ---------- */
const minutesUsed=()=>(Date.now()-startedAt)/60000;
function startClock(){startedAt=Date.now();warned=false;clearInterval(clockTimer);clockTimer=setInterval(checkClock,250);checkClock();}
function checkClock(){
 const used=minutesUsed();
 if(["question","milestone","confirm"].includes(screen)){
  const left=(ANSWER_MINUTES-used)*60; // seconds, not shown on screen
  if(left<=120&&!warned){warned=true;say("2 minutes left.");}
  if(left<=0){if(!$("overlay").hidden)closeHelp();showReport("Time’s up. Your answers have been submitted.");}
  return;
 }
 if(used<TOTAL_MINUTES)return;
 // The full time is over: close the game, but leave the results on screen until End is pressed.
 clearInterval(clockTimer);
 if(!$("overlay").hidden)closeHelp();
 if(screen==="report"){setAlt("");setRun("End");}
 else if(screen==="play"){if(game.mode==="play"){game.stop();game.time=0;game.setMode("over");onGame(game);}else if(game.mode!=="over")showEnd();}
}

/* ---------- Sound ---------- */
let audio=null;
function updateMusic(){
 const player=$("bgm"),on=sound&&["question","milestone","confirm","play"].includes(screen);
 if(!on){player.pause();return;}
 player.volume=.16;const p=player.play();if(p&&p.catch)p.catch(()=>{});
}
function setSound(on){
 sound=on;$("soundBtn").textContent=`Sound: ${on?"On":"Off"}`;$("soundBtn").setAttribute("aria-pressed",on);updateMusic();
}
function notes(list,length=.11,volume=.07){
 if(!sound)return;
 try{
  audio=audio||new AudioContext();if(audio.state==="suspended")audio.resume();
  list.forEach((hz,i)=>{
   const t=audio.currentTime+i*length*.8,o=audio.createOscillator(),g=audio.createGain();
   o.type="triangle";o.frequency.value=hz;g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+length);
   o.connect(g).connect(audio.destination);o.start(t);o.stop(t+length);
  });
 }catch(e){/* the assessment works without sound effects */}
}

/* ---------- Start ---------- */
function shuffle(arr,seed){const a=arr.slice();let x=(seed>>>0)||123456789;for(let i=a.length-1;i>0;i--){x=(1664525*x+1013904223)>>>0;const j=x%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}

function showIntro(){
 setWhere("");
 show("intro",`<div class="copy"><h1>End of Skill assessment</h1>
  <p>Welcome back! Now that you have explored the world of Coding, it’s time for the final challenge. Read each question carefully, trust your knowledge, and give it your best.</p>
  <p class="deal">Each answer you lock in adds a piece to this brick breaker, whether it’s right or wrong. At the end, you get ${GAME_SECONDS} seconds to play it.</p>
  <dl class="facts"><div><dt>Questions</dt><dd>${TOTAL}</dd></div><div><dt>Time</dt><dd>${TOTAL_MINUTES} minutes</dd></div><div><dt>Game parts</dt><dd>${PARTS.length}</dd></div></dl></div>
  ${canvasHtml("Plan of a brick breaker game with no parts built yet")}`);
 say("Ready when you are.");setRun("Start assessment");
}

function start(){
 index=0;answers=Array(TOTAL).fill(null);
 order=QUESTIONS.map((q,i)=>{
  const ids=q.options.map((_,j)=>j);
  if(isTrueFalse(q))return ids;
  const mixed=shuffle(ids,(i+1)*997+q.question.length);
  // Never show an arrange question already solved (question 8 was in the original).
  if(isSequence(q)&&isCorrect(q,mixed))mixed.push(mixed.shift());
  return mixed;
 });
 setSound(true);showQuestion();startClock();
}

/* ---------- Questions ---------- */
const CODE=/("[^"]*"|'[^']*')|\b(import|from|def|if|elif|else|for|in|while|return|global|True|False|None|and|or|not)\b|\b(\d+)\b|\b([A-Za-z_]\w*)(?=\()/g;
function highlight(line){
 let out="",at=0;
 for(const m of line.matchAll(CODE)){
  out+=esc(line.slice(at,m.index))+`<span class="${m[1]?"str":m[2]?"key":m[3]?"num":"fn"}">${esc(m[0])}</span>`;at=m.index+m[0].length;
 }
 return out+esc(line.slice(at));
}
function codeHtml(code){
 return `<ol class="code">${code.split("\n").map(line=>{
  const indent=line.length-line.trimStart().length;
  return `<li><code style="--indent:${indent}ch">${highlight(line.trimStart())||" "}</code></li>`;
 }).join("")}</ol>`;
}
function partsHtml(done){
 return `<ol class="parts">${PARTS.map((p,i)=>{
  const have=Math.max(0,Math.min(PER_PART,done-i*PER_PART)),now=Math.floor(done/PER_PART)===i;
  return `<li class="${have===PER_PART?"done":now?"now":""}"${now?' aria-current="step"':""} aria-label="${p.part}, ${have} of ${PER_PART} pieces"><span>${p.part}</span><span class="pips" aria-hidden="true">${[0,1,2].map(n=>`<i class="${n<have?"on":""}"></i>`).join("")}</span></li>`;
 }).join("")}</ol>`;
}

function showQuestion(){
 const q=QUESTIONS[index],p=Math.floor(index/PER_PART),[scenario,...rest]=q.scenario.split(/\n\s*\n/);
 setWhere(`Question ${index+1} of ${TOTAL}`);
 show("question",`<section class="left" aria-label="Scenario"><p class="scenario">${esc(scenario)}</p>${codeHtml(rest.join("\n\n"))}</section>
  <section class="middle" aria-label="Question"><h1 class="ask">${esc(q.question)}</h1>
   <div class="reading" id="reading"><div>Read the question and look at the code first.</div><div class="reading-track"><i id="readingFill"></i></div><button class="btn quiet" id="skipBtn">I’ve read it, show the answers</button></div>
   <div id="answerArea" style="display:contents"></div></section>
  <aside class="right" aria-label="Your game"><h2>Your game</h2>${canvasHtml(`Your game so far, ${index} of ${TOTAL} pieces built`)}${partsHtml(index)}</aside>`);
 game.popNewest();
 $("skipBtn").onclick=reveal;
 setRun("Lock it in",false);
 const last=index-1;
 if(index%PER_MILESTONE)say(index%PER_PART?`Added: ${PARTS[Math.floor(last/PER_PART)].pieces[last%PER_PART].toLowerCase()}.`:`${PARTS[p-1].part} finished.`,true);
 else say(`Now building: ${PARTS[p].part.toLowerCase()}.`);
 // Same reading time as the original: 5 seconds for a one-line question, 8 for a longer one.
 const heading=document.querySelector(".ask"),lines=Math.round(heading.offsetHeight/parseFloat(getComputedStyle(heading).lineHeight));
 const wait=lines>1?8000:5000;
 $("readingFill").style.animationDuration=`${wait}ms`;
 revealTimer=setTimeout(reveal,wait);
}

function reveal(){
 clearTimeout(revealTimer);
 if(screen!=="question"||!$("reading"))return;
 const q=QUESTIONS[index],area=$("answerArea");$("reading").remove();
 if(isSequence(q)){
  area.innerHTML=`<p class="instruction">Drag each step into place, or use the arrows.</p><ol class="answers reveal" id="steps">${order[index].map(id=>stepHtml(id,q.options[id])).join("")}</ol>`;
  $("steps").querySelectorAll(".step").forEach(enableStep);
  updateSteps();say("Put the steps in order, then press Lock it in.");
 }else{
  area.innerHTML=`<div class="answers reveal${isTrueFalse(q)?" truefalse":""}" role="radiogroup" aria-label="Answers">${order[index].map(id=>`<button class="option" role="radio" aria-checked="false" data-id="${id}"><span>${isTrueFalse(q)?(q.options[id]==="TRUE"?"True":"False"):esc(q.options[id])}</span></button>`).join("")}</div>`;
  area.querySelectorAll(".option").forEach(b=>b.onclick=()=>choose(b));
  say("Choose an answer.");
 }
}

function choose(btn){
 answers[index]=Number(btn.dataset.id);
 document.querySelectorAll(".option").forEach(b=>b.setAttribute("aria-checked",b===btn));
 setRun("Lock it in");say("Answer selected. Lock it in to add the next piece.",true);
}

/* ---------- Milestones ---------- */
const REWARDS=[
 {kind:"bricks",title:"Choose your bricks"},
 {kind:"ball",title:"Choose your ball"},
 {kind:"paddle",title:"Choose your paddle"}
];
function showMilestone(n){
 const reward=REWARDS[n-1],two=PARTS.slice(n*2-2,n*2).map(p=>p.part.toLowerCase());
 setWhere(`Milestone ${n} of 3`);
 show("milestone",`${canvasHtml(`Your game with ${index} of ${TOTAL} pieces built`)}
  <div class="copy"><div class="headline"><img src="img/milestone-${["one","two","three"][n-1]}.png" alt=""><div><h1>${n===3?"Fantastic!":"Well done!"}</h1><p>You’ve completed ${index} questions.</p></div></div>
  <p>${n===3?`The ${two.join(" and ")} are in, so your game is finished. Submit your answers, then play it.`:`Your game now has its ${two.join(" and ")}.`}</p>
  <fieldset class="looks"><legend>${reward.title}</legend>${LOOKS[reward.kind].map((l,i)=>`<label><input type="radio" name="look" value="${i}"${look[reward.kind]===i?" checked":""}><span class="swatch">${l.colors.map(c=>`<i style="background:${c}"></i>`).join("")}</span>${l.name}</label>`).join("")}</fieldset>
  ${n===2?`<label class="name">Player name<input id="playerName" type="text" maxlength="10" autocomplete="off" spellcheck="false" value="${esc(look.name)}"></label>`:""}</div>`,"demo");
 document.querySelectorAll('[name="look"]').forEach(r=>r.onchange=()=>{look[reward.kind]=Number(r.value);game.draw();});
 if($("playerName"))$("playerName").oninput=e=>{look.name=e.target.value.trim()||"Player 1";game.draw();};
 notes([523,659,784,1047],.16);
 say(`Milestone ${n} of 3 reached.`,true);setRun("Continue");
}

/* ---------- Submit and results ---------- */
function showConfirm(){
 setWhere("Final submission");
 show("confirm",`${canvasHtml("Your finished brick breaker game")}<div class="copy"><h1>Ready to submit?</h1><p>You have answered all ${TOTAL} questions. Once submitted, your answers are locked and cannot be changed.</p><p>Your results come next, and then you can play your game for ${GAME_SECONDS} seconds.</p></div>`,"demo");
 say("All answers saved.",true);setRun("Submit answers");
}

function isCorrect(q,a){return isSequence(q)?Array.isArray(a)&&a.map(n=>q.options[n]).join("\n")===q.answer:q.options[a]===q.answer;}
function score(){
 const levels=Object.fromEntries(Object.keys(POINTS).map(k=>[k,{p:0,max:0}])),parts=PARTS.map(()=>({p:0,max:0}));
 let points=0,correct=0;
 QUESTIONS.forEach((q,i)=>{
  const p=POINTS[q.thinking],level=levels[q.thinking],part=parts[Math.floor(i/PER_PART)];
  level.max+=p;part.max+=p;
  if(isCorrect(q,answers[i])){points+=p;correct++;level.p+=p;part.p+=p;}
 });
 const pct=Math.round(points/1.2*10)/10;
 return {points,correct,levels,parts,pct,badge:pct>80?"Gold":pct>=40?"Silver":"Bronze"};
}
function showReport(message="Assessment completed."){
 const r=score(),earned=r.parts.filter(v=>v.p===v.max).length;
 const row=(label,v,extra="")=>`<div class="row"><span>${label}</span><div class="meter"><i style="width:${v.p/v.max*100}%"></i></div><b>${v.p}/${v.max}</b>${extra}</div>`;
 const skill=(v,i)=>v.p===v.max?`<span class="skill on"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L10 15.1l-5.6 3.1 1.2-6.3L1 7.6l6.3-.8z"/></svg>${PARTS[i].skill}</span>`:`<span class="skill" aria-label="${PARTS[i].skill}, not earned">${PARTS[i].skill}</span>`;
 setWhere("Your result");
 show("report",`<section class="award"><img src="img/badge-${r.badge.toLowerCase()}.png" alt=""><h1>${r.badge} badge</h1><div class="pct">${r.pct.toFixed(1)}%</div><p>Coder rank: <b>${RANKS[r.badge]}</b></p>
  <dl><div><dt>Rank points</dt><dd>${r.points}/120</dd></div><div><dt>Correct</dt><dd>${r.correct}/${TOTAL}</dd></div></dl></section>
  <div class="detail"><section><h2>Results by thinking level</h2>${Object.entries(r.levels).map(([k,v])=>row(k,v)).join("")}</section>
  <section class="by-part"><h2>Results by scenario</h2><p>${earned} of ${PARTS.length} skill badges earned. You earn one by getting all 3 questions right.</p>${r.parts.map((v,i)=>row(`${PARTS[i].topic}<small>ILM ${i+1}</small>`,v,skill(v,i))).join("")}</section></div>
  <aside class="ready"><h2>Your game is ready</h2>${canvasHtml("Your finished brick breaker game, playing a demo")}</aside>`,"demo");
 say(message,true);setAlt("End");setRun("Play your game");
}

/* ---------- Playing the game ---------- */
function showPlay(){
 setWhere("Your game");
 show("play",`${canvasHtml("Brick breaker game. Move the paddle with the mouse or the left and right arrow keys.")}
  <div class="copy"><h1>Break the bricks</h1><p>Move the paddle with your mouse, your finger, or the left and right arrow keys. You have one ${GAME_SECONDS}-second round. This is just for fun and doesn’t change your result.</p>
  <h2>The code behind your game</h2><dl class="how">${PARTS.map(p=>`<div><dt>${esc(p.code)}</dt><dd>${p.does}</dd></div>`).join("")}</dl></div>`);
 game.onChange=onGame;
 const aim=e=>{if(screen!=="play"||!game)return;const box=game.canvas.getBoundingClientRect();game.target=(e.clientX-box.left)/box.width*FIELD.w;};
 $("panel").onpointermove=$("panel").onpointerdown=aim;
 say("Press Start game when you’re ready.");setRun("Start game");
}
function startGame(){
 game.reset();game.keys={};game.target=null;game.setMode("play");
 if(document.activeElement)document.activeElement.blur();
 notes([523,784]);say("Keep the ball up!");$("runBtn").hidden=true;
}
function onGame(g,event){
 if(event==="brick")notes([660+g.score%8*55],.07,.05);
 else if(event==="paddle")notes([330],.06,.05);
 else if(event==="miss")notes([220,165],.12,.05);
 else{notes([784,659,523],.16);say(`Time’s up. Score: ${g.score}.`,true);setRun("End");}
}

function showEnd(){
 clearInterval(clockTimer);setWhere("");
 show("end",`<div class="copy"><h1>Thank you!</h1><p>You have completed the End of Skill assessment.</p></div>`);
 say("Session ended.");$("runBtn").hidden=true;$("helpBtn").disabled=true;$("soundBtn").disabled=true;
}

/* ---------- Moving forward ---------- */
function next(){
 if($("runBtn").disabled||$("runBtn").hidden)return;
 if(screen==="intro")start();
 else if(screen==="question"){
  if(answers[index]===null)return;
  index++;
  if(index%PER_MILESTONE===0)showMilestone(index/PER_MILESTONE);else{notes(index%PER_PART?[587,784]:[587,784,988]);showQuestion();}
 }
 else if(screen==="milestone"){if(index>=TOTAL)showConfirm();else showQuestion();}
 else if(screen==="confirm")showReport();
 else if(screen==="report"){if(minutesUsed()<TOTAL_MINUTES)showPlay();else showEnd();}
 else if(screen==="play"){if(game.mode==="over")showEnd();else startGame();} // one round only
}

/* ---------- Help ---------- */
let opener=null;
function openHelp(){
 const hint=screen==="question";
 if(screen==="play"&&game.mode==="play"){game.stop();}
 $("dialogTitle").textContent=hint?"Hint":"How it works";
 $("dialogText").textContent=hint?QUESTIONS[index].hint:screen==="play"?"Bounce the ball off your paddle to break the bricks. If you miss it, a new ball launches in a random direction.":`Choose your answer to each question, then press Lock it in to save it and move on. Every answer adds a piece to your game. You’ll reach a milestone every 6 questions, and see your results at the end. You have ${ANSWER_MINUTES} minutes to answer, and then your answers are submitted for you.`;
 opener=document.activeElement;$("overlay").hidden=false;$("closeDialog").focus();
}
function closeHelp(){
 $("overlay").hidden=true;if(opener&&opener.isConnected)opener.focus();opener=null;
 if(screen==="play"&&game.mode==="play"){if(document.activeElement)document.activeElement.blur();game.run();}
}
$("runBtn").onclick=next;
$("altBtn").onclick=showEnd; // only shown with the results
$("helpBtn").onclick=openHelp;
$("soundBtn").onclick=()=>setSound(!sound);
$("closeDialog").onclick=closeHelp;
$("overlay").onclick=e=>{if(e.target===$("overlay"))closeHelp();};

const STEER={ArrowLeft:"left",ArrowRight:"right",a:"left",d:"right",A:"left",D:"right"};
addEventListener("keydown",e=>{
 if(!$("overlay").hidden){
  if(e.key==="Escape")closeHelp();
  if(e.key==="Tab")e.preventDefault(); // the dialog has a single button
  return;
 }
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(screen==="play"&&STEER[e.key]){game.keys[STEER[e.key]]=true;e.preventDefault();return;}
 const options=[...document.querySelectorAll(".option")];
 if(/^[1-9]$/.test(e.key)&&options[e.key-1]){options[e.key-1].focus();choose(options[e.key-1]);return;}
 if(e.key!=="Enter")return;
 if(e.repeat){e.preventDefault();return;}
 const button=e.target.closest&&e.target.closest("button");
 // Enter presses the focused button, except on an already chosen answer, where it moves on.
 if(!button||button.getAttribute("aria-checked")==="true"){
  e.preventDefault();
  next();
 }
});
addEventListener("keyup",e=>{if(game&&STEER[e.key])game.keys[STEER[e.key]]=false;});
addEventListener("blur",()=>{if(game)game.keys={};});

fit();showIntro();
