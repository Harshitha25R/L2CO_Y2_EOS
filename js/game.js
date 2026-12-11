/* The brick breaker. One Game draws on one canvas, in three modes:
   "still" (beside a question), "demo" (milestones, plays itself) and "play" (the real game).
   `built` is how many of the 18 pieces exist: 3 pieces for each of the 6 parts. */
const FIELD={w:600,h:660};
const GAME_SECONDS=30;
const LOOKS={
 bricks:[{name:"Classic",colors:["#F0776B","#6FB1F2","#8CCB5E"]},{name:"Sunset",colors:["#F58A4B","#F2668B","#FAC775"]},{name:"Ocean",colors:["#4FC3B5","#5B9DF5","#B7A6F5"]}],
 ball:[{name:"White",colors:["#E6F1FB"]},{name:"Gold",colors:["#FAC775"]},{name:"Green",colors:["#A6DE72"]}],
 paddle:[{name:"Amber",colors:["#FAC775"]},{name:"Coral",colors:["#F0776B"]},{name:"Sky",colors:["#6FB1F2"]}]
};
const look={bricks:0,ball:0,paddle:0,name:"Player 1"}; // the student's choices, shared by every canvas

const LAUNCH_ANGLES=[-50,-26,4,26,50]; // the five directions random.randint(1, 5) picks from
const BALL_R=12,PADDLE={y:606,w:132,h:20},ROWS=3,COLS=8,BRICK_W=64.5,BRICK_H=26;
const brickAt=(row,col)=>({x:14+col*(BRICK_W+8),y:92+row*(BRICK_H+9)});

class Game{
 constructor(canvas,built,mode="still",onChange=()=>{}){
  this.canvas=canvas;this.ctx=canvas.getContext("2d");this.built=built;this.onChange=onChange;
  this.keys={};this.target=null;this.pop=1;this.frame=0;this.last=0;this.calm=false;
  this.reset();this.resize();this.setMode(mode);
 }
 reset(){
  this.score=0;this.time=GAME_SECONDS;this.paddle=FIELD.w/2;this.bricks=Array(ROWS*COLS).fill(true);this.serve();
 }
 resize(){
  const box=this.canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
  const w=Math.max(1,Math.round(box.width*dpr));
  this.canvas.width=w;this.canvas.height=Math.round(w*FIELD.h/FIELD.w);
  this.draw();
 }
 setMode(mode){
  this.mode=mode;
  if(mode==="still"||mode==="over"||(this.calm&&mode==="demo")){this.stop();this.draw();}else this.run();
 }
 run(){if(!this.frame){this.last=performance.now();this.frame=requestAnimationFrame(t=>this.tick(t));}}
 stop(){cancelAnimationFrame(this.frame);this.frame=0;}
 tick(now){
  if(!this.canvas.isConnected){this.frame=0;return;}
  const dt=Math.min(.033,(now-this.last)/1000);this.last=now;
  if(this.pop<1)this.pop=Math.min(1,this.pop+dt/.55);
  if(this.mode==="demo"||this.mode==="play")this.update(dt);
  this.draw();
  const moving=this.mode==="demo"||this.mode==="play"||this.pop<1;
  this.frame=moving?requestAnimationFrame(t=>this.tick(t)):0;
 }
 /* Drops the newest piece into place. */
 popNewest(){if(this.built>0&&!this.calm){this.pop=0;this.run();}}

 /* ---------- Rules ---------- */
 serve(){this.serving=.9;this.pick=1+Math.floor(Math.random()*5);this.vx=this.vy=0;this.speed=500;this.placeBall();}
 placeBall(){this.x=this.paddle;this.y=PADDLE.y-BALL_R-4;}
 movePaddle(x){const half=PADDLE.w/2;if(x<half)x=half;else if(x>FIELD.w-half)x=FIELD.w-half;this.paddle=x;}
 update(dt){
  const hasBall=this.built>=9,full=this.built>=18,play=this.mode==="play";
  if(play){
   const dir=(this.keys.right?1:0)-(this.keys.left?1:0);
   if(dir){this.target=null;this.movePaddle(this.paddle+dir*760*dt);}
   else if(this.target!==null)this.movePaddle(this.target);
   this.time-=dt;
   if(this.time<=0){this.time=0;this.mode="over";this.onChange(this);return;}
  }else if(full){
   this.time-=dt;if(this.time<=0)this.reset();
  }
  if(!play&&full&&!this.serving){
   // The demo follows the ball, a little off centre so the bounces vary.
   const want=this.x+Math.sin(performance.now()/700)*38,step=620*dt;
   this.movePaddle(this.paddle+Math.max(-step,Math.min(step,want-this.paddle)));
  }
  if(this.serving>0){
   this.placeBall();this.serving-=dt;
   if(this.serving<=0){
    this.serving=0;
    if(!hasBall){this.serve();return;}
    const a=LAUNCH_ANGLES[this.pick-1]*Math.PI/180;this.vx=Math.sin(a)*this.speed;this.vy=-Math.cos(a)*this.speed;
   }
   return;
  }
  const steps=Math.ceil(this.speed*dt/5);
  for(let i=0;i<steps;i++)if(this.moveBall(dt/steps,full))break;
 }
 moveBall(dt,full){
  this.x+=this.vx*dt;this.y+=this.vy*dt;
  if(this.x<BALL_R){this.x=BALL_R;this.vx=Math.abs(this.vx);}
  if(this.x>FIELD.w-BALL_R){this.x=FIELD.w-BALL_R;this.vx=-Math.abs(this.vx);}
  if(this.y<74+BALL_R){this.y=74+BALL_R;this.vy=Math.abs(this.vy);}
  for(let i=0;i<this.bricks.length;i++){
   if(!this.bricks[i])continue;
   const b=brickAt(Math.floor(i/COLS),i%COLS);
   const nx=Math.max(b.x,Math.min(this.x,b.x+BRICK_W)),ny=Math.max(b.y,Math.min(this.y,b.y+BRICK_H));
   const dx=this.x-nx,dy=this.y-ny;
   if(dx*dx+dy*dy>=BALL_R*BALL_R)continue;
   if(Math.abs(dx)>Math.abs(dy))this.vx=Math.sign(dx)*Math.abs(this.vx);
   else this.vy=(dy?Math.sign(dy):-Math.sign(this.vy))*Math.abs(this.vy);
   if(full){
    this.bricks[i]=false;
    this.score++;
    if(this.mode==="play"){this.faster();this.onChange(this,"brick");}
    if(!this.bricks.some(Boolean)){this.bricks.fill(true);this.serve();return true;}
   }
   break;
  }
  if(!full){if(this.y>PADDLE.y-BALL_R){this.y=PADDLE.y-BALL_R;this.vy=-Math.abs(this.vy);}return false;}
  const half=PADDLE.w/2+BALL_R*.6;
  if(this.vy>0&&this.y+BALL_R>=PADDLE.y&&this.y<PADDLE.y+PADDLE.h&&Math.abs(this.x-this.paddle)<half){
   const a=(this.x-this.paddle)/half*58*Math.PI/180;
   this.vx=Math.sin(a)*this.speed;this.vy=-Math.cos(a)*this.speed;this.y=PADDLE.y-BALL_R;
   if(this.mode==="play")this.onChange(this,"paddle");
  }
  if(this.y>FIELD.h+BALL_R){this.serve();if(this.mode==="play")this.onChange(this,"miss");return true;}
  return false;
 }
 faster(){const next=Math.min(740,this.speed+7),k=next/this.speed;this.speed=next;this.vx*=k;this.vy*=k;}

 /* ---------- Drawing ---------- */
 piece(n,paint){
  if(this.built<n)return;
  const c=this.ctx;
  if(n!==this.built||this.pop>=1){paint();return;}
  const e=1-Math.pow(1-this.pop,3);
  c.save();c.globalAlpha=e;c.translate(0,-46*(1-e));paint();c.restore();
 }
 plan(x,y,w,h,label,current){
  const c=this.ctx;c.save();c.setLineDash([8,7]);c.lineWidth=2.5;c.strokeStyle=current?"#FAC775":"#3F7FC0";
  c.beginPath();c.roundRect(x,y,w,h,6);c.stroke();
  if(label)this.text(label,x+w/2,y+h/2,current?"#FAC775":"#85B7EB","center",24);
  c.restore();
 }
 text(s,x,y,color,align="left",size=26,max){
  const c=this.ctx;c.fillStyle=color;c.textAlign=align;c.textBaseline="middle";
  c.font=`600 ${size}px "Segoe UI","Trebuchet MS",Arial,sans-serif`;c.fillText(s,x,y+1,max);
 }
 draw(){
  const c=this.ctx,b=this.built,k=this.canvas.width/FIELD.w,active=Math.floor(b/3);
  const stage=p=>Math.max(0,Math.min(3,b-p*3)),still=this.mode==="still"||this.calm&&this.mode==="demo";
  c.setTransform(k,0,0,k,0,0);c.fillStyle="#021B36";c.fillRect(0,0,FIELD.w,FIELD.h);
  if(b<18){
   c.strokeStyle="rgba(133,183,235,.1)";c.lineWidth=1;c.beginPath();
   for(let x=30;x<FIELD.w;x+=30){c.moveTo(x,0);c.lineTo(x,FIELD.h);}
   for(let y=30;y<FIELD.h;y+=30){c.moveTo(0,y);c.lineTo(FIELD.w,y);}
   c.stroke();
  }
  // Part 2: coloured bricks, one row for each piece
  const colors=LOOKS.bricks[look.bricks].colors;
  for(let r=0;r<ROWS;r++){
   if(b<4+r){const p=brickAt(r,0);this.plan(p.x,p.y,FIELD.w-28,BRICK_H,r===1&&stage(1)===0?"bricks":"",active===1);continue;}
   this.piece(4+r,()=>{for(let i=0;i<COLS;i++)if(this.bricks[r*COLS+i]){const p=brickAt(r,i);c.fillStyle=colors[r];c.beginPath();c.roundRect(p.x,p.y,BRICK_W,BRICK_H,5);c.fill();}});
  }
  // Part 4: player name
  if(b<10)this.plan(14,14,190,52,"name",active===3);
  this.piece(10,()=>{c.fillStyle="#0C447C";c.beginPath();c.roundRect(14,14,190,52,6);c.fill();});
  this.piece(11,()=>this.text(look.name,28,40,"#E6F1FB","left",26,b>=12?150:162));
  if(b>=12&&this.mode!=="play"&&this.mode!=="over")this.piece(12,()=>{c.font='600 26px "Segoe UI","Trebuchet MS",Arial,sans-serif';c.fillStyle="#FAC775";c.fillRect(32+Math.min(150,c.measureText(look.name).width),26,3,28);});
  // Part 5: scoreboard
  if(b<13)this.plan(214,14,372,52,"scoreboard",active===4);
  this.piece(13,()=>{c.fillStyle="#0C447C";c.beginPath();c.roundRect(214,14,372,52,6);c.fill();});
  this.piece(14,()=>this.text(`Score ${this.score}`,232,40,"#E6F1FB"));
  this.piece(15,()=>this.text(`Time ${Math.ceil(this.time)}`,568,40,this.mode==="play"&&this.time<=10?"#FAC775":"#E6F1FB","right"));
  // Part 6: paddle
  const px=this.paddle-PADDLE.w/2,third=PADDLE.w/3;
  if(b<18){if(b<16)this.plan(px,PADDLE.y,PADDLE.w,PADDLE.h+4,"",active===5);if(b<16)this.text("paddle",this.paddle,PADDLE.y+38,active===5?"#FAC775":"#85B7EB","center",24);}
  c.fillStyle=LOOKS.paddle[look.paddle].colors[0];
  const paddleFill=c.fillStyle,bit=(x,w,r)=>{c.fillStyle=paddleFill;c.beginPath();c.roundRect(x,PADDLE.y,w,PADDLE.h,r);c.fill();};
  if(b>=18&&this.pop>=1)bit(px,PADDLE.w,8);
  else{this.piece(16,()=>bit(px,third-3,[8,0,0,8]));this.piece(17,()=>bit(px+third,third-3,0));this.piece(18,()=>bit(px+third*2,third,[0,8,8,0]));}
  // Part 1: random launch
  const sx=still?FIELD.w/2:this.x,sy=still?PADDLE.y-BALL_R-4:this.y;
  if(b<3&&stage(0)===0){c.save();c.setLineDash([8,7]);c.lineWidth=2.5;c.strokeStyle="#FAC775";c.beginPath();c.moveTo(sx-150,sy-60);c.quadraticCurveTo(sx,sy-260,sx+150,sy-60);c.stroke();c.restore();this.text("launch",sx,sy-120,"#FAC775","center",24);}
  if(still||this.serving>0){
   this.piece(1,()=>{c.strokeStyle="#85B7EB";c.lineWidth=3;c.beginPath();c.arc(sx,sy,24,0,7);c.stroke();});
   LAUNCH_ANGLES.forEach((deg,i)=>{
    const on=!still&&this.pick===i+1,color=on?"#FAC775":"#85B7EB";
    const a=deg*Math.PI/180,ux=Math.sin(a),uy=-Math.cos(a),from=36,to=118;
    this.piece(2,()=>{
     c.strokeStyle=c.fillStyle=color;c.lineWidth=on?5:3;
     c.beginPath();c.moveTo(sx+ux*from,sy+uy*from);c.lineTo(sx+ux*to,sy+uy*to);c.stroke();
     c.beginPath();c.moveTo(sx+ux*(to+14),sy+uy*(to+14));c.lineTo(sx+ux*to-uy*8,sy+uy*to+ux*8);c.lineTo(sx+ux*to+uy*8,sy+uy*to-ux*8);c.fill();
    });
    this.piece(3,()=>this.text(String(i+1),sx+ux*(to+34),sy+uy*(to+34),color,"center",on?32:26));
   });
  }
  // Part 3: ball
  const ball=LOOKS.ball[look.ball].colors[0];
  if(b<7){c.save();c.setLineDash([5,5]);c.lineWidth=2.5;c.strokeStyle=active===2?"#FAC775":"#3F7FC0";c.beginPath();c.arc(sx,sy,BALL_R,0,7);c.stroke();if(active===2)this.text("ball",sx+46,sy,"#FAC775","left",24);c.restore();}
  if(b===7)this.piece(7,()=>{c.strokeStyle=ball;c.lineWidth=3.5;c.beginPath();c.arc(sx,sy,BALL_R-1.5,0,7);c.stroke();});
  this.piece(8,()=>{c.fillStyle=ball;c.beginPath();c.arc(sx,sy,BALL_R,0,7);c.fill();});
  this.piece(9,()=>{c.fillStyle="#fff";c.beginPath();c.arc(sx-4,sy-4,3.6,0,7);c.fill();});
  if(this.mode==="over"){c.fillStyle="rgba(2,27,54,.82)";c.fillRect(0,76,FIELD.w,FIELD.h-76);this.text("Time’s up",300,308,"#FAC775","center",52);this.text(`You broke ${this.score} brick${this.score===1?"":"s"}`,300,366,"#E6F1FB","center",34);}
 }
}
