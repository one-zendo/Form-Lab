// Profile settings across all ten configurations; unit preference round trip through a real workout.
const {test}=require('node:test');const assert=require('node:assert/strict');const {chromium,webkit}=require('playwright');
const {fresh,storageKeys}=require('../src/demo-data.js');const {startServer,configurations,seed,offline}=require('./helpers.cjs');
const key=storageKeys('personal').data,initial=fresh();initial.routines=initial.routines.slice(0,1);
const entries={'form.training.mode.v1':'personal',[key]:JSON.stringify(initial),'form.preferences.v1':'{"name":"Existing user"}'};
async function open(page,origin,angle){await offline(page);await seed(page,{angle,entries});await page.goto(origin);await page.locator('nav').getByRole('button',{name:'Profile',exact:true}).click();}
for(const [name,engine] of Object.entries({chromium,webkit}))test(name+' settings',async t=>{
 const server=await startServer(),browser=await engine.launch();
 try{
  for(const c of configurations)await t.test(c.id+' '+c.env,async()=>{
   const page=await browser.newPage({viewport:{width:c.width,height:c.height},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   try{await open(page,server.origin,c.angle);
    for(const [row,title] of [['#units-open','Units'],['#rest-open','Rest timer'],['#about-open','About']]){
     await page.locator(row).click();assert.equal(await page.locator('#headline').textContent(),title);
     assert.equal(await page.locator('nav [data-nav=Profile]').getAttribute('aria-current'),'page');
     for(const b of await page.locator('div[data-page="'+title+'"] .settings-row').all()){const box=await b.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=c.width+0.5);}
     await page.locator('div[data-page="'+title+'"] [data-back]').click();}
    assert.deepEqual(errors,[]);}finally{await page.close();}});
  await t.test('unit, rest and toggles persist and drive the workout',async()=>{
   const page=await browser.newPage({viewport:{width:382,height:678},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   try{await open(page,server.origin,0);
    await page.locator('#units-open').click();await page.getByRole('button',{name:'Pounds (lb)'}).click();
    await page.locator('div[data-page=Units] [data-back]').click();assert.equal(await page.locator('#units-value').textContent(),'lb');
    await page.locator('#rest-open').click();await page.getByRole('button',{name:'2:00',exact:true}).click();
    await page.getByRole('switch',{name:/Keep screen on/}).uncheck();
    const prefs=await page.evaluate(()=>JSON.parse(localStorage.getItem('form.preferences.v1')));
    assert.deepEqual(prefs,{name:'Existing user',unit:'lb',restSeconds:120,keepAwake:false});
    await page.reload();await page.locator('nav').getByRole('button',{name:'Workouts',exact:true}).click();
    await page.locator('.routine-start').first().click();const paper=page.locator('#active-paper');await paper.waitFor();
    const ex=initial.routines[0].exercises[0].title;
    await paper.getByLabel(ex+' set 1 Weight').first().fill('100');await paper.getByLabel(ex+' set 1 Reps').first().fill('5');
    await paper.locator('.active-check').first().click();await paper.locator('.active-check[aria-pressed=true]').waitFor();
    const set=(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)).formSession.exercises[0].sets[0];
    assert.ok(Math.abs(set.weight_kg-45.359237)<1e-6);assert.equal(await paper.getByLabel(ex+' set 1 Weight').first().inputValue(),'100');
    await paper.getByRole('button',{name:'Finish'}).click();const summary=page.locator('#workout-summary');await summary.waitFor();
    assert.match(await summary.textContent(),/500 lb/);assert.deepEqual(errors,[]);
   }finally{await page.close();}});
 }finally{await browser.close();await server.close();}});
