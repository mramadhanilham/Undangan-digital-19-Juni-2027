// ZIP entries are uncompressed for a dependency-free, local XLSX export.
function archive(files){
 const word=n=>new Uint8Array([n&255,n>>>8&255]),num=n=>new Uint8Array([n&255,n>>>8&255,n>>>16&255,n>>>24&255]);
 const local=[],central=[],encoder=new TextEncoder();
 let offset=0,length=0;
 for(const [k,v] of Object.entries(files)){
  const name=encoder.encode(k),data=encoder.encode(v);
  let crc=-1;
  for(const b of data){crc^=b;for(let i=0;i<8;i++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1}
  const common=[word(20),word(0),word(0),word(0),word(33),num(~crc),num(data.length),num(data.length),word(name.length),word(0)];
  local.push(num(0x04034b50),...common,name,data);
  central.push(num(0x02014b50),word(20),...common,word(0),word(0),word(0),num(0),num(offset),name);
  offset+=30+name.length+data.length;length+=46+name.length;
 }
 const n=Object.keys(files).length;
 return new Blob([...local,...central,num(0x06054b50),word(0),word(0),word(n),word(n),num(length),num(offset),word(0)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function counts(rows){
 const total=pattern=>rows.reduce((n,r)=>n+(pattern.test(r[3])?r[4]:0),0);
 return [rows.length,total(/.*/),total(/^Akad/),total(/resepsi/i),rows.filter(r=>r[2]==='Masih ragu').length,rows.filter(r=>r[2]==='Berhalangan').length];
}
function excel(rows){
 const clean=s=>String(s).slice(0,32000).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const files={...base},key='xl/worksheets/sheet1.xml';
 const body=rows.map((r,i)=>{
  const cells=r.map((v,j)=>{
    const a=' r="'+'ABCDEF'[j]+(7+i)+'" s="'+styles[i%2]+'"';
    return j===4?'<c'+a+' t="n"><v>'+v+'</v></c>':'<c'+a+' t="inlineStr"><is><t xml:space="preserve">'+clean(v)+'</t></is></c>';
  }).join('');
  const lines=r[5].split('\n').reduce((a,l)=>a+Math.max(1,Math.ceil(l.length/47)),0);
  return '<row r="'+(7+i)+'" ht="'+Math.min(400,Math.max(36,lines*17+10))+'" customHeight="1">'+cells+'</row>';
 }).join('');
 const nums=counts(rows);
 files[key]=files[key].replace(/%END%/g,6+rows.length).replace(/%VAL(\d)%/g,(_,i)=>nums[i]).replace('%ROWS%',()=>body);
 return archive(files);
}
function parseCSV(text){
 const sep=(text.split(/\r?\n/)[0].match(/[,;\t]/)||[','])[0];
 const table=[];let quoted=false,row=[],value='';
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){
   if(quoted&&text[i+1]==='"'){value+='"';i++}else quoted=!quoted;
  }else if(!quoted&&c===sep){row.push(value);value=''}
  else if(!quoted&&(c==='\n'||c==='\r')){
   if(value||row.length)table.push([...row,value]);
   value='';row=[];
   if(c==='\r'&&text[i+1]==='\n')i++;
  }else value+=c;
 }
 if(quoted)throw Error();
 if(value||row.length)table.push([...row,value]);
 const keys=table.shift().map(s=>s.toLowerCase().replace(/[^a-z]/g,''));
 if(!['nama','kehadiran','jumlah','acara'].every(k=>keys.includes(k)))throw Error();
 return table.map(row=>Object.fromEntries(keys.map((k,i)=>[k,row[i]||''])));
}
function normalize(r){
 let t=r.waktu||r.createdat||r.submittedat||r.submissiondate||r.date||r.timestamp||'';
 if(t&&Number.isFinite(Date.parse(t)))t=new Date(t).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'});
 const yes=r.kehadiran==='Hadir';
 return [t,r.nama||'',r.kehadiran,yes?r.acara:'',yes&&[1,2,3,4].includes(+r.jumlah)?+r.jumlah:0,r.ucapan||''];
}
