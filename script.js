const canvas=document.getElementById("game"); // メインのゲーム画面(canvas)を取得
const ctx=canvas.getContext("2d"); // 2D描画を使えるようにする

const nextCanvas=document.getElementById("next"); // NEXT表示用canvas取得
const nextCtx=nextCanvas.getContext("2d"); // NEXT描画用コンテキスト

const holdCanvas=document.getElementById("hold"); // HOLD表示用canvas取得
const holdCtx=holdCanvas.getContext("2d"); // HOLD描画用コンテキスト

// 🔊 音

const bgm = new Audio("maou_bgm_8bit28.mp3"); // BGM読み込み
bgm.loop = true; // ループ再生
bgm.volume = 0.3; // 音量


const moveSound = new Audio("ペタッ.mp3"); // 回転したときの音
moveSound.volume = 0.1; // 音量（0〜1）

const clearSound = new Audio("巨大ロボットが倒れる.mp3"); // ライン消去音
clearSound.volume = 0.1; // 音量

const gameOverSound = new Audio("うわあーーーっ！.mp3"); // ゲームオーバー音
gameOverSound.volume = 0.1; // 音量

const levelUpSound = new Audio("レベルアップ.mp3"); // レベルアップ音
levelUpSound.volume = 0.1; // 音量

function playSound(sound){ // 音を再生する関数
  sound.currentTime = 0; // 再生位置を最初に戻す（連続再生用）
  sound.play(); // 音を鳴らす
}

const ROWS=20; // 縦のマス数
const COLS=12; // 横のマス数
const SIZE=16; // 1マスの大きさ(px)

const BASE_SPEED = 700; // 初期の落下スピード

let board=[]; // フィールド（ブロックの配置を保存）
let piece; // 現在操作中のブロック
let nextPiece; // 次に出るブロック
let holdPiece=null; // HOLD中のブロック
let holdUsed=false; // HOLDを使ったかどうか

let bag=[]; // 7種ブロックのシャッフル用

let x=4; // 現在ブロックのX位置
let y=0; // 現在ブロックのY位置

let score=0; // スコア
let level=1; // レベル
let prevLevel=1; // 前のレベル（変化検知用）

let speed=BASE_SPEED; // 現在のスピード
let loop; // setInterval用（落下ループ）

const COLORS=[ // 各ブロックの色
"#a8d8ea","#fff2a8","#d6b4fc",
"#a8c8ff","#ffd6a5","#b8f2c2","#ffb3c1"
];

const SHAPES=[ // 各ブロックの形（1がブロック）
[[1,1,1,1]],
[[1,1],[1,1]],
[[0,1,0],[1,1,1]],
[[1,0,0],[1,1,1]],
[[0,0,1],[1,1,1]],
[[1,1,0],[0,1,1]],
[[0,1,1],[1,1,0]]
];

function init(){ // ゲーム初期化

board=[]; // 盤面リセット

for(let r=0;r<ROWS;r++){
board[r]=new Array(COLS).fill(0); // 横COLS分の空配列を作る
}

score=0; // スコア初期化
level=1; // レベル初期化
prevLevel=1; // 前レベル初期化
speed=BASE_SPEED; // スピード初期化

document.getElementById("score").innerText=score; // スコア表示更新
document.getElementById("level").innerText=level; // レベル表示更新

nextPiece=randomPiece(); // 次のブロックを作る
newPiece(); // 最初のブロックを出す

}

function randomPiece(){ // ランダムブロック生成

if(bag.length===0){ // bagが空なら
bag=[0,1,2,3,4,5,6]; // 7種類を入れる
bag.sort(()=>Math.random()-0.5); // シャッフル
}

let i=bag.pop(); // 1つ取り出す

return{
shape:JSON.parse(JSON.stringify(SHAPES[i])), // 形をコピー
color:COLORS[i] // 色を設定
};

}

function newPiece(){ // 新しいブロック生成

piece=nextPiece; // 現在ブロックにする
nextPiece=randomPiece(); // 次のブロック更新

x=4; // 初期位置
y=0;

holdUsed=false; // HOLDリセット

drawNext(); // NEXT表示更新

if(collide(0,0)){ // 置けないなら
playSound(gameOverSound); // ゲームオーバー音
setTimeout(()=>{
alert("Game Over"); // 表示
init(); // リセット
},300);
}

}

function draw(){ // 全体描画

ctx.clearRect(0,0,canvas.width,canvas.height); // 画面クリア

drawBoard(); // 固定ブロック描画
drawGhost(); // ゴースト描画
drawPiece(); // 現在ブロック描画

}

function drawBoard(){ // 盤面のブロックを描画

for(let r=0;r<ROWS;r++){ // 行ループ
for(let c=0;c<COLS;c++){ // 列ループ

if(board[r][c]){ // ブロックがあるなら
ctx.fillStyle=board[r][c]; // 色設定
ctx.fillRect(c*SIZE,r*SIZE,SIZE,SIZE); // 塗りつぶし
ctx.strokeRect(c*SIZE,r*SIZE,SIZE,SIZE); // 枠線
}

}
}

}

function drawPiece(){ // 操作中のブロック描画

ctx.fillStyle=piece.color; // 色設定

for(let r=0;r<piece.shape.length;r++){ // 行
for(let c=0;c<piece.shape[r].length;c++){ // 列

if(piece.shape[r][c]){ // 1なら描画
ctx.fillRect((x+c)*SIZE,(y+r)*SIZE,SIZE,SIZE);
ctx.strokeRect((x+c)*SIZE,(y+r)*SIZE,SIZE,SIZE);
}

}
}

}

function drawGhost(){ // 落下予測（ゴースト）

let gy=y; // 仮のY

while(!collide(0,gy-y+1)){ // 当たるまで下げる
gy++;
}

ctx.globalAlpha=0.3; // 半透明
ctx.fillStyle=piece.color;

for(let r=0;r<piece.shape.length;r++){
for(let c=0;c<piece.shape[r].length;c++){

if(piece.shape[r][c]){
ctx.fillRect((x+c)*SIZE,(gy+r)*SIZE,SIZE,SIZE); // ゴースト描画
}

}
}

ctx.globalAlpha=1; // 元に戻す

}

function drawNext(){ // NEXT表示

nextCtx.clearRect(0,0,64,64); // クリア

nextCtx.fillStyle=nextPiece.color;

for(let r=0;r<nextPiece.shape.length;r++){
for(let c=0;c<nextPiece.shape[r].length;c++){

if(nextPiece.shape[r][c]){
nextCtx.fillRect(c*16,r*16,16,16); // NEXT描画
}

}
}

}

function drawHold(){ // HOLD表示

holdCtx.clearRect(0,0,64,64); // クリア

if(!holdPiece)return; // 無ければ終了

holdCtx.fillStyle=holdPiece.color;

for(let r=0;r<holdPiece.shape.length;r++){
for(let c=0;c<holdPiece.shape[r].length;c++){

if(holdPiece.shape[r][c]){
holdCtx.fillRect(c*16,r*16,16,16); // HOLD描画
}

}
}

}

function hold(){ // HOLD処理

if(holdUsed)return; // すでに使ってたら無効

if(!holdPiece){ // 初回
holdPiece=piece; // 保存
newPiece(); // 次へ
}else{
let t=piece;
piece=holdPiece; // 入れ替え
holdPiece=t;
x=4;
y=0;
}

holdUsed=true; // 使用済み

drawHold(); // HOLD更新
draw(); // 再描画

}

function collide(dx,dy){ // 衝突判定

for(let r=0;r<piece.shape.length;r++){
for(let c=0;c<piece.shape[r].length;c++){

if(piece.shape[r][c]){

let nx=x+c+dx; // 次のX
let ny=y+r+dy; // 次のY

if(nx<0||nx>=COLS||ny>=ROWS)return true; // 壁 or 下
if(board[ny]&&board[ny][nx])return true; // ブロック衝突

}

}
}

return false; // 衝突なし

}

function merge(){ // 固定

for(let r=0;r<piece.shape.length;r++){
for(let c=0;c<piece.shape[r].length;c++){

if(piece.shape[r][c]){
board[y+r][x+c]=piece.color; // 盤面に書き込む
}

}
}

}

function clearLines(){ // ライン消去

let lines=[];

for(let r=ROWS-1;r>=0;r--){
if(board[r].every(v=>v)){ // 全部埋まってる
lines.push(r);
}
}

if(lines.length){

playSound(clearSound); // 消去音

let flash=0;

let effect=setInterval(()=>{

flash++;

ctx.fillStyle=flash%2?"white":"black"; // 点滅

for(let r of lines){
ctx.fillRect(0,r*SIZE,COLS*SIZE,SIZE);
}

if(flash>6){

clearInterval(effect);

for(let r of lines){
board.splice(r,1); // 行削除
board.unshift(new Array(COLS).fill(0)); // 上に追加
}

score+=lines.length*100; // スコア加算

document.getElementById("score").innerText=score;

updateSpeed(); // スピード更新

}

},40);

}

}

function updateSpeed(){ // スピードとレベル管理

let newLevel = Math.floor(score / 1400) + 1; // スコアからレベル計算

if(newLevel > prevLevel){
playSound(levelUpSound); // レベルアップ時に音
}

level = newLevel; // レベル更新
prevLevel = newLevel; // 前のレベル更新

document.getElementById("level").innerText = level; // 表示更新

let levelBase = BASE_SPEED - (level - 1) * 2; // レベルごとに少し速くする

let innerScore = score % 1400; // レベル内スコア

let step = Math.floor(innerScore / 100); // 100点ごとに段階

speed = levelBase - step * 40; // 最終スピード計算

if(speed < 100) speed = 100; // 最低速度制限

clearInterval(loop); // ループ止める
loop = setInterval(moveDown, speed); // 新しい速度で再スタート

}

function moveDown(){ // 下に1マス移動

if(!collide(0,1)){
y++; // 下に移動
}else{
merge(); // 固定
clearLines(); // ライン消去
newPiece(); // 新しいブロック
}

draw(); // 再描画

}

function moveLeft(){ // 左移動
if(!collide(-1,0)){
x--;
draw();
}
}

function moveRight(){ // 右移動
if(!collide(1,0)){
x++;
draw();
}
}

function rotatePiece(){ // 回転処理

let ns=
piece.shape[0].map((_,i)=>piece.shape.map(r=>r[i]).reverse()); // 回転計算

let old=piece.shape; // 元を保存

piece.shape=ns;

const kicks=[0,-1,1,-2,2]; // 壁キック

for(let i of kicks){
if(!collide(i,0)){
x+=i;
playSound(moveSound); // 回転成功音
draw();
return;
}
}

piece.shape=old; // 無理なら戻す

}

function hardDrop(){ // 一気に落とす

while(!collide(0,1)){
y++; // 下に動かし続ける
}

moveDown(); // 最後に固定処理

}

function holdButton(el,action){ // 長押し処理

let interval;

el.addEventListener("touchstart",()=>{
action(); // 1回実行
interval=setInterval(action,120); // 長押し連続
});

el.addEventListener("touchend",()=>{
clearInterval(interval); // 止める
});

}

holdButton(document.getElementById("left"),moveLeft); // 左ボタン
holdButton(document.getElementById("right"),moveRight); // 右ボタン
holdButton(document.getElementById("down"),moveDown); // 下ボタン

// 👇 PCクリック対応
document.getElementById("left").onclick = moveLeft; // 左クリック
document.getElementById("right").onclick = moveRight; // 右クリック
document.getElementById("down").onclick = moveDown; // 下クリック

document.getElementById("rotate").onclick=rotatePiece; // 回転ボタン
document.getElementById("drop").onclick=hardDrop; // ドロップ
document.getElementById("holdBtn").onclick=hold; // HOLDボタン

document.addEventListener("keydown",(e)=>{ // キーボード操作

if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key)){
e.preventDefault(); // ページスクロール防止
}

// 🔧 デバッグ（スコア+100）
if(e.key==="q" || e.key==="Q"){
score += 100;
document.getElementById("score").innerText = score;
updateSpeed();
}

if(e.key==="ArrowLeft")moveLeft(); // ←
if(e.key==="ArrowRight")moveRight(); // →
if(e.key==="ArrowDown")moveDown(); // ↓
if(e.key==="ArrowUp")rotatePiece(); // ↑
if(e.key===" ")hardDrop(); // スペース
if(e.key==="c")hold(); // CでHOLD

});

let sx=0;
let sy=0;

canvas.addEventListener("touchstart",(e)=>{
sx=e.touches[0].clientX; // 開始X
sy=e.touches[0].clientY; // 開始Y
});

canvas.addEventListener("touchend",(e)=>{

let dx=e.changedTouches[0].clientX-sx; // 移動距離X
let dy=e.changedTouches[0].clientY-sy; // 移動距離Y

if(Math.abs(dx)>Math.abs(dy)){
if(dx>30)moveRight(); // 右スワイプ
if(dx<-30)moveLeft(); // 左スワイプ
}else{
if(dy>30)moveDown(); // 下スワイプ
if(dy<-30)rotatePiece(); // 上スワイプ
}

});

function start(){ // ゲーム開始

init(); // 初期化
draw(); // 初回描画
loop=setInterval(moveDown,speed); // 自動落下開始

}

start(); // 実行