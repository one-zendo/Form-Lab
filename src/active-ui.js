(function(root){
'use strict';
function connect({shell,getData,perform}){
 const dialog=document.createElement('dialog');dialog.id='active-paper';dialog.setAttribute('aria-label','Active workout');dialog.dataset.surface='card';shell.append(dialog);
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const button=(label,fn,variant)=>{const b=node('button',label);b.type='button';if(variant){b.dataset.surface='button';b.dataset.variant=variant;}b.onclick=fn;return b;};
 const header=node('header',undefined,'active-header'),body=node('div',undefined,'active-body'),footer=node('footer',undefined,'active-footer'),status=node('div',undefined,'active-status');status.setAttribute('role','status');dialog.append(header,body,footer,status);
 const collapsed=new Set();let queue=Promise.resolve();
 function fit(){const r=shell.getBoundingClientRect(),c=getComputedStyle(shell),n=k=>parseFloat(c.getPropertyValue(k))||0,m=n('--margin'),top=Math.max(n('--safeT'),n('--top'));Object.assign(dialog.style,{left:r.left+n('--safeL')+m+'px',top:r.top+top+m+'px',width:Math.max(1,r.width-n('--safeL')-n('--safeR')-2*m)+'px',height:Math.max(1,r.height-top-n('--safeB')-2*m)+'px'});}
 function act(action,refresh=true){queue=queue.then(async()=>{status.textContent='';try{await perform(action);if(refresh)render();return true;}catch(e){status.textContent=e.message||'Unable to save workout';if(!dialog.open){const target=document.getElementById('routine-management-status');if(target)target.textContent=status.textContent;}return false;}});return queue;}
 function start(routine){if(getData()?.formSession){render();return;}collapsed.clear();return act({type:'start',routineId:routine?.id??null,id:crypto.randomUUID()});}
 function time(ms){const sec=Math.floor(Math.max(0,ms)/1000);return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');}
 function tick(){const s=getData()?.formSession;if(!s||!dialog.open)return;const now=Date.now(),elapsed=(s.pausedAt??now)-Date.parse(s.start_time)-s.pausedMs;header.querySelector('output').textContent=time(elapsed);footer.querySelector('output').textContent=time(s.pausedAt===null?s.restUntil-now:s.restRemaining);}
 function render(){const data=getData(),s=data?.formSession;if(!s){if(dialog.open)dialog.close();delete shell.dataset.activeWorkout;return;}
 const scroll=body.scrollTop,focus=document.activeElement?.dataset.activeFocus;header.replaceChildren();body.replaceChildren();footer.replaceChildren();
 const send=(type,fields={})=>act({type,id:s.id,...fields});
 const title=node('div'),h=node('h2',FormMuscles.cleanTitle(s.title));h.dataset.type='page-headline';const count=s.exercises.flatMap(e=>e.sets);title.append(h,node('output'),node('small',' · '+count.filter(t=>t.completed).length+' / '+count.length+' sets'));header.append(title,button('Finish',()=>send('finish'),'primary'));
 for(const [i,e] of s.exercises.entries()){
 const card=node('article');card.dataset.surface='card';card.dataset.padding='compact';card.dataset.contentStack='';
 const bar=node('div',undefined,'active-exercise-bar'),name=node('h3',FormMuscles.cleanTitle(e.title));name.dataset.type='card-title';name.classList.add('exercise-media-heading');name.prepend(FormExerciseCatalog.thumbnail(e));const toggle=button('',()=>{collapsed.has(i)?collapsed.delete(i):collapsed.add(i);render();});toggle.dataset.activeFocus=i+'-toggle';toggle.setAttribute('aria-expanded',String(!collapsed.has(i)));toggle.setAttribute('aria-label','Toggle '+e.title);toggle.append(FormIcons.create(collapsed.has(i)?'chevron-down':'chevron-up'));bar.append(name,toggle);card.append(bar,node('small','Rest '+time((e.rest_seconds||0)*1000)+' · '+e.sets.filter(t=>t.completed).length+'/'+e.sets.length+' sets'));
 if(!collapsed.has(i)){const table=node('div',undefined,'active-table');for(const x of ['Set','Previous','kg','Reps',''])table.append(node('small',x));
 const previous=[...data.workouts].sort((a,b)=>Date.parse(b.start_time)-Date.parse(a.start_time)).flatMap(w=>w.exercises).find(x=>e.exercise_template_id?x.exercise_template_id===e.exercise_template_id:x.title===e.title);
 for(const [j,t] of e.sets.entries()){
 table.append(node('span',String(j+1)),node('small',previous?.sets[j]?String(previous.sets[j].weight_kg??'—')+' × '+String(previous.sets[j].reps??'—'):'—'));
 const fields=[];for(const [label,val] of [['Weight',t.weight_kg],['Reps',t.reps]]){const wrap=node('label',undefined,'active-field');wrap.dataset.surface='input';const input=node('input');input.type='number';input.min='0';input.step=label==='Reps'?'1':'any';input.value=val??'';input.disabled=s.pausedAt!==null;input.setAttribute('aria-label',e.title+' set '+(j+1)+' '+label);input.dataset.activeFocus=i+'-'+j+'-'+label;wrap.append(input);table.append(wrap);fields.push(input);}
 const values=()=>({exercise:i,set:j,weight:fields[0].value===''?null:Number(fields[0].value),reps:fields[1].value===''?null:Number(fields[1].value)});
 for(const input of fields)input.addEventListener('change',()=>act({type:'edit',id:s.id,...values()},false));
 const check=button('',()=>send('complete',values()));check.dataset.surface='circle';check.dataset.variant='selection';check.className='active-check';check.setAttribute('aria-pressed',String(t.completed));check.setAttribute('aria-label',(t.completed?'Undo':'Complete')+' set '+(j+1));check.disabled=s.pausedAt!==null;check.dataset.activeFocus=i+'-'+j+'-check';check.append(FormIcons.create('check'));table.append(check);
 }card.append(table);const add=button('Add set',()=>send('addSet',{exercise:i}));add.disabled=s.pausedAt!==null;card.append(add);}body.append(card);}
 body.append(FormExerciseCatalog.attribution());const add=node('form',undefined,'active-add'),input=node('input');input.placeholder='Exercise name';input.setAttribute('aria-label','Exercise name');input.required=true;const submit=node('button','Add exercise');submit.type='submit';submit.dataset.surface='button';submit.dataset.variant='secondary';add.append(input,submit);add.onsubmit=e=>{e.preventDefault();send('addExercise',{title:input.value});};body.append(add);
 const timer=node('div',undefined,'active-timer');timer.dataset.surface='card';timer.dataset.padding='compact';const info=node('div');info.append(node('small','Rest timer'),node('output'));timer.append(info,button(s.pausedAt===null?'Pause':'Resume',()=>send(s.pausedAt===null?'pause':'resume')),button('Skip',()=>send('skip')));footer.append(timer,button('Discard workout',()=>{if(confirm('Discard this workout?'))send('cancel');}));
 fit();shell.dataset.activeWorkout='true';if(!dialog.open)dialog.showModal();body.scrollTop=scroll;if(focus)[...dialog.querySelectorAll('[data-active-focus]')].find(n=>n.dataset.activeFocus===focus)?.focus({preventScroll:true});tick();
 }
 dialog.addEventListener('cancel',e=>e.preventDefault());addEventListener('labgeometry',fit);setInterval(tick,1000);return {start,render};
}
root.FormActiveUI={connect};
})(globalThis);
