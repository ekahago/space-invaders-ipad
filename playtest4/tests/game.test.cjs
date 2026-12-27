const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');process.chdir(path.resolve(__dirname,'..'));
const nodes=new Map();
function node(id){if(!nodes.has(id))nodes.set(id,{value:'1',width:800,height:600,handlers:{},classList:{add(){},remove(){}},addEventListener(k,f){this.handlers[k]=f;},setAttribute(){},setPointerCapture(){},blur(){},getContext(){return new Proxy({},{get:(o,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}});}});return nodes.get(id);}
const weaponSlots=['cannon','triple','laser','missile','bomb'].map(weapon=>({
 dataset:{weapon}, handlers:{}, attributes:{}, ammo:{textContent:''}, disabled:false,
 classList:{toggle(name,active){this[name]=active;},add(name){this[name]=true;},remove(name){this[name]=false;}},
 addEventListener(name,fn){this.handlers[name]=fn;},setAttribute(name,value){this.attributes[name]=value;},
 querySelector(){return this.ammo;},blur(){}
}));
const document={getElementById:node,querySelectorAll:(selector)=>selector==='.weapon-slot'?weaponSlots:[],addEventListener(){}};
class Audio{constructor(){this.paused=true;}play(){this.paused=false;return Promise.resolve();}pause(){this.paused=true;}}
const audioParam={setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}};
class AudioContext { constructor(){this.state='suspended';this.currentTime=0;this.destination={};} resume(){this.state='running';return Promise.resolve();} createOscillator(){return {frequency:audioParam,connect(){},disconnect(){},start(){},stop(){}};} createGain(){return {gain:audioParam,connect(){},disconnect(){}};} }
let timerCount=0;
const context=vm.createContext({document,Audio,audioParam,localStorage:{getItem(){return '1200';},setItem(){}},window:{addEventListener(){},AudioContext},navigator:{audioSession:{}},setInterval(){timerCount++;return timerCount;},clearInterval(){timerCount--;},requestAnimationFrame(){},console,assert});
for(const file of ['audio.js','rendering.js','game.js']) vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
vm.runInContext(`
soundsEnabled=false;
Math.random=()=>.99;
restart();assert.equal(player.lives,3);assert.equal(wave,1);assert.equal(enemies.length,24);
assert.equal(new Set(enemies.map(e=>e.type)).size,3);
const armor=enemies.find(e=>e.type===1);
hitEnemy(armor);hitEnemy(armor);assert.equal(armor.hp,1);assert.ok(armor.alive);
hitEnemy(armor);assert.equal(armor.alive,false);assert.equal(score,200);
restart();const scout=enemies.find(e=>e.type===0), tank=enemies.find(e=>e.type===1);
const sx=scout.x,tx=tank.x;moveEnemies();assert.ok(scout.x-sx>tank.x-tx);
const raider=enemies.find(e=>e.type===2);raider.diveCooldown=0;moveEnemies();
assert.ok(raider.warning>0);assert.equal(raider.diving,false);
for(let i=0;i<46;i++)moveEnemies();assert.equal(raider.diving,true);
for(let i=0;i<200;i++)moveEnemies();
assert.equal(raider.diving,false);assert.ok(raider.diveCooldown>0);
restart();for(let i=0;i<8;i++)hitEnemy(enemies[i]);
assert.equal(pickups.map(p=>p.type).join(','),'double,bubble');
player.bullets=[];cooldown=0;fire();assert.equal(player.bullets.length,1);
collectPickup({type:'double'});assert.equal(doubleTime,12);
player.bullets=[];cooldown=0;fire();assert.equal(player.bullets.length,2);
startWave(2);assert.equal(doubleTime,12);doubleTime=STEP/2;update();assert.equal(doubleTime,0);
collectPickup({type:'double'});collectPickup({type:'bubble'});hitPlayer();
assert.equal(player.lives,3);assert.equal(bubbleTime,0);assert.ok(doubleTime>0);
invulnerable=0;hitPlayer();assert.equal(player.lives,2);assert.equal(doubleTime,0);
restart();collectPickup({type:'bubble'});bubbleTime=STEP/2;update();assert.equal(bubbleTime,0);
restart();startWave(4);survivalTime=STEP/2;update();assert.ok(intermission>0);assert.equal(enemies.length,0);
let ticks=0;while(intermission>0&&ticks++<180)update();assert.equal(wave,5);assert.ok(boss);
bossIntro=0;boss.fireTimer=0;moveBoss();assert.ok(boss.warning);assert.equal(enemyBullets.length,0);
const aimX=boss.warning.x, aimVx=boss.warning.vectors[0].vx, bx=boss.x;
let warnedTicks=0;while(boss.warning&&warnedTicks++<100){moveBoss();assert.equal(boss.x,bx);}
assert.ok(warnedTicks<100);assert.equal(enemyBullets.length,1);
assert.equal(enemyBullets[0].x,aimX);assert.equal(enemyBullets[0].vx,aimVx);
enemyBullets=[];boss.hp=boss.maxHp/2;boss.fireTimer=0;moveBoss();
assert.equal(boss.warning.vectors.length,5);assert.equal(enemyBullets.length,0);
for(let i=0;i<55;i++)moveBoss();assert.equal(enemyBullets.length,5);
boss.hp=1;hitBoss();assert.equal(boss,null);update();assert.ok(intermission>0);
restart();startWave(5);bossIntro=1;const hp=boss.hp;hitBoss();assert.equal(boss.hp,hp);
restart(true);const priorBest=bestScore;score=999999;recordScore();assert.equal(bestScore,priorBest);
assert.equal(wave,5);assert.equal(practiceMode,true);bossIntro=0;boss.hp=1;hitBoss();update();
assert.equal(state,'over');assert.equal(message.textContent,'Boss besegrad!');
restart();assert.equal(practiceMode,false);assert.equal(score,0);assert.equal(doubleTime,0);assert.equal(bubbleTime,0);
score=30000;recordScore();assert.equal(player.lives,4);recordScore();assert.equal(player.lives,4);
score=80000;recordScore();assert.equal(player.lives,5);score=130000;recordScore();assert.equal(player.lives,5);
player.lives=4;recordScore();assert.equal(player.lives,4);score=180000;recordScore();assert.equal(player.lives,5);
restart();assert.equal(nextExtraLifeScore,30000);
const down=(id,pointerId)=>document.getElementById(id).handlers.pointerdown({pointerId,pointerType:'touch',preventDefault(){}});
down('leftButton',1);down('fireButton',2);update();assert.equal(player.x,370);assert.equal(player.bullets.length,1);
document.getElementById('leftButton').handlers.pointercancel({pointerId:1});assert.equal(held('left'),false);assert.equal(held('fire'),true);
setState('paused');assert.equal(pointers.size,0);
collectPickup({type:'double'});const saved=doubleTime;gameLoop(0);gameLoop(1000);assert.equal(doubleTime,saved);
function simulate(hz){restart();keys.ArrowLeft=true;gameLoop(0);for(let i=1;i<=hz;i++)gameLoop(i*1000/hz);return player.x;}
assert.equal(simulate(60),75);assert.equal(simulate(120),75);
restart();collectPickup({type:'double'});collectPickup({type:'bubble'});drawScene(2000);
assert.equal(document.getElementById('powerValue').textContent,'DUBBEL');
assert.match(document.getElementById('buffValue').textContent,/DUBBEL 12s.*SKYDD 15s/);
restart(true);bossIntro=0;boss.fireTimer=0;moveBoss();drawScene(2001);
console.log('PASS: three enemy roles, armor, warned dives, alternating upgrades, expiry, shield/life interactions, survival to boss, both warned boss phases, practice completion and isolated record, extra lives, multi-touch, pause and 60/120Hz.');
`,context);
