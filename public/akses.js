const $=s=>document.querySelector(s);
const front=$('#sampul');
const audio=$('#audio'),music=$('#music');
let touched=false;
audio.volume=.45;
function syncSound(){
 music.setAttribute('aria-pressed',String(!audio.paused));
 music.title=audio.paused?'Putar musik':'Jeda musik';
 music.setAttribute('aria-label',music.title);
}
audio.onpause=audio.onplay=syncSound;
function play(){audio.play().catch(syncSound)}
music.onclick=()=>{touched=true;if(audio.paused)play();else audio.pause()};
for(let i=0;i<46;i++){
 let item=document.createElement('i');
 item.style.cssText='left:'+Math.random()*100+'%;top:'+(Math.random()*90+20)+'%;animation-delay:-'+Math.random()*9+'s;animation-duration:'+(4+Math.random()*7)+'s';
 $('#light').appendChild(item);
}
const covers=[...document.querySelectorAll('.paintings img')];
const choices=[...document.querySelectorAll('.pager button:not(#toggleSlides)')];
const toggle=$('#toggleSlides'),motion=matchMedia('(prefers-reduced-motion:reduce)');
let rotating=!motion.matches,currentCover=0,coverTask;
function scheduleCover(){
 clearInterval(coverTask);
 toggle.classList.toggle('paused',!rotating);
 toggle.setAttribute('aria-label',rotating?'Jeda pergantian foto':'Putar pergantian foto');
 if(rotating&&!front.hidden&&!document.hidden)coverTask=setInterval(()=>setCover(currentCover+1,false),6000);
}
function setCover(n,manual=true){
 currentCover=(n+covers.length)%covers.length;
 covers.forEach((img,i)=>{
  img.classList.toggle('shown',i===currentCover);
  img.setAttribute('aria-hidden',String(i!==currentCover));
  choices[i].setAttribute('aria-pressed',String(i===currentCover));
 });
 if(manual){rotating=false;scheduleCover()}
}
choices.forEach((b,i)=>b.onclick=()=>setCover(i));
toggle.onclick=()=>{rotating=!rotating;scheduleCover()};
let startPosition;
$('.paintings').addEventListener('touchstart',e=>startPosition=e.touches[0],{passive:true});
$('.paintings').addEventListener('touchend',e=>{
 if(!startPosition)return;
 const dx=e.changedTouches[0].clientX-startPosition.clientX,dy=e.changedTouches[0].clientY-startPosition.clientY;
 if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy))setCover(currentCover-Math.sign(dx));
 startPosition=null;
},{passive:true});
document.addEventListener('visibilitychange',scheduleCover);
motion.addEventListener?.('change',()=>{if(motion.matches){rotating=false;scheduleCover()}});
scheduleCover();

let kode=new URLSearchParams(location.hash.slice(1)).get('i')||'';
async function access(path){
 const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kode}),cache:'no-store'});
 const value=await r.json();
 if(!r.ok)throw Error(value.error);
 return value;
}
function script(src){
 return new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(Error('Muat ulang halaman untuk membuka undangan.'));document.body.append(s)
 });
}
access('cover').then(result=>{
 window.preview=!!result.preview;
 $('#penerima').textContent=result.nama;
 if(result.nama.length>24)$('#penerima').style.fontSize='1.22rem';
 covers.forEach((pic,i)=>pic.src=result.photos[i]);
 $('#locked').hidden=true;front.hidden=false;music.hidden=false;scheduleCover();
 $('#open').onclick=async()=>{
  const btn=$('#open');btn.disabled=true;
  if(!touched)play();
  $('#masalah').textContent='Membuka…';
  try{
   const data=await access('open');
   if(!data.html)throw Error();
   history.replaceState(null,'','/');
   kode='';
   $('#masalah').textContent='';
   if(!$('main'))document.body.insertAdjacentHTML('beforeend',data.html);
   await script('/undangan.js');await script('/buku-tamu.js');
  }catch(e){
   audio.pause();
   $('#masalah').textContent=e.message||'Periksa koneksi dan coba lagi.';
  }finally{btn.disabled=false}
 };
}).catch(e=>$('#alasan').textContent=e instanceof TypeError||e instanceof SyntaxError?'Undangan tidak dapat dimuat. Periksa koneksi Anda.':e.message);
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#i='))location.reload()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
