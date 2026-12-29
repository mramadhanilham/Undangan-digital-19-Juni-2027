async function workbook(buffer){
 const bad=()=>{throw Error('Gunakan file .xlsx biasa atau salin dua kolom dari Excel.')};
 const bytes=new Uint8Array(buffer),v=new DataView(buffer);
 const u32=p=>v.getUint32(p,true),u16=p=>v.getUint16(p,true),str=b=>new TextDecoder().decode(b);
 let end=bytes.length-22;
 while(end>=0&&end>bytes.length-66000&&u32(end)!==0x06054b50)end--;
 if(end<0||u32(end)!==0x06054b50)bad();
 let p=u32(end+16);const files={};
 for(let i=0;i<u16(end+10);i++){
  if(u32(p)!==0x02014b50)bad();
  const n=u16(p+28),name=str(bytes.slice(p+46,p+46+n));
  if(['xl/sharedStrings.xml','xl/worksheets/sheet1.xml'].includes(name)){
   const off=u32(p+42),start=off+30+u16(off+26)+u16(off+28);
   if(u32(p+24)>4000000)bad();
   let data=bytes.slice(start,start+u32(p+20));
   if(u16(p+10)===8){
    const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const parts=[];let total=0;
    for(;;){const r=await stream.read();if(r.done)break;total+=r.value.length;if(total>4000000){stream.cancel();bad()}parts.push(r.value)}
    data=await new Blob(parts).arrayBuffer();
   }else if(u16(p+10)!==0)bad();
   const xml=str(data);if(/<!DOCTYPE/i.test(xml))bad();
   files[name]=new DOMParser().parseFromString(xml,'application/xml');
  }
  p+=46+n+u16(p+30)+u16(p+32);
 }
 const sheet=files['xl/worksheets/sheet1.xml'];if(!sheet)bad();
 const strings=Array.from(files['xl/sharedStrings.xml']?.getElementsByTagName('si')||[],s=>s.textContent);
 return Array.from(sheet.getElementsByTagName('row'),row=>{
  const values=['',''];
  for(const cell of row.getElementsByTagName('c')){
   const ref=cell.getAttribute('r')||'';if(!/^[AB]\d+$/.test(ref))continue;
   if(cell.getElementsByTagName('f').length)bad();
   const value=cell.getElementsByTagName('v')[0]?.textContent||'';
   const type=cell.getAttribute('t');
   values[ref[0]==='A'?0:1]=type==='s'?strings[Number(value)]||'':type==='inlineStr'?cell.textContent:value;
  }
  return values.join('\t').trimEnd()
 }).join('\n');
}
function toGuests(text){
 const parsed=[];
 for(const row of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
  if(!row.trim())continue;
  const m=row.match(/^(?:"((?:[^"]|"")*)"|([^;\t,]*))(?:[;\t,](.*))?$/);
  if(!m)throw Error('Periksa pemisah kolom nama dan nomor.');
  const nama=(m[1]??m[2]).replace(/""/g,'"').trim(),hp=(m[3]||'').replace(/^"|"$/g,'').trim();
  if(!parsed.length&&/^(nama( tamu)?|name)$/i.test(nama))continue;
  if(!nama||nama.length>75||hp&&!/^[()+\d .-]+$/.test(hp))throw Error('Periksa baris '+(parsed.length+1)+'. Gunakan nama dan nomor saja.');
  parsed.push({nama,hp});
 }
 if(parsed.length<1||parsed.length>500)throw Error('Masukkan 1–500 nama dalam satu impor.');
 return parsed;
}
