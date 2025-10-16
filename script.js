// ===== ТЕТРИС v2 с рекордами =====
const menu = document.getElementById("menu");
const shop = document.getElementById("shop");
const records = document.getElementById("records");
const game = document.getElementById("game");

const playBtn = document.getElementById("playBtn");
const shopBtn = document.getElementById("shopBtn");
const shopBack = document.getElementById("shopBack");
const recordsBtn = document.getElementById("recordsBtn");
const recordsBack = document.getElementById("recordsBack");
const recordsList = document.getElementById("recordsList");
const globalExit = document.getElementById("globalExit");

const canvas = document.getElementById("tetris");
const ctx = canvas.getContext("2d");
const nextCanvas = document.getElementById("next");
const nextCtx = nextCanvas.getContext("2d");

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const linesEl = document.getElementById("lines");

const COLS = 10, ROWS = 20, BLOCK = 30;
canvas.width = COLS * BLOCK;
canvas.height = ROWS * BLOCK;

nextCanvas.width = 4 * BLOCK;
nextCanvas.height = 4 * BLOCK;

// Цвета
const COLORS = {
  0: '#000000',
  1: '#00f0f0',
  2: '#ffff00',
  3: '#a000f0',
  4: '#00b000',
  5: '#f00000',
  6: '#0000f0',
  7: '#ff9200'
};

// Фигуры
const SHAPES = {
  1: [[1,1,1,1]],
  2: [[1,1],[1,1]],
  3: [[0,1,0],[1,1,1]],
  4: [[0,1,1],[1,1,0]],
  5: [[1,1,0],[0,1,1]],
  6: [[1,0,0],[1,1,1]],
  7: [[0,0,1],[1,1,1]]
};

let board = createMatrix(ROWS, COLS);
let current = null, nextPiece = null;
let dropCounter = 0, dropInterval = 1000, lastTime = 0;
let score = 0, level = 1, totalLines = 0;
let running = false, paused = false;

function createMatrix(r,c){ return Array.from({length:r},()=>Array(c).fill(0)); }
function randInt(a,b){ return Math.floor(Math.random()*(b-a+1))+a; }

function drawBlock(x,y,colorIndex,ctx2=ctx){
  ctx2.fillStyle = COLORS[colorIndex];
  ctx2.fillRect(x*BLOCK, y*BLOCK, BLOCK, BLOCK);
  ctx2.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx2.strokeRect(x*BLOCK, y*BLOCK, BLOCK, BLOCK);
}

function draw(){
  ctx.fillStyle = '#000'; ctx.fillRect(0,0,canvas.width,canvas.height);
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++)
    if(board[r][c]) drawBlock(c,r,board[r][c]);
  if(current){
    const m=current.matrix;
    for(let y=0;y<m.length;y++) for(let x=0;x<m[y].length;x++)
      if(m[y][x]) drawBlock(current.x+x,current.y+y,m[y][x]);
  }
}

function createPiece(type){
  const shape=SHAPES[type].map(row=>row.slice());
  for(let r=0;r<shape.length;r++) for(let c=0;c<shape[r].length;c++)
    if(shape[r][c]) shape[r][c]=type;
  return {matrix:shape,type};
}

function collide(b,m,ox,oy){
  for(let y=0;y<m.length;y++) for(let x=0;x<m[y].length;x++)
    if(m[y][x]){
      const bx=ox+x, by=oy+y;
      if(bx<0||bx>=COLS||by>=ROWS) return true;
      if(by>=0 && b[by][bx]) return true;
    }
  return false;
}

function merge(b,m,ox,oy){
  for(let y=0;y<m.length;y++) for(let x=0;x<m[y].length;x++)
    if(m[y][x] && oy+y>=0) b[oy+y][ox+x]=m[y][x];
}

function spawnPiece(){
  if(!nextPiece) nextPiece=createPiece(randInt(1,7));
  current={...nextPiece,x:Math.floor((COLS-nextPiece.matrix[0].length)/2),y:0};
  nextPiece=createPiece(randInt(1,7));
  if(collide(board,current.matrix,current.x,current.y)){
    running=false;
    checkRecord(score);
    alert(`Игра окончена!\nСчёт: ${score}`);
    showMenu();
  }
  drawNext();
}

function drawNext(){
  nextCtx.fillStyle='#000'; nextCtx.fillRect(0,0,nextCanvas.width,nextCanvas.height);
  const m=nextPiece.matrix;
  const startX=(4-m[0].length)/2, startY=(4-m.length)/2;
  for(let y=0;y<m.length;y++) for(let x=0;x<m[y].length;x++)
    if(m[y][x]) drawBlock(startX+x,startY+y,m[y][x],nextCtx);
}

function sweep(){
  let lines=0;
  for(let y=ROWS-1;y>=0;y--){
    if(board[y].every(v=>v)){
      board.splice(y,1);
      board.unshift(Array(COLS).fill(0));
      lines++; y++;
    }
  }
  if(lines>0){
    const points=[0,100,300,500,800];
    score+=points[lines]*level;
    totalLines+=lines;
    const newLevel=Math.floor(totalLines/10)+1;
    if(newLevel!==level){
      level=newLevel;
      dropInterval=Math.max(100,1000-(level-1)*100);
    }
    updateHUD();
  }
}

function updateHUD(){
  scoreEl.textContent=score;
  levelEl.textContent=level;
  linesEl.textContent=totalLines;
}

function rotateMatrix(m){
  return m[0].map((_,i)=>m.map(row=>row[i]).reverse());
}
function tryRotate(){
  const rotated=rotateMatrix(current.matrix);
  const kicks=[0,-1,1];
  for(let k of kicks){
    const nx=current.x+k;
    if(!collide(board,rotated,nx,current.y)){
      current.matrix=rotated; current.x=nx; return;
    }
  }
}

function hardDrop(){
  while(!collide(board,current.matrix,current.x,current.y+1)) current.y++;
  merge(board,current.matrix,current.x,current.y);
  sweep(); spawnPiece();
}

function move(dir){
  const nx=current.x+dir;
  if(!collide(board,current.matrix,nx,current.y)) current.x=nx;
}

document.addEventListener('keydown',e=>{
  if(!running) return;
  if(e.key==="ArrowLeft") move(-1);
  else if(e.key==="ArrowRight") move(1);
  else if(e.key==="ArrowDown") if(!collide(board,current.matrix,current.x,current.y+1)) current.y++;
  else if(e.key==="ArrowUp") tryRotate();
  else if(e.code==="Space") hardDrop();
  else if(e.key.toLowerCase()==="p"){ paused=!paused; if(!paused) update(); }
  draw();
});

function update(time=0){
  if(!running||paused) return;
  const delta=time-lastTime; lastTime=time;
  dropCounter+=delta;
  if(dropCounter>dropInterval){
    if(!collide(board,current.matrix,current.x,current.y+1)) current.y++;
    else { merge(board,current.matrix,current.x,current.y); sweep(); spawnPiece(); }
    dropCounter=0;
  }
  draw();
  requestAnimationFrame(update);
}

// ---------- Рекорды ----------
function loadRecords(){
  return JSON.parse(localStorage.getItem("tetrisRecords")||"[]");
}
function saveRecords(records){
  localStorage.setItem("tetrisRecords",JSON.stringify(records.slice(0,5)));
}
function updateRecordsScreen(){
  const recs=loadRecords();
  if(recs.length===0){ recordsList.innerHTML="<i>Пока нет рекордов</i>"; return; }
  recordsList.innerHTML=recs.map((r,i)=>`${i+1}. ${r} очков`).join("<br>");
}
function checkRecord(newScore){
  const recs=loadRecords();
  const best=recs[0]||0;
  if(newScore>best){
    alert("🎉 Вы побили свой рекорд!");
  }
  recs.push(newScore);
  recs.sort((a,b)=>b-a);
  saveRecords(recs);
}

// ---------- UI ----------
playBtn.onclick=()=>startGame();
shopBtn.onclick=()=>{ menu.style.display="none"; shop.style.display="flex"; globalExit.style.display="block"; };
shopBack.onclick=()=>{ shop.style.display="none"; menu.style.display="flex"; };
recordsBtn.onclick=()=>{ updateRecordsScreen(); menu.style.display="none"; records.style.display="flex"; globalExit.style.display="block"; };
recordsBack.onclick=()=>{ records.style.display="none"; menu.style.display="flex"; };
globalExit.onclick=()=>{
  if(running && !confirm("Вернуться в меню?")) return;
  showMenu();
};

function showMenu(){
  running=false; paused=false;
  game.style.display="none"; shop.style.display="none"; records.style.display="none";
  menu.style.display="flex";
  globalExit.style.display="block";
}

function startGame(){
  board=createMatrix(ROWS,COLS);
  score=0; level=1; totalLines=0;
  dropInterval=1000;
  updateHUD();
  nextPiece=createPiece(randInt(1,7));
  spawnPiece();
  menu.style.display="none";
  game.style.display="flex";
  globalExit.style.display="block";
  running=true; paused=false;
  lastTime=performance.now(); dropCounter=0;
  requestAnimationFrame(update);
}

showMenu();
