// Clock is fixed at the protected reference capture time (run 46295504214; reference re-pinned to Build 236 run 47023336762 captured with the same fixed clock) so date-dependent analytics content
// cannot change card heights between capture and comparison.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFile,mkdir,writeFile}=require('node:fs/promises');
const {resolve,extname,sep}=require('node:path');
const {chromium,webkit}=require('playwright');
const {refs}=require('../src/hardware.js');
const {fresh,storageKeys}=require('../src/demo-data.js');
const root=resolve(__dirname,'..'),out=resolve(root,'baseline-output');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const fixture=fresh();fixture.routines=fixture.routines.slice(0,2);
const key=storageKeys('personal').data;
// Every screen is captured before comparison so a single run yields a complete artifact; all mismatches are reported together.
let mismatches=[];
async function capture(page,stem,selectors){
 const rects={};
 for(const selector of selectors){const item=page.locator(selector).first();await item.waitFor({state:'visible',timeout:10000});const bounds=await item.boundingBox();assert.ok(bounds&&bounds.width>0&&bounds.height>0,selector);rects[selector]=bounds;}
 await page.screenshot({path:resolve(out,stem+'.png'),animations:'disabled'});
 await writeFile(resolve(out,stem+'.json'),JSON.stringify(rects,null,2));
 if(process.env.FORM_BASELINE_REFERENCE){let expected;try{expected=JSON.parse(await readFile(resolve(root,process.env.FORM_BASELINE_REFERENCE,stem+'.json'),'utf8'));}catch{mismatches.push(stem+': no reference capture');return;}if(JSON.stringify(Object.keys(rects))!==JSON.stringify(Object.keys(expected))){mismatches.push(stem+': selector set differs');return;}for(const [selector,bounds] of Object.entries(rects))for(const axis of ['x','y','width','height'])if(!(Math.abs(bounds[axis]-expected[selector][axis])<=1))mismatches.push(stem+' '+selector+' '+axis+': '+bounds[axis]+' vs '+expected[selector][axis]);}
}
for(const [engineName,engine] of Object.entries({chromium,webkit}))test(engineName+' FORM baseline',async t=>{
 await mkdir(out,{recursive:true});
 const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname),file=path===root?resolve(root,'index.html'):path;if(!file.startsWith(root+sep))throw Error('outside root');res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await engine.launch();for(const [id,ref] of Object.entries(refs))for(const [env,[width,height]] of [['Native',ref.full],['Safari',ref.safari]])await t.test(id+' '+env,async()=>{
 mismatches=[];const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});await page.clock.setFixedTime(new Date(process.env.FORM_BASELINE_TIME||'2026-11-29T18:31:20Z'));const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const stem=engineName+'-'+id+'-'+env;
 try{
 await page.addInitScript(({key,fixture,angle})=>{Object.defineProperty(screen,'orientation',{value:Object.assign(new EventTarget(),{angle}),configurable:true});localStorage.setItem('form.training.mode.v1','personal');localStorage.setItem(key,JSON.stringify(fixture));},{key,fixture,angle:id==='FL1'?90:id==='FL2'?270:0});
 await page.goto('http://127.0.0.1:'+server.address().port);
 assert.equal(await page.locator('#shell').getAttribute('data-profile'),id);assert.equal(await page.locator('#shell').getAttribute('data-env'),env);
 await capture(page,stem+'-progress',['#shell','#shell>header','#headline','#scroll','#shell>nav','#today-card','#progress-strength','#progress-calendar']);
 await page.locator('nav [data-nav=Workouts]').click();
 await capture(page,stem+'-workouts',['#shell>header','#scroll','#shell>nav','#routine-grid','.routine-start']);
 await page.getByRole('button',{name:/^Open routine:/}).first().click();
 await capture(page,stem+'-routine',['#routine-grid','.routine-start','.routine-preview-edit']);
 await page.locator('.routine-preview-edit').first().click();
 await capture(page,stem+'-editor',['#routine-paper','.routine-paper-content']);
 await page.keyboard.press('Escape');await page.locator('#routine-paper').waitFor({state:'hidden'});
 await page.locator('.routine-start').first().click();
 await capture(page,stem+'-active',['#active-paper']);
 assert.deepEqual(errors,[]);
 const found=mismatches;mismatches=[];assert.deepEqual(found,[],found.join('\n'));
 }finally{await writeFile(resolve(out,stem+'-errors.json'),JSON.stringify(errors));await page.close();}
 });}finally{await browser?.close();await new Promise(r=>server.close(r));}
});
