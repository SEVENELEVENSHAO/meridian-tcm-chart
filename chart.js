const $=id=>document.getElementById(id),icon=n=>'<i data-lucide="'+n+'"></i>',esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const groups=[
['Symptoms & pain','activity',['Chief complaint','clipboard-list','Low back pain','Low back pain','Low back pain'],['Pain areas','map-pin','Lumbar, left hip','Lumbar, left hip','Lumbar'],['Pain intensity','gauge','7','5','3'],['Frequency','clock','Daily, constant','Daily, intermittent','2–3 times a week'],['Worse with','trending-up','Sitting, cold weather','Prolonged sitting','Sitting over 2 hours'],['Better with','trending-down','Heat, gentle stretching','Heat, walking','Walking'],['Other symptoms','message-square','Morning stiffness','Mild stiffness','None reported']],
['Lifestyle & constitution','leaf',['Sleep','moon','5–6 hrs, wakes with pain','6–7 hrs, wakes once','7–8 hrs, restful'],['Diet & appetite','utensils','Irregular meals','Regular meals','Good appetite'],['Energy','zap','Low','Moderate','Good'],['Digestion','apple'],['Bowel movements','repeat'],['Urination','droplet'],['Temperature','thermometer'],['Mood & stress','brain'],['Menstrual history','calendar']],
['TCM assessment','heart-pulse',['Pulse','activity','Wiry, deep','Deep','Slightly wiry'],['Tongue','scan-line','Pale, white coat','Pale pink','Pink'],['Tongue photo','camera'],['Pattern diagnosis','notebook-pen'],['Treatment principle','compass']],
['Medical history & labs','flask-conical',['Current medications','pill','See intake list','No changes reported','Review pending'],['Allergies','shield-alert'],['Medical history','history'],['Lab results','file-text']],
['Treatment plan','notebook',['Herbal prescription','sprout','Formula A · see notes','Formula A · revised','Paused'],['Acupuncture','crosshair','BL23, BL25','BL23, BL25, GB34','BL23, GB34'],['Other treatments','hand'],['Response to treatment','activity','','Less stiffness','Improved mobility'],['Notes & follow-up','calendar-days']]]
const rows=groups.flatMap(g=>g.slice(2)),date=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}),today=()=>new Date().toLocaleDateString('sv-SE')
// IndexedDB stores row positions. Reorder only the display groups after creating rows.
const response=rows.find(r=>r[0]==='Response to treatment')
groups[4].splice(groups[4].indexOf(response),1)
response[0]='Response to prior treatment'
groups.push(['Follow-up review','history',response])
const order=[5,0,1,2,3,4]
let records=[{note:'Left hip surgery in 2022. Preparing for a hiking trip in March. Confirm medication list at next visit.',name:'Olivia Chen',dob:'1988-04-16',visits:['2026-11-10','2026-11-24','2026-12-08'].map((day,i)=>({day,type:i?'Follow-up':'Initial consultation',values:rows.map(r=>r[i+2]||''),files:{}}))}],db,patient=0,tab=0,section=-1,fold=new Set(),urls=[]
const p=()=>records[patient],visits=()=>p().visits,grid=$('grid'),modal=$('modal'),form=$('editor')
const req=indexedDB.open('meridian-demo',1)
req.onupgradeneeded=()=>req.result.createObjectStore('charts')
req.onsuccess=()=>{db=req.result;let read=db.transaction('charts').objectStore('charts').get(1);read.onsuccess=()=>{records=read.result||records;render();latest()};read.onerror=fail}
req.onerror=fail
function fail(){$('status').textContent='Storage error';alert('Local storage failed. Changes may be lost.')}
function save(){const t=db.transaction('charts','readwrite');$('status').textContent='Saving…';t.oncomplete=()=>$('status').textContent='Saved locally';t.onabort=fail;t.objectStore('charts').put(records,1)}
function url(file){let u=URL.createObjectURL(file);urls.push(u);return u}
function render(){
 const a=p(),vs=visits()
 $('profile').innerHTML='<span class="circle">'+esc(a.name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase())+'</span><div><h1>'+esc(a.name)+'</h1><span class="muted">PT-'+(1001+patient)+(a.dob?' &nbsp; · &nbsp; DOB '+date(a.dob):'')+' &nbsp; · &nbsp; '+vs.length+' visit'+(vs.length===1?'':'s')+'</span></div><button class="primary end" onclick="visit()">'+icon('plus')+' New consultation</button>'
 $('tabs').innerHTML=['Visit chart','Treatments','Labs & files'].map((t,i)=>'<button class="'+(tab===i?'on':'')+'" onclick="change('+i+')">'+icon(['table-2','sprout','folder-open'][i])+t+'</button>').join('')
 $('tools').innerHTML=(tab===0?'<select aria-label="Section" onchange="section=+this.value;fold.clear();draw(true)"><option value="-1">All sections</option>'+order.map(i=>'<option value="'+i+'" '+(section===i?'selected':'')+'>'+groups[i][0]+'</option>').join('')+'</select>':'<h2>'+['','Treatment history','Labs & files'][tab]+'</h2>')+'<span class="muted hide">'+icon('mouse-pointer-2')+' Click any cell to edit</span><button class="end" onclick="grid.scrollBy({left:-grid.clientWidth*.65,behavior:&quot;smooth&quot;})" aria-label="Earlier visits">'+icon('chevron-left')+'</button><button onclick="latest()">'+icon('calendar-days')+' Latest</button><button onclick="grid.scrollBy({left:grid.clientWidth*.65,behavior:&quot;smooth&quot;})" aria-label="Later visits">'+icon('chevron-right')+'</button>'
 draw()
}
function change(i){tab=i;section=-1;fold.clear();render();grid.scrollTop=0}
function latest(){grid.scrollLeft=grid.scrollWidth}
function size(){grid.style.setProperty('--w',Math.max(grid.clientWidth<450?200:245,(grid.clientWidth-parseInt(getComputedStyle(grid).getPropertyValue('--label')))/Math.min(3,visits().length||1))+'px')}
window.onresize=size
function draw(top=false){
 urls.forEach(u=>URL.revokeObjectURL(u));urls=[]
 const vs=visits(),last=vs.length-1
 showBrief()
 if(!vs.length){grid.innerHTML='<div class="empty">No visits yet. Start with a new consultation.</div>';lucide.createIcons();return}
 let html='<div class="row head"><div class="label">'+icon('list-filter')+'Chart fields</div>'+vs.map((v,j)=>'<button onclick="visit('+j+')" class="column '+(j===last?'current':'')+'"><div><b>'+date(v.day)+'</b><small>'+v.type+' · Visit '+(j+1)+'</small></div>'+(j===last?'<span class="badge end">Latest</span>':icon('pencil').replace('<i ','<i class="end" '))+'</button>').join('')+'</div>'
 order.forEach(k=>{
 const [title,sym,...fields]=groups[k]
 if(k===5&&!vs.some(v=>v.type==='Follow-up'||v.values[rows.indexOf(response)]))return
 if(tab===0&&section>=0&&section!==k||tab===1&&k!==4&&k!==5||tab===2&&![2,3].includes(k))return
 html+='<button class="group" onclick="fold.has('+k+')?fold.delete('+k+'):fold.add('+k+');draw()">'+icon(sym)+title+'<span class="end">'+icon(fold.has(k)?'chevron-down':'chevron-up')+'</span></button>'
 if(fold.has(k))return
 for(const r of fields){
 const i=rows.indexOf(r)
 if(tab===2&&!['Tongue photo','Lab results'].includes(r[0]))continue
 html+='<div class="row"><div class="label">'+icon(r[1])+r[0]+'</div>'+vs.map((v,j)=>{
 if(r===response&&v.type!=='Follow-up'&&!v.values[i])return '<div class="cell muted">Not applicable</div>'
 let x=esc(v.values[i]),f=v.files[i]
 if(x&&i===2)x='<span class="score">'+x+'/10</span><span class="meter">'+Array.from({length:10},(_,n)=>'<i style="background:'+(n>=+x?'':+x>6?'#e68163':+x>3?'#e8b34c':'#38a38a')+'"></i>').join('')+'</span>'
 if(x&&i===1)x=x.split(',').map(z=>'<span class="tag">'+z.trim()+'</span>').join('')
 if(f)x=(f.type.startsWith('image/')?'<img class="thumb" src="'+url(f)+'">':icon('paperclip')+esc(f.name))+x
 return '<button class="cell wrap '+(j===last?'current':'')+'" aria-label="'+r[0]+' '+v.day+'" onclick="edit('+j+','+i+')">'+(x||'<span class="muted">—</span>')+'</button>'
 }).join('')+'</div>'
 }
 })
 grid.innerHTML=html;lucide.createIcons();size();if(top)grid.scrollTop=0
}
function openForm(title,body,action,label='Save'){
 form.innerHTML='<div class="flex"><h2>'+esc(title)+'</h2><button type="button" class="end plain" onclick="modal.close()" aria-label="Close">'+icon('x')+'</button></div>'+body+(action?'<button class="primary">'+label+'</button>':'')
 form.onsubmit=e=>{e.preventDefault();if(action){modal.close();action();save()}}
 lucide.createIcons();if(!modal.open)modal.showModal()
}
function showBrief(){
 const panel=$('brief'),expanded=panel.querySelector('details')?.open
 const cards=['Current medications','Allergies','Medical history','Notes & follow-up'].map(name=>{
  const i=rows.findIndex(r=>r[0]===name)
  const entries=visits().map((v,j)=>({text:v.values[i],day:v.day,j})).filter(e=>e.text?.trim()).reverse()
  function entry(e){
   return '<div class="excerpt">'+esc(e.text)+'</div><button onclick="edit('+e.j+','+i+')">'+date(e.day)+' · Visit '+(e.j+1)+icon('arrow-up-right')+'</button>'
  }
  return '<article><b>'+(name==='Current medications'?'Medications':name)+'</b>'+
   (entries.length?entry(entries[0])+(entries.length>1?'<details><summary>Earlier entries ('+(entries.length-1)+')</summary>'+entries.slice(1).map(entry).join('')+'</details>':''):'<small>No entry recorded</small>')+'</article>'
 }).join('')
 panel.innerHTML='<div class="flex"><strong class="flex">'+icon('pin')+'Important patient notes</strong><button class="end" onclick="editNote()">'+icon('pencil')+(p().note?'Edit':'Add')+'</button></div>'+
 '<p>'+(esc(p().note)||'<span class="muted">Pin key medications, past operations, upcoming procedures or patient goals here.</span>')+'</p>'+
 '<details '+(expanded?'open':'')+'><summary>Chart summary · Latest recorded entries</summary><small>Copied directly from visits. Review dates and confirm what still applies.</small><div class="highlights">'+cards+'</div></details>'
}
function editNote(){
 openForm('Important patient notes','<small>'+esc(p().name)+' · Shown above every chart view</small><label>Key medications, surgeries, plans, goals or other reminders<textarea id="note" rows="6"></textarea></label>',()=>{
  p().note=$('note').value.trim()
  showBrief();lucide.createIcons()
 })
 $('note').value=p().note||''
 $('note').focus()
}
function patients(){
 openForm('Patients',records.map((a,i)=>'<button type="button" onclick="patient='+i+';modal.close();change(0);latest()">'+esc(a.name)+' · PT-'+(1001+i)+'</button>').join('')+'<button type="button" class="primary" onclick="addPatient()">+ New patient</button>')
}
function addPatient(){openForm('New demo patient','<label>Fictional name<input id="person" required pattern=".*\\S.*" maxlength="80"></label><label>Date of birth<input id="dob" type="date" max="'+today()+'"></label>',()=>{patient=records.push({name:$('person').value.trim(),dob:$('dob').value,visits:[]})-1;change(0)})}
function visit(j){
 const vs=visits(),v=vs[j]||{day:today(),type:vs.length?'Follow-up':'Initial consultation',values:[],files:{}}
 openForm(j==null?'New consultation':'Edit consultation','<label>Visit date<input id="day" type="date" required value="'+v.day+'"></label><label>Visit type<select id="kind"><option>Initial consultation</option><option>Follow-up</option></select></label>',()=>{
 v.day=$('day').value;v.type=$('kind').value;if(j==null)vs.push(v);vs.sort((a,b)=>a.day.localeCompare(b.day));change(0);grid.querySelectorAll('.column')[vs.indexOf(v)].scrollIntoView({inline:'end',block:'nearest'})
 },j==null?'Add visit column':'Save');$('kind').value=v.type
}
function edit(j,i){
 const v=visits()[j],prev=visits()[j-1]?.values[i],name=rows[i][0],photo=name==='Tongue photo',lab=name==='Lab results',f=v.files[i]
 let body='<small>'+esc(p().name)+' · '+date(v.day)+'</small>'
 if(f)body+=(f.type.startsWith('image/')?'<img class="file" src="'+url(f)+'">':'')+'<a download="'+esc(f.name)+'" href="'+url(f)+'">'+esc(f.name)+'</a><label><span><input id="remove" type="checkbox"> Remove attachment</span></label>'
 if(photo||lab)body+='<label>'+(photo?'Choose a saved photo':'Attach a report')+'<input type="file" id="upload" accept="image/jpeg,image/png,image/webp'+(lab?',application/pdf':'')+'"></label>'
 if(photo)body+='<label>Camera<input id="camera" type="file" accept="image/*" capture="environment"></label>'
 body+=i===2?'<label>Pain score (0–10)<input type="number" min="0" max="10" id="value"></label>':'<textarea rows="5" aria-label="'+name+'" id="value" placeholder="Enter notes…"></textarea>'
 if(prev)body+='<button id="copy" type="button">Use previous entry</button>'
 openForm(name,body,()=>{v.values[i]=$('value').value.trim();if($('remove')?.checked)delete v.files[i];const file=$('camera')?.files[0]||$('upload')?.files[0];if(file)v.files[i]=file;draw()})
 $('value').value=v.values[i]||'';if(prev)$('copy').onclick=()=>$('value').value=prev;$('value').focus()
}

