(()=>{
$('#nama').value=$('#penerima').textContent;
const inside=$('main');
function displayInside(opened){
 front.hidden=opened;inside.hidden=!opened;scheduleCover();
 document.body.classList.toggle('inside',opened);
 window.scrollTo(0,0);
 if(opened){
  $('#pembuka').focus({preventScroll:true});
  if(!touched)play();
 }else{
  audio.pause();$('#open').focus({preventScroll:true});
 }
}
$('#open').onclick=()=>{displayInside(true);active()};
$('#back').onclick=()=>displayInside(false);
document.querySelectorAll('a[href^="#"]').forEach(a=>a.onclick=e=>{
 e.preventDefault();
 menu(false);
 $(a.hash).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
});
const sections=document.querySelectorAll('main section');
function active(){
 if(inside.hidden)return;
 let id='pembuka';
 sections.forEach(el=>{if(el.getBoundingClientRect().top<innerHeight*.4)id=el.id});
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+id));
}
window.addEventListener('scroll',active,{passive:true});
const start=Date.parse('2027-06-19T09:00:00+07:00');
function tick(){
 let secs=Math.ceil((start-Date.now())/1000);
 if(secs<=0){
  $('.timer').hidden=true;
  $('#phase').textContent=Date.now()<start+28800000?'Hari Bahagia Kami':'Hari Pernikahan Kami';
  return;
 }
 document.querySelectorAll('.timer b').forEach((el,i)=>{
  const count=Math.floor(secs/[86400,3600,60,1][i])%[Infinity,24,60,60][i];
  el.textContent=String(count).padStart(2,'0');
 });
}
tick();setInterval(tick,1000);
const form=$('#konfirmasi'), note=$('#hasil'), submit=$('#kirim');
const answer=()=>form.elements.Kehadiran.value;
function updateFields(){
 const skip=answer()!=='Hadir';
 $('#rincian').hidden=skip;
 $('#jumlah').disabled=$('#sesi').disabled=skip;
}
form.onchange=updateFields;updateFields();
const safeText=s=>/^[=+\-@＝＋－＠]/u.test(s.trim())?"'"+s.trim():s.trim();
let lastPayload='', requestId;
form.onsubmit=async event=>{
 event.preventDefault();
 if(submit.disabled)return;
 const isNetlify=false;
 if(location.protocol==='file:'||(isNetlify&&!form.querySelector('input[name="form-name"]'))){
  note.textContent='Formulir belum aktif di halaman ini. Silakan gunakan tautan undangan yang sudah aktif.';
  note.classList.add('gagal');return;
 }
 const data=new URLSearchParams(new FormData(form));
 data.set('Nama',safeText($('#nama').value));
 data.set('Ucapan',safeText($('#pesan').value));
 if(answer()!=='Hadir'){data.set('Acara','');data.set('Jumlah','0')}
 if(!isNetlify){
  if(lastPayload!==data.toString()){requestId=crypto.randomUUID();lastPayload=data.toString()}
  data.set('id',requestId);
 }
 const fields=[...form.elements].filter(el=>!el.disabled&&'disabled' in el);
 fields.forEach(el=>el.disabled=true);
 form.setAttribute('aria-busy','true');
 note.classList.remove('gagal');
 note.textContent='Sedang mengirim konfirmasi…';
 $('#teksKirim').textContent='Mengirim…';
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),20000);
 try{
  const result=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:data.toString(),signal:controller.signal});
  if(!result.ok||(!isNetlify&&!(await result.json()).ok))throw Error();
  form.hidden=true;
  $('#ringkasan').textContent=answer()==='Hadir'?$('#sesi').value+' · '+$('#jumlah').value+' orang':answer();
  $('#diterima').hidden=false;
  $('#diterima').focus({preventScroll:true});
 }catch{
  note.classList.add('gagal');
  note.textContent='Kami belum menerima kepastian pengiriman. Periksa koneksi internet, lalu coba lagi.';
  $('#teksKirim').textContent='Kirim ulang';
  fields.forEach(el=>el.disabled=false);updateFields();
 }finally{clearTimeout(timer);form.removeAttribute('aria-busy')}
};
const more=$('#more'),links=$('#links');
function menu(open){
 links.hidden=!open;
 more.setAttribute('aria-expanded',String(open));
 more.setAttribute('aria-label',open?'Tutup menu':'Buka menu');
}
more.onclick=()=>menu(links.hidden);
document.addEventListener('click',e=>{if(!e.target.closest('#more,#links'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!links.hidden){menu(false);more.focus()}});
$('#return').onclick=()=>displayInside(false);
$('.map').ontoggle=()=>{
 const map=$('.map iframe');
 if($('.map').open&&!map.hasAttribute('src'))map.src=map.dataset.src;
};
const zoom=$('#zoom'),photos=Array.from(document.querySelectorAll('.shot')),large=$('#large');
let index=0;
function slide(n){
 index=(n+photos.length)%photos.length;
 const photo=photos[index].querySelector('img');
 large.src=photo.src;large.alt=photo.alt;
 $('#index').textContent=(index+1)+' / '+photos.length;
}
photos.forEach((el,i)=>el.onclick=()=>{slide(i);zoom.showModal()});
$('#previous').onclick=()=>slide(index-1);
$('#next').onclick=()=>slide(index+1);
zoom.onkeydown=e=>{if(e.key==='ArrowLeft')slide(index-1);if(e.key==='ArrowRight')slide(index+1)};
let startX;
large.ontouchstart=e=>startX=e.changedTouches[0].clientX;
large.ontouchend=e=>{const dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>45)slide(index-Math.sign(dx))};
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{
  const b=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))d.close();
 });
});
const toast=$('#toast');
let noticeTimer;
async function copyText(value,notice){
 let done=false;
 try{await navigator.clipboard.writeText(value);done=true}catch{
  const box=document.createElement('textarea');
  box.style.cssText='position:fixed;top:0;left:0;opacity:0';
  box.value=value;document.body.append(box);
  box.select();
  try{done=document.execCommand('copy')}catch{}finally{box.remove()}
 }
 const msg=done?notice:'Tekan lama teks yang ingin disalin, lalu pilih Salin.';
 toast.textContent=msg;toast.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>toast.hidden=true,3000);
}
document.querySelectorAll('[data-copy]').forEach(el=>el.onclick=()=>{
 const id=el.dataset.copy;
 copyText(document.getElementById(id).textContent,id==='alamat'?'Alamat disalin.':'Nomor rekening disalin.');
});

if(window.preview){form.hidden=true;$('#buku-tamu').hidden=true;$('#konfirmasi').insertAdjacentHTML('afterend','<p>Pratinjau pemilik · RSVP tersedia untuk tamu.</p>');}
displayInside(true);active();
})();