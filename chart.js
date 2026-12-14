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
req.onsuccess=()=>{db=req.result;let read=db.transaction('charts').objectStore('charts').get(1);read.onsuccess=()=>{if(read.result)records=read.result;else seedCalendar();route()};read.onerror=fail}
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
 openForm('Patients',records.map((a,i)=>'<button type="button" onclick="patient='+i+';modal.close();navigate(false)">'+esc(a.name)+' · PT-'+(1001+i)+'</button>').join('')+'<button type="button" class="primary" onclick="addPatient()">+ New patient</button>')
}
function addPatient(){openForm('New demo patient','<label>Fictional name<input id="person" required pattern=".*\\S.*" maxlength="80"></label><label>Date of birth<input id="dob" type="date" max="'+today()+'"></label>',()=>{patient=records.push({name:$('person').value.trim(),dob:$('dob').value,visits:[]})-1;navigate(false)})}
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


// Appointments belong to the patient and share the existing local chart store.
const services=['Acupuncture','Initial consultation','Herbal consultation','Cupping']
const states=['Booked','Confirmed','Checked in','In progress','Completed','No-show','Cancelled']
let selectedDay=today(),daily=innerWidth<750
const localDay=d=>new Date(d+'T12:00')
function offset(day,n){
 const d=localDay(day)
 d.setDate(d.getDate()+n)
 return d.toLocaleDateString('sv-SE')
}
const monday=()=>offset(selectedDay,-((localDay(selectedDay).getDay()+6)%7))
const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
const active=a=>!['Cancelled','No-show'].includes(a.state)
const appointments=()=>records.flatMap((r,index)=>(r.bookings||[]).map(a=>({...a,index}))).sort((a,b)=>a.start-b.start)
const bookingIndex=id=>appointments().find(a=>a.id===id)?.index
function seedCalendar(){
 const names=['Maya Patel','James Liu','Elena Ruiz','Noah Park','Sophie Reed','Alex Kim','Leo Grant','Nina Wu']
 records.push(...names.map(name=>({name,visits:[]})))
 const start=monday()
 ;[[0,9,0,0],[0,10.5,1,1],[0,13,2,2],[0,15,3,0],[1,9.5,4,0],[1,12,5,3],[1,14,6,1],[2,8.5,7,2],[2,11,8,0],[2,14.5,3,3],[3,10,2,0],[3,13,6,2],[4,9,1,0],[4,10.5,7,1],[4,14,4,0],[5,11,5,0]].forEach(([d,h,i,service],k)=>{
  ;(records[i].bookings??=[]).push({id:crypto.randomUUID(),day:offset(start,d),start:h*60,duration:[60,90,60,45][service],service,state:k%3?'Confirmed':'Booked',note:''})
 })
}
function navigate(calendar){
 history.pushState(null,'',calendar?'#schedule':location.pathname)
 route()
}
function route(){
 const calendar=location.hash==='#schedule'
 $('schedule').hidden=!calendar
 $('chart').hidden=calendar
 $('calendarBtn').classList.toggle('active',calendar)
 document.title='Meridian TCM Clinician Portal · '+(calendar?'Schedule':'Patient chart')
 if(calendar)calendarView()
 else {change(0);latest()}
}
window.onpopstate=()=>{if(db)route()}
function jump(day,one=daily){selectedDay=day;daily=one;calendarView()}
function calendarView(){
 const first=monday(),days=Array.from({length:7},(_,i)=>offset(first,i))
 const list=appointments().filter(a=>daily?a.day===selectedDay:days.includes(a.day))
 const live=list.filter(active)
 const heading=daily?date(selectedDay):date(first).split(',')[0]+' – '+date(days[6])
 const control=(name,fn,content)=>'<button aria-label="'+name+'" onclick="'+fn+'">'+content+'</button>'
 const arrow=n=>control(n<0?'Previous':'Next','jump(offset(selectedDay,'+n*(daily?1:7)+'))',icon(n<0?'chevron-left':'chevron-right'))
 let html='<div class="title flex wrap"><div><h1>Schedule</h1><small>'+live.length+' appointments · '+live.filter(a=>a.state==='Completed').length+' completed</small></div><button class="primary end" onclick="book()">'+icon('plus')+' New appointment</button></div>'+
 '<div class="calbar flex wrap">'+control('Today','jump(today())','Today')+arrow(-1)+arrow(1)+'<h2>'+heading+'</h2><input class="end" aria-label="Go to date" type="date" value="'+selectedDay+'" onchange="if(this.value)jump(this.value)">'+
 ['Day','Week'].map((n,i)=>'<button class="mode '+(daily===!i?'active':'')+'" onclick="jump(selectedDay,'+!i+')">'+n+'</button>').join('')+'</div>'
 const open=a=>'onclick="detailsFor(&quot;'+a.id+'&quot;)"'
 const name=a=>esc(records[a.index].name)
 const range=a=>clock(a.start)+' – '+clock(a.start+a.duration)
 if(daily){
  html+='<div class="agenda">'+(list.map(a=>'<article class="flex wrap c'+a.service+(!active(a)?' finished':'')+'"><div><b>'+range(a)+'</b><small>'+a.duration+' min</small></div><div><b>'+name(a)+'</b><small><span class="dot"></span>'+services[a.service]+'</small></div><span class="badge">'+a.state+'</span><button class="end" '+open(a)+'>Details '+icon('chevron-right')+'</button></article>').join('')||'<div class="empty">No appointments for this day.</div>')+'</div>'
 }else{
  const begin=Math.min(8,...live.map(a=>Math.floor(a.start/60)))
  const end=Math.max(18,...live.map(a=>Math.ceil((a.start+a.duration)/60)))
  const hours=Array.from({length:end-begin},(_,i)=>begin+i)
  html+='<div class="board"><div class="week"><div class="zone">Local</div>'+days.map(d=>'<button class="day '+(d===selectedDay?'active':'')+'" onclick="jump(&quot;'+d+'&quot;,true)"><small>'+localDay(d).toLocaleDateString('en-US',{weekday:'short'})+'</small><b>'+localDay(d).getDate()+'</b></button>').join('')+
  '<div>'+hours.map(h=>'<div class="tick">'+clock(h*60)+'</div>').join('')+'</div>'
  for(const d of days){
   html+='<div class="track '+(d===selectedDay?'selected':'')+'">'+hours.flatMap(h=>[h*60,h*60+30]).map(m=>control('Book '+d+' '+clock(m),'book(null,&quot;'+d+'&quot;,'+m+')','+ '+clock(m)).replace('<button','<button class="slot"')).join('')
   for(const a of live.filter(x=>x.day===d)){
    html+='<button '+open(a)+' class="event c'+a.service+(a.state==='Completed'?' finished':'')+'" style="top:'+((a.start-begin*60)*1.2)+'px;height:'+(a.duration*1.2-2)+'px" title="'+name(a)+' · '+range(a)+' · '+services[a.service]+' · '+a.state+'"><b>'+name(a)+'</b><span>'+range(a)+'</span>'+(a.duration>=45?'<span>'+services[a.service]+'</span>':'')+(a.duration>=60?'<span>'+a.state+'</span>':'')+'</button>'
   }
   html+='</div>'
  }
  html+='</div></div>'
 }
 $('schedule').innerHTML=html+'<div class="legend flex wrap">'+services.map((s,i)=>'<span class="c'+i+'"><span class="dot"></span>'+s+'</span>').join('')+'</div><footer>Fictional patients only · Times follow this device · Cancelled and missed appointments appear in Day view.</footer>'
 lucide.createIcons()
}
function options(items,current){return items.map((v,i)=>'<option value="'+i+'" '+(i===current?'selected':'')+'>'+esc(v)+'</option>').join('')}
function findBooking(id){return records[bookingIndex(id)].bookings.find(a=>a.id===id)}
function linked(id){return records[bookingIndex(id)].visits.find(v=>v.booking===id)}
function book(id=null,day=selectedDay,start=540){
 const a=id?findBooking(id):{day,start,duration:60,service:0,note:'',state:'Booked'}
 const locked=id&&linked(id)
 const durations=[30,45,60,75,90,120]
 const choices=locked?['In progress','Completed']:states.filter(s=>s!=='In progress')
 openForm(id?'Edit appointment':'New appointment',
 '<label>Patient<select id="who" '+(id?'disabled':'')+'>'+options(records.map((r,i)=>r.name+' · PT-'+(1001+i)),id?bookingIndex(id):patient)+'<option value="-1">+ New demo patient</option></select></label>'+
 '<input hidden id="newName" aria-label="Fictional name" placeholder="Fictional patient name" maxlength="80">'+
 '<div class="flex"><label>Date<input id="when" type="date" value="'+a.day+'" required></label><label>Start time<input id="at" type="time" required step="900" value="'+clock(a.start)+'"></label></div>'+
 '<label>Service<select id="service">'+options(services,a.service)+'</select></label><div class="flex"><label>Duration<select id="length">'+options(durations.map(n=>n+' min'),durations.indexOf(a.duration))+'</select></label><label>Status<select id="state">'+options(choices,choices.indexOf(a.state))+'</select></label></div>'+
 '<label>Booking notes<textarea rows="2" id="memo">'+esc(a.note)+'</textarea></label><div class="danger" role="alert" id="warning"></div>',null)
 form.insertAdjacentHTML('beforeend','<button class="primary">'+(id?'Save appointment':'Book appointment')+'</button>')
 $('who').onchange=()=>$('newName').hidden=$('who').value!=='-1'
 form.onsubmit=e=>{
  e.preventDefault()
  let index=+$('who').value
  const [h,m]=$('at').value.split(':').map(Number)
  const item={id:id||crypto.randomUUID(),day:$('when').value,start:h*60+m,duration:durations[+$('length').value],service:+$('service').value,state:choices[+$('state').value],note:$('memo').value.trim()}
  const warn=t=>$('warning').textContent=t
  if(item.start+item.duration>1440)return warn('Choose a time that finishes by midnight.')
  const clash=appointments().find(b=>b.id!==id&&active(b)&&b.day===item.day&&b.start<item.start+item.duration&&item.start<b.start+b.duration)
  if(active(item)&&clash)return warn('Overlaps '+records[clash.index].name+' at '+clock(clash.start)+'. Choose a different time.')
  if(index===-1){
   const name=$('newName').value.trim()
   if(!name)return warn('Enter a fictional name.')
   index=records.push({name,visits:[]})-1
  }
  if(id)Object.assign(a,item)
  else (records[index].bookings??=[]).push(item)
  modal.close();jump(item.day,daily||!active(item));save()
 }
}
function detailsFor(id){
 const a=findBooking(id),index=bookingIndex(id),r=records[index]
 openForm(r.name,'<div>'+date(a.day)+' · '+clock(a.start)+' – '+clock(a.start+a.duration)+'</div><div>'+services[a.service]+' · '+a.state+'</div><div class="booknote">'+esc(a.note)+'</div>'+
 (active(a)?'<button type="button" class="primary" id="startVisit">'+(linked(id)?'Open consultation':'Start consultation')+'</button>':'')+
 '<button type="button" id="seeChart">Patient chart</button><button type="button" id="revise">Edit / reschedule</button>'+
 (active(a)&&!linked(id)&&a.state!=='Completed'?'<button type="button" class="danger" id="cancelBooking">Cancel appointment</button>':''),null)
 $('revise').onclick=()=>book(id)
 $('seeChart').onclick=()=>{modal.close();patient=index;navigate(false)}
 if($('cancelBooking'))$('cancelBooking').onclick=()=>openForm('Cancel appointment?','<div>'+esc(r.name)+' · '+date(a.day)+' · '+clock(a.start)+'</div>',()=>{a.state='Cancelled';jump(a.day,true)},'Confirm cancellation')
 if($('startVisit'))$('startVisit').onclick=()=>{
  let v=linked(id)
  if(!v){
   v={day:a.day,type:a.service===1||!r.visits.length?'Initial consultation':'Follow-up',values:[],files:{},booking:id}
   r.visits.push(v);r.visits.sort((x,y)=>x.day.localeCompare(y.day))
   if(a.state!=='Completed')a.state='In progress'
   save()
  }
  modal.close();patient=index;navigate(false)
  grid.querySelectorAll('.column')[r.visits.indexOf(v)].scrollIntoView({inline:'end',block:'nearest'})
 }
}
