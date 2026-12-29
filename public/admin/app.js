const q=id=>document.getElementById(id);
let db=null,tab='guests',page=0,bulk=false,hideMsg;
const labels={
 guests:['Undangan','WhatsApp','Status','Tindakan'],
 answers:['Waktu (WIB)','Nama','Kehadiran','Acara','Jumlah','Pesan pribadi','Tindakan'],
 messages:['Nama','Ucapan','Tindakan']
};
function notify(msg){clearTimeout(hideMsg);q('pesan').textContent=msg;if(msg)hideMsg=setTimeout(()=>q('pesan').textContent='',7500)}
function lock(){
 db=null;q('masuk').hidden=false;q('panel').hidden=true;
 document.querySelector('tbody').replaceChildren();q('stats').replaceChildren();
 if(q('editor').open)q('editor').close();q('manual').close();q('out').value='';q('entry').reset();q('cari').value='';
}
async function api(path,data){
 const res=await fetch('/api/'+path,{method:data?'POST':'GET',cache:'no-store',headers:{'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
 if(res.status===401)lock();
 const obj=await res.json().catch(()=>({error:'Server tidak tersedia.'}));
 if(!res.ok||obj.error)throw Error(obj.error||'Silakan coba lagi.');
 return obj;
}
async function load(){
 db=await api('admin/data');q('panel').hidden=false;q('masuk').hidden=true;
 q('logout').hidden=q('private').hidden=false;
 q('logout').hidden=!db.netlify;q('private').hidden=db.netlify;
 render();
}
async function refresh(){try{await load();notify('')}catch(e){notify(e.message)}}
q('masuk').onsubmit=async e=>{
 e.preventDefault();const key=q('kunci').value;q('kunci').value='';
 try{await api('login',{key});await refresh()}catch(err){notify(err.message)}
};
q('logout').onclick=async()=>{try{await api('logout',{});lock();notify('Anda sudah keluar.')}catch(e){notify(e.message)}};
q('refresh').onclick=refresh;
window.addEventListener('pageshow',e=>{if(e.persisted){lock();refresh()}});
function button(text,run,style=''){
 const b=document.createElement('button');b.textContent=text;b.className=style;
 b.onclick=async()=>{b.disabled=true;try{await run()}catch(err){notify(err.message)}finally{b.disabled=false}};
 return b;
}
const link=r=>r.kode?location.origin+'/#i='+r.kode:'';
async function change(r,op){
 if(!confirm((op==='revoke'?'Nonaktifkan undangan untuk ':'Buat tautan baru untuk ')+r.nama+'? Tautan lama dan akses yang terkait akan dinonaktifkan.'))return;
 await api('admin/link',{id:r.id,kode:r.kode,op});await load();notify(op==='renew'?'Tautan baru siap disalin.':'Tautan sudah dinonaktifkan.');
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);notify('Tautan disalin.')}
 catch{q('out').value=text;q('manual').showModal();q('out').select()}
}
function actions(r){
 const el=document.createElement('div');el.className='actions';
 if(tab==='guests'){
  if(r.kode&&db.netlify){
   el.append(button('Salin tautan',()=>copy(link(r))));
   const wa=document.createElement('a');wa.className='act';wa.target='_blank';wa.rel='noreferrer noopener';
   const msg='Assalamu’alaikum warahmatullahi wabarakatuh.\n\nKepada Yth. '+r.nama+',\n\nKami mengundang Anda ke pernikahan Sinta & Ilham pada Sabtu, 19 Juni 2027 di Graha UPB, Pontianak.\n\n'+link(r)+'\n\nSilakan buka tautan pribadi ini dengan peramban yang sama setiap kali mengakses undangan. Mohon tidak meneruskannya kepada orang lain.\n\nTerima kasih atas doa dan kehadiran Anda.';
   wa.href='https://wa.me/'+r.hp+'?text='+encodeURIComponent(msg);wa.textContent='WhatsApp';el.append(wa);
  }
  el.append(button(r.kode?'Ganti tautan':'Aktifkan',()=>change(r,'renew')));
  if(r.kode)el.append(button('Cabut',()=>change(r,'revoke'),'danger'));
 }else{
  const kind=tab==='messages'?'message':'answer';
  el.append(button('Hapus',async()=>{
   if(!confirm('Hapus '+(kind==='message'?'ucapan':'jawaban RSVP')+' dari '+r.nama+' secara permanen?'))return;
   await api('admin/delete',{id:r.id,kind});await load();notify('Data yang dipilih telah dihapus.');
  },'danger'));
 }
 return el;
}
function render(){
 if(!db)return;
 for(const k in labels)q(k).hidden=tab!==k;
 for(const b of document.querySelectorAll('[data-tab]')){b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',String(b.dataset.tab===tab))}
 const stats=counts(db.answers.map(normalize));
 const summaries=[['Undangan aktif',db.guests.filter(x=>x.kode).length],['Sudah dibuka',db.guests.filter(x=>x.used).length],['Jawaban RSVP',stats[0]],['Tamu hadir',stats[1]],['Tamu akad',stats[2]],['Tamu resepsi',stats[3]]];
 q('stats').replaceChildren();
 for(const [k,v] of summaries){const box=document.createElement('div'),b=document.createElement('b');b.textContent=v;box.append(b,k);q('stats').append(box)}
 const list=db[tab].filter(x=>x.nama.toLowerCase().includes(q('cari').value.toLowerCase().trim()));
 q('result').textContent=list.length+' dari '+db[tab].length;
 const head=document.querySelector('thead'),body=document.querySelector('tbody');head.replaceChildren();body.replaceChildren();
 const tr=head.insertRow();
 for(const l of labels[tab]){const th=document.createElement('th');th.textContent=l;tr.append(th)}
 const pages=Math.ceil(list.length/25);page=Math.min(page,Math.max(pages-1,0));
 for(const r of list.slice(page*25,page*25+25)){
  const row=body.insertRow(),values=tab==='answers'?normalize(r):tab==='guests'?[r.nama,r.hp,!r.kode?'Dicabut':r.used?'Sudah dibuka':'Belum dibuka']:[r.nama,r.pesan];
  values.forEach((v,i)=>{const td=row.insertCell();td.dataset.label=labels[tab][i];td.textContent=v===''?'—':v});
  row.insertCell().append(actions(r));
 }
 q('empty').hidden=list.length>0;q('empty').textContent=q('cari').value?'Nama tidak ditemukan.':({guests:'Tambahkan tamu pertama atau impor daftar dari Excel.',answers:'Belum ada konfirmasi kehadiran.',messages:'Belum ada ucapan.'})[tab];
 q('pages').hidden=pages<=1;q('page').textContent=(page+1)+' / '+pages;
 q('before').disabled=!page;q('after').disabled=page+1>=pages;
 q('xlsx').disabled=!db.answers.length;q('unduh').disabled=!db.guests.length;q('unduh').hidden=!db.netlify;
}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{tab=b.dataset.tab;q('cari').value='';page=0;render()};
q('before').onclick=()=>{page--;render()};q('after').onclick=()=>{page++;render()};
q('cari').oninput=()=>{page=0;render()};
function openEditor(multiple){
 bulk=multiple;q('entry').reset();q('one').hidden=bulk;q('many').hidden=!bulk;
 q('feedback').textContent='';q('title').textContent=bulk?'Impor daftar tamu':'Tambah tamu';q('editor').showModal();
}
q('new').onclick=()=>openEditor(false);q('import').onclick=()=>openEditor(true);q('cancel').onclick=()=>q('editor').close();
q('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 q('names').value='';q('save').disabled=true;
 try{
  if(f.size>3000000)throw Error('Gunakan file di bawah 3 MB.');
  q('names').value=/\.xlsx$/i.test(f.name)?await workbook(await f.arrayBuffer()):await f.text();
  q('feedback').textContent=toGuests(q('names').value).length+' nama terbaca. Periksa daftar sebelum menyimpan.';
 }catch(err){q('feedback').textContent=err.message+' Anda juga dapat menempelkan dua kolom dari Excel.'}
 finally{q('save').disabled=false}
};
q('entry').onsubmit=async e=>{
 e.preventDefault();q('save').disabled=true;
 try{
  const list=bulk?toGuests(q('names').value):[{nama:q('name').value,hp:q('phone').value}];
  const result=await api('admin/add',{list});
  q('editor').close();q('cari').value='';page=0;await load();
  notify(result.added+' undangan dibuat.'+(result.added<list.length?' '+(list.length-result.added)+' data yang sama dilewati.':''));
 }catch(err){q('feedback').textContent=err.message}
 finally{q('save').disabled=false}
};
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
q('xlsx').onclick=()=>download(excel(db.answers.map(normalize)),'RSVP-Sinta-Ilham.xlsx');
q('unduh').onclick=()=>{
 const safe=s=>'"'+(/^[=+\-@＝＋－＠]/u.test(s.trim())?"'":'')+s.replaceAll('"','""')+'"';
 const csv=[['Nama','WhatsApp','Tautan','Status'],...db.guests.map(r=>[r.nama,r.hp,link(r),!r.kode?'Dicabut':r.used?'Sudah dibuka':'Belum dibuka'])].map(row=>row.map(safe).join(',')).join('\r\n');
 download(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}),'Tautan-Sinta-Ilham.csv');
};
refresh();
q('closeManual').onclick=()=>q('manual').close();
