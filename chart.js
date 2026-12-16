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
let records,patient=0,tab=0,section=-1,fold=new Set(),urls=[]
const p=()=>records[patient],visits=()=>p().visits,grid=$('grid'),modal=$('modal'),form=$('editor')
function url(file){let u=URL.createObjectURL(file);urls.push(u);return u}
function render(){
 const a=p(),vs=visits()
 $('profile').innerHTML='<span class="circle">'+esc(a.name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase())+'</span><div><h1>'+esc(a.name)+'</h1><span class="muted">PT-'+(1001+patient)+(a.dob?' &nbsp; · &nbsp; DOB '+date(a.dob):'')+' &nbsp; · &nbsp; '+vs.length+' visit'+(vs.length===1?'':'s')+'</span></div><button class="primary end" onclick="visit()">'+icon('plus')+' New consultation</button>'
 $('tabs').innerHTML=['Visit chart','Treatments','Labs & files'].map((t,i)=>'<button class="'+(tab===i?'on':'')+'" onclick="change('+i+')">'+icon(['table-2','sprout','folder-open'][i])+t+'</button>').join('')
 $('tools').innerHTML=(tab===0?'<select aria-label="Section" onchange="section=+this.value;fold.clear();draw(true)"><option value="-1">All sections</option>'+order.map(i=>'<option value="'+i+'" '+(section===i?'selected':'')+'>'+groups[i][0]+'</option>').join('')+'</select>':'<h2>'+['','Treatment history','Labs & files'][tab]+'</h2>')+'<span class="muted hide">'+icon('mouse-pointer-2')+' Click to edit · Click away to save · Esc cancels</span><button class="end" onclick="grid.scrollBy({left:-grid.clientWidth*.65,behavior:&quot;smooth&quot;})" aria-label="Earlier visits">'+icon('chevron-left')+'</button><button onclick="latest()">'+icon('calendar-days')+' Latest</button><button onclick="grid.scrollBy({left:grid.clientWidth*.65,behavior:&quot;smooth&quot;})" aria-label="Later visits">'+icon('chevron-right')+'</button>'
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
 return chartCell(v,j,i)
 }).join('')+'</div>'
 }
 })
 grid.innerHTML=html;lucide.createIcons();size();if(top)grid.scrollTop=0
}
function chartCell(v,j,i){
 const r=rows[i],last=visits().length-1
 if(r===response&&v.type!=='Follow-up'&&!v.values[i])return '<div class="cell muted">Not applicable</div>'
 let x=esc(v.values[i]),f=v.files[i]
 if(x&&i===2)x='<span class="score">'+x+'/10</span><span class="meter">'+Array.from({length:10},(_,n)=>'<i style="background:'+(n>=+x?'':+x>6?'#e68163':+x>3?'#e8b34c':'#38a38a')+'"></i>').join('')+'</span>'
 if(x&&i===1)x=x.split(',').map(z=>'<span class="tag">'+z.trim()+'</span>').join('')
 if(f)x=(f.type.startsWith('image/')?'<img class="'+(r[0]==='Tongue photo'?'tonguePhoto':'thumb')+'" alt="'+esc(r[0])+'" src="'+url(f)+'">':icon('paperclip')+esc(f.name))+x
 return '<button data-field="'+j+'-'+i+'" class="cell wrap '+(j===last?'current':'')+'" aria-label="'+r[0]+' '+v.day+'" onclick="edit('+j+','+i+')">'+(x||'<span class="muted">—</span>')+'</button>'
}
function openForm(title,body,action,label='Save'){
 form.innerHTML='<div class="flex"><h2>'+esc(title)+'</h2><button type="button" class="end plain" onclick="modal.close()" aria-label="Close">'+icon('x')+'</button></div>'+body+(action?'<button class="primary">'+label+'</button>':'')
 form.onsubmit=e=>{e.preventDefault();if(action){modal.close();action();save()}}
 lucide.createIcons();if(!modal.open)modal.showModal()
}
function showBrief(summaryOnly=false){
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
 if(summaryOnly){panel.querySelector('.highlights').innerHTML=cards;return}
 panel.innerHTML='<div class="flex"><strong class="flex">'+icon('pin')+'Important patient notes</strong><button class="end" onclick="editNote()">'+icon('pencil')+'<span>'+(p().note?'Edit':'Add')+'</span></button></div>'+
 '<p onclick="editNote()">'+(esc(p().note)||'<span class="muted">Pin key medications, past operations, upcoming procedures or patient goals here.</span>')+'</p>'+
 '<details '+(expanded?'open':'')+'><summary>Chart summary · Latest recorded entries</summary><small>Copied directly from visits. Review dates and confirm what still applies.</small><div class="highlights">'+cards+'</div></details>'
}
let inlineEdit
// Finish before the destination click runs, without rebuilding the grid under the pointer.
document.addEventListener('click',e=>{
 if(inlineEdit&&!inlineEdit.box.contains(e.target)&&!inlineEdit.finish()){
  e.preventDefault()
  e.stopImmediatePropagation()
 }
},true)
function startInline(target,body,initial,commit){
 const box=document.createElement('div')
 box.className=target.matches('.cell')?'cell inlineEdit':'inlineEdit'
 box.innerHTML=body+'<button type="button" class="done">Done</button>'
 target.replaceWith(box)
 const field=box.querySelector('textarea,input[type=number]')
 field.value=initial||''
 function grow(){
  if(field.tagName==='TEXTAREA'){
   field.style.height='auto'
   field.style.height=(field.scrollHeight+2)+'px'
  }
 }
 function finish(cancel=false,focus=false){
  if(inlineEdit?.box!==box)return true
  if(!cancel&&!field.reportValidity())return false
  inlineEdit=null
  const updated=cancel?null:commit(field.value.trim())
  box.replaceWith(updated||target)
  if(updated)save()
  if(focus)(updated||target).focus({preventScroll:true})
  return true
 }
 inlineEdit={box,finish}
 field.oninput=grow
 box.querySelector('.done').onclick=()=>finish(false,true)
 box.onkeydown=e=>{
  if(e.isComposing)return
  if(e.key==='Escape'||(e.target===field&&e.key==='Enter'&&!e.shiftKey)){
   e.preventDefault()
   finish(e.key==='Escape',true)
  }
  if(e.key==='Tab'){
   const controls=box.querySelectorAll('input,textarea,button,a')
   if(e.target===controls[e.shiftKey?0:controls.length-1]&&!finish(false,true))e.preventDefault()
  }
 }
 grow()
 field.focus({preventScroll:true})
 field.scrollIntoView({block:'nearest',inline:'nearest'})
 return field
}
function editNote(){
 const target=$('brief').querySelector('p'),owner=p()
 if(!target)return
 startInline(target,'<textarea rows="2" id="note" aria-label="Important patient notes"></textarea>',owner.note,value=>{
  if(value===(owner.note||''))return
  owner.note=value
  $('brief').querySelector('button span').textContent=value?'Edit':'Add'
  target.textContent=value
  if(!value)target.innerHTML='<span class="muted">Pin key medications, past operations, upcoming procedures or patient goals here.</span>'
  return target
 })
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
 const selector='[data-field="'+j+'-'+i+'"]'
 if(!grid.querySelector(selector))change(0)
 const target=grid.querySelector(selector)
 let body=''
 if(f)body+=(f.type.startsWith('image/')?'<img class="'+(photo?'tonguePhoto':'file')+'" alt="'+esc(name)+'" src="'+url(f)+'">':'')+'<a download="'+esc(f.name)+'" href="'+url(f)+'">'+esc(f.name)+'</a><label><span><input id="remove" type="checkbox"> Remove attachment</span></label>'
 if(photo||lab)body+='<label>'+(photo?'Choose a saved photo':'Attach a report')+'<input type="file" id="upload" accept="image/jpeg,image/png,image/webp'+(lab?',application/pdf':'')+'"></label>'
 if(photo)body+='<label>Camera<input id="camera" type="file" accept="image/*" capture="environment"></label>'
 const input=i===2?'<input type="number" min="0" max="10" aria-label="Pain score (0–10)" placeholder="0–10" id="value">':'<textarea rows="1" aria-label="'+name+'" id="value" placeholder="Enter notes…"></textarea>'
 if(prev)body+='<button id="copy" type="button">Use previous entry</button>'
 const field=startInline(target,input+body,v.values[i],value=>{
  const file=$('camera')?.files[0]||$('upload')?.files[0],remove=$('remove')?.checked
  if(value===(v.values[i]||'')&&!file&&!remove)return
  v.values[i]=value
  if(remove)delete v.files[i]
  if(file)v.files[i]=file
  const template=document.createElement('template')
  template.innerHTML=chartCell(v,j,i)
  const updated=template.content.firstElementChild
  queueMicrotask(()=>{
   if(['Current medications','Allergies','Medical history','Notes & follow-up'].includes(name))showBrief(true)
   lucide.createIcons()
  })
  return updated
 })
 if(prev)$('copy').onclick=()=>{field.value=prev;field.oninput();field.focus()}
}


// Appointments belong to the patient and share the existing local chart store.
const services=['Acupuncture','TCM consultation','Herbal consultation','Cupping']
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
function navigate(calendar){
 history.pushState(null,'',calendar?'#schedule':location.pathname)
 route()
}
function route(){
 const publicPage=isPublic()
 document.querySelector('header').hidden=publicPage
 $('booking').hidden=!publicPage
 if(publicPage){$('chart').hidden=$('schedule').hidden=true;patientPage();return}
 const calendar=location.hash==='#schedule'
 $('schedule').hidden=!calendar
 $('chart').hidden=calendar
 $('calendarBtn').classList.toggle('active',calendar)
 document.title='Meridian TCM Clinician Portal · '+(calendar?'Schedule':'Patient chart')
 if(calendar)calendarView()
 else {change(0);latest()}
}
window.onhashchange=()=>{if(records){if(inlineEdit&&!inlineEdit.finish())return;modal.close();route()}}
function jump(day,one=daily){selectedDay=day;daily=one;calendarView()}
let practitioner=0
function calendarView(){
 const first=monday(),days=Array.from({length:7},(_,i)=>offset(first,i))
 const list=appointments().filter(a=>(a.clinician||0)===practitioner).filter(a=>daily?a.day===selectedDay:days.includes(a.day))
 const live=list.filter(active)
 const heading=daily?date(selectedDay):date(first).split(',')[0]+' – '+date(days[6])
 const control=(name,fn,content)=>'<button aria-label="'+name+'" onclick="'+fn+'">'+content+'</button>'
 const arrow=n=>control(n<0?'Previous':'Next','jump(offset(selectedDay,'+n*(daily?1:7)+'))',icon(n<0?'chevron-left':'chevron-right'))
 let html='<div class="title flex wrap"><div><h1>Schedule</h1><small>'+live.length+' appointments · '+live.filter(a=>a.state==='Completed').length+' completed</small></div><a class="end" href="#book">Patient booking</a><button class="primary" onclick="book()">'+icon('plus')+' New appointment</button></div>'+
 '<div class="calbar flex wrap"><select aria-label="Clinician" onchange="practitioner=+this.value;calendarView()">'+options(team.map(t=>t[0]),practitioner)+'</select>'+control('Today','jump(today())','Today')+arrow(-1)+arrow(1)+'<h2>'+heading+'</h2><input class="end" aria-label="Go to date" type="date" value="'+selectedDay+'" onchange="if(this.value)jump(this.value)">'+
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
  const item={clinician:practitioner,id:id||crypto.randomUUID(),day:$('when').value,start:h*60+m,duration:durations[+$('length').value],service:+$('service').value,state:choices[+$('state').value],note:$('memo').value.trim()}
  const warn=t=>$('warning').textContent=t
  if(item.start+item.duration>1440)return warn('Choose a time that finishes by midnight.')
  const clash=appointments().find(b=>(b.clinician||0)===practitioner&&b.id!==id&&active(b)&&b.day===item.day&&b.start<item.start+item.duration&&item.start<b.start+b.duration)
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
 openForm(r.name,staffIntake(a)+'<div>'+date(a.day)+' · '+clock(a.start)+' – '+clock(a.start+a.duration)+'</div><div>'+services[a.service]+' · '+a.state+'</div><div class="booknote">'+esc(a.note)+'</div>'+
 (active(a)?'<button type="button" class="primary" id="startVisit">'+(linked(id)?'Open consultation':'Start consultation')+'</button>':'')+
 '<button type="button" id="seeChart">Patient chart</button><button type="button" id="revise">Edit / reschedule</button>'+
 (active(a)&&!linked(id)&&a.state!=='Completed'?'<button type="button" class="danger" id="cancelBooking">Cancel appointment</button>':''),null)
 $('revise').onclick=()=>book(id)
 $('seeChart').onclick=()=>{modal.close();patient=index;navigate(false)}
 if($('cancelBooking'))$('cancelBooking').onclick=()=>openForm('Cancel appointment?','<div>'+esc(r.name)+' · '+date(a.day)+' · '+clock(a.start)+'</div>',()=>{a.state='Cancelled';jump(a.day,true)},'Confirm cancellation')
 if($('startVisit'))$('startVisit').onclick=()=>{
  let v=linked(id)
  if(!v){
   v={day:a.day,type:a.visitType||(a.service===1||!r.visits.length?'Initial consultation':'Follow-up'),values:[],files:{},booking:id}
   r.visits.push(v);r.visits.sort((x,y)=>x.day.localeCompare(y.day))
   if(a.state!=='Completed')a.state='In progress'
   save()
  }
  modal.close();patient=index;navigate(false)
  grid.querySelectorAll('.column')[r.visits.indexOf(v)].scrollIntoView({inline:'end',block:'nearest'})
 }
}

// Patient booking demo. Shifts are in device-local time, with a midday break.
const team=[
 ['Iris Lin','Acupuncture · English, Mandarin',9,17,0],
 ['Noah Kim','Herbal medicine · English, Korean',10,18,1],
 ['Amelia Chan','Acupuncture · English, Cantonese',8,16,2],
 ['Daniel Park','Cupping · English, Korean',9,18,3],
 ['Sofia Reyes','Herbal medicine · English, Spanish',10,19,4],
 ['Mina Patel','Acupuncture · English, Hindi',8,17,5]
]
const treatments=['Acupuncture','TCM consultation','Herbal consultation','Cupping']
const visitKinds=['Initial consultation','Follow-up']
const questions=[
 ['What brings you in, and when did it start?','What would you like to achieve?','Any medications, supplements or allergies?','Any relevant surgeries, conditions or planned procedures?'],
 ['How did you feel after your last treatment?','What symptoms have changed since then?','Any changes to medications, allergies or health?','What would you like to focus on today?']
]
const isPublic=()=>/^#(book|confirmation|intake)(\/|$)/.test(location.hash)
let draft={kind:0,service:0,clinician:0,day:today(),start:null,name:'',email:''}
const minutes=()=>[60,45,45,30][draft.service]+(draft.kind?0:15)
const readable=d=>localDay(d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'})
const timeLabel=m=>(Math.floor(m/60)%12||12)+':'+String(m%60).padStart(2,'0')+(m<720?' AM':' PM')
function spots(day,c=draft.clinician){
 const [,,begin,end,off]=team[c],dow=localDay(day).getDay()
 if(dow===off||dow===(off+1)%7||day<today()||day>offset(today(),89))return []
 const busy=appointments().filter(a=>(a.clinician||0)===c&&a.day===day&&active(a))
 const result=[]
 for(let t=begin*60;t+minutes()<=end*60;t+=30){
  if(t<780&&t+minutes()>720||new Date(day+'T'+clock(t))<=new Date())continue
  if(!busy.some(a=>a.start<t+minutes()&&t<a.start+a.duration))result.push(t)
 }
 return result
}
function nextDay(c){
 for(let i=0;i<90;i++){
  const d=offset(today(),i)
  if(spots(d,c).length)return d
 }
}
function choosePerson(i){
 draft.clinician=i;draft.day=nextDay(i)||today();draft.start=null;go('time')
}
function repeatBooking(id){
 const prior=findBooking(id)
 draft={kind:1,service:prior.service,clinician:prior.clinician,day:today(),start:null,previous:id}
 go('visit')
}
function go(step){location.hash='book/'+step}
function summary(a){
 return '<div class="receipt"><b>'+readable(a.day)+'</b><div>'+timeLabel(a.start)+' – '+timeLabel(a.start+a.duration)+' · '+a.duration+' min</div><hr>'+team[a.clinician][0]+'<br>'+treatments[a.service]+' · '+a.visitType+'</div>'
}
function staffIntake(a){
 if(!a.visitType)return ''
 return '<div><strong>'+team[a.clinician][0]+' · '+a.visitType+'</strong><br>'+esc(a.email)+'</div>'+
 (a.answers?'<details open><summary>Patient intake</summary>'+questions[visitKinds.indexOf(a.visitType)].map((q,i)=>'<p class="booknote"><b>'+q+'</b><br>'+esc(a.answers[i]||'No answer')+'</p>').join('')+'</details>':'<small>Intake pending</small>')
}
function patientPage(){
 if(location.hash==='#book')draft.previous=null
 const [path,part]=location.hash.split('/')
 const steps=['visit','clinician','time','review']
 let step=steps.includes(part)?part:'visit'
 if(step==='review'&&draft.start===null)step='time'
 const n=steps.indexOf(step)
 document.title='Meridian · Book an appointment'
 const main=$('booking')
 const shell=(title,content,progress=true)=>{
  main.innerHTML='<div class="portalTop"><img src="'+document.querySelector('.brand img').src+'" width="38" height="38"><b>Meridian</b><small class="end">Patient booking</small></div><aside>Demo only · Use fictional details. Bookings stay in this browser.</aside>'+
  (progress?'<div class="progress">'+steps.map((s,i)=>'<i class="'+(i<=n?'lit':'')+'"></i>').join('')+'</div><div class="flex">'+(n?'<button class="back" onclick="go(&quot;'+steps[n-1]+'&quot;)">‹ Back</button>':'')+'<small class="end">Step '+(n+1)+' of 4</small></div>':'')+
  '<h1>'+title+'</h1>'+content
  lucide.createIcons();window.scrollTo(0,0)
 }
 const restart='<a href="#book" onclick="draft.previous=null;draft.start=null">Book another appointment</a>'
 if(path!=='#book'){
  const a=appointments().find(b=>b.id===part&&b.visitType)
  if(!a||!active(a))return shell('Appointment unavailable','<p>This link is only available in the original browser for an active appointment.</p>'+restart,false)
  const kind=visitKinds.indexOf(a.visitType)
  if(path==='#confirmation'){
   shell('Appointment confirmed','<p>Your demo appointment is saved on this device. No email was sent.</p>'+summary(a)+
   '<h2>'+(a.answers?'Intake submitted':'Before your visit')+'</h2><p>'+(a.answers?'Your answers are attached to this appointment.':'Four short questions for your '+(kind?'follow-up':'first visit')+'. You can bookmark this page and return later in this browser.')+'</p>'+
   '<a class="primary cta" href="#intake/'+a.id+'">'+(a.answers?'Review intake':'Complete '+(kind?'follow-up':'initial visit')+' intake')+' →</a><button class="back" style="display:block;margin:18px auto 0" onclick="repeatBooking(&quot;'+a.id+'&quot;)">Book a follow-up with this record</button>'+restart,false)
  }else{
   shell(kind?'Follow-up intake':'Initial visit intake','<p>'+readable(a.day)+' · '+team[a.clinician][0]+'</p><form id="answers">'+questions[kind].map((q,i)=>'<label>'+q+(i?' (optional)':'')+'<textarea rows="3" maxlength="1200" '+(i?'':'required')+'>'+esc(a.answers?.[i])+'</textarea></label>').join('')+'<button class="primary">Submit intake</button></form><a href="#confirmation/'+a.id+'">Back to confirmation</a>',false)
   $('answers').onsubmit=e=>{
    e.preventDefault()
    const values=Array.from(e.target.querySelectorAll('textarea'),el=>el.value.trim())
    if(!values[0])return e.target.querySelector('textarea').focus()
    findBooking(a.id).answers=values
    e.submitter.disabled=true
    save(()=>location.hash='confirmation/'+a.id)
   }
  }
  return
 }
 if(n===0){
  shell('Book an appointment','<p>Choose your visit and treatment. Initial visits include 15 extra minutes.</p><div class="split">'+['Initial visit','Follow-up'].map((v,i)=>'<button aria-pressed="'+(i===draft.kind)+'" onclick="draft.kind='+i+';patientPage()">'+v+'</button>').join('')+'</div><h2>Treatment type</h2>'+
  treatments.map((t,i)=>'<button class="choice" aria-pressed="'+(draft.service===i)+'" onclick="draft.service='+i+';patientPage()"><span class="symbol">'+icon(['activity','clipboard-list','sprout','circle-dot'][i])+'</span><b>'+t+'</b><small class="end">'+([60,45,45,30][i]+(draft.kind?0:15))+' min</small></button>').join('')+
  '<button class="primary cta" onclick="draft.start=null;go(&quot;clinician&quot;)">Choose a clinician →</button>')
 }else if(n===1){
  shell('Choose a clinician','<p>'+treatments[draft.service]+' · '+minutes()+' min</p>'+team.map(([name,focus],i)=>{
   const d=nextDay(i)
   return '<button class="choice" '+(d?'':'disabled')+' onclick="choosePerson('+i+')"><span class="avatar">'+name.split(' ').map(w=>w[0]).join('')+'</span><span><b>'+name+'</b><small>'+focus+'</small><small class="avail">'+(d?'Next · '+readable(d).split(', 20')[0]+' at '+timeLabel(spots(d,i)[0]):'No openings')+'</small></span><span class="end">›</span></button>'
  }).join(''))
 }else if(n===2){
  const d=draft.day,first=offset(today(),Math.floor((localDay(d)-localDay(today())+3600000)/604800000)*7)
  const times=spots(d)
  shell('Choose a time','<p>'+team[draft.clinician][0]+' · '+treatments[draft.service]+' · '+minutes()+' min</p><div class="flex"><button aria-label="Previous week" '+(first<=today()?'disabled':'')+' onclick="moveDay(-7)">‹</button><input aria-label="Appointment date" type="date" value="'+d+'" min="'+today()+'" max="'+offset(today(),89)+'" onchange="if(this.value&&this.validity.valid){draft.day=this.value;patientPage()}"><button aria-label="Next week" '+(offset(first,7)>offset(today(),89)?'disabled':'')+' onclick="moveDay(7)">›</button></div><div class="dates">'+Array.from({length:7},(_,i)=>{
   const day=offset(first,i)
   return '<button aria-pressed="'+(d===day)+'" '+(spots(day).length?'':'disabled')+' onclick="draft.day=&quot;'+day+'&quot;;patientPage()">'+localDay(day).toLocaleDateString('en-US',{weekday:'short'})+'<b>'+localDay(day).getDate()+'</b></button>'
  }).join('')+'</div><h2>'+readable(d)+'</h2><p>Local time · '+Intl.DateTimeFormat().resolvedOptions().timeZone+'</p><div class="times">'+times.map(m=>'<button onclick="draft.start='+m+';go(&quot;review&quot;)">'+timeLabel(m)+'</button>').join('')+'</div>'+(!times.length?'<p>No openings. Select another date.</p>':''))
 }else{
  const a={day:draft.day,clinician:draft.clinician,start:draft.start,duration:minutes(),service:draft.service,visitType:visitKinds[draft.kind],state:'Confirmed',note:''}
  shell('Review your appointment',summary(a)+(draft.previous&&draft.kind?'<p>Enter the same demo name and email as before to keep visits together. Different details create a new record.</p>':'')+'<form id="confirmForm" autocomplete="off"><label>Fictional full name<input required maxlength="80" pattern=".*\\S.*" id="guest" value="'+esc(draft.name)+'"></label><label>Demo email<input type="email" required maxlength="150" id="contact" placeholder="name@example.com" value="'+esc(draft.email)+'"></label><small>No emails will be sent.</small><button class="primary">Confirm appointment</button></form>')
  $('confirmForm').onsubmit=e=>{
   e.preventDefault()
   if(!spots(a.day).includes(a.start)){alert('That time is unavailable. Choose another opening.');go('time');return}
   a.email=$('contact').value.trim();a.id=crypto.randomUUID()
   const previous=draft.previous&&appointments().find(b=>b.id===draft.previous)
   if(previous&&draft.kind&&records[previous.index].name===$('guest').value.trim()&&previous.email===a.email)records[previous.index].bookings.push(a)
   else records.push({name:$('guest').value.trim(),visits:[],bookings:[a]})
   draft.previous=null
   e.submitter.disabled=true
   save(()=>{draft.start=null;location.replace('#confirmation/'+a.id)})
  }
 }
}
function moveDay(n){
 draft.day=offset(draft.day,n)
 if(draft.day>offset(today(),89))draft.day=offset(today(),89)
 patientPage()
}

// Browser-only runtime for fictional records. Never included in the shared UI package.
let db
function seedCalendar(){
 records=[{note:'Left hip surgery in 2022. Preparing for a hiking trip in March. Confirm medication list at next visit.',name:'Olivia Chen',dob:'1988-04-16',visits:['2026-11-10','2026-11-24','2026-12-08'].map((day,i)=>({day,type:i?'Follow-up':'Initial consultation',values:rows.map(r=>r[i+2]||''),files:{}}))}]
 const names=['Maya Patel','James Liu','Elena Ruiz','Noah Park','Sophie Reed','Alex Kim','Leo Grant','Nina Wu']
 records.push(...names.map(name=>({name,visits:[]})))
 const start=monday()
 ;[[0,9,0,0],[0,10.5,1,1],[0,13,2,2],[0,15,3,0],[1,9.5,4,0],[1,12,5,3],[1,14,6,1],[2,8.5,7,2],[2,11,8,0],[2,14.5,3,3],[3,10,2,0],[3,13,6,2],[4,9,1,0],[4,10.5,7,1],[4,14,4,0],[5,11,5,0]].forEach(([d,h,i,service],k)=>{
  ;(records[i].bookings??=[]).push({id:crypto.randomUUID(),day:offset(start,d),start:h*60,duration:[60,90,60,45][service],service,state:k%3?'Confirmed':'Booked',note:''})
 })
}

const req=indexedDB.open('meridian-demo',1)
req.onupgradeneeded=()=>req.result.createObjectStore('charts')
req.onsuccess=()=>{db=req.result;let read=db.transaction('charts').objectStore('charts').get(1);read.onsuccess=()=>{if(read.result)records=read.result;else seedCalendar();revision=records[0].revision||0;route()};read.onerror=fail}
req.onerror=fail
function fail(){$('status').textContent='Storage error';alert('Local storage failed. Changes may be lost.')}
let revision=0
const changes=new BroadcastChannel('meridian-bookings')
changes.onmessage=()=>{if(!modal.open&&!inlineEdit&&!isPublic())location.reload()}
function save(done){
 const t=db.transaction('charts','readwrite'),store=t.objectStore('charts'),request=store.get(1)
 let stale=false
 request.onsuccess=()=>{
  if((request.result?.[0].revision||0)!==revision){stale=true;t.abort();return}
  records[0].revision=++revision
  store.put(records,1)
 }
 $('status').textContent='Saving…'
 t.oncomplete=()=>{$('status').textContent='Saved locally';changes.postMessage('saved');if(done)done()}
 t.onabort=()=>{if(stale){alert('The schedule changed in another tab. Your change was not saved. Please try again.');location.reload()}else fail()}
}
