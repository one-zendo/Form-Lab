const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('src/style.css','utf8');test('reset only exposes Home and Profile with submenus',()=>{assert.deepEqual([...html.matchAll(/data-page="([^"]+)"/g)].map(m=>m[1]),['Home','Profile','Username','Diagnostics']);assert.match(html,/Training performance/);assert.match(html,/Training consistency/);assert.match(html,/form-build" content="110"/);assert.equal(JSON.parse(fs.readFileSync('version.json')).build,110);assert.doesNotMatch(css,/border-radius/);assert.match(css,/--card-radius:24px/);assert.match(css,/--button-radius:16px/);});test('shared curve and hardware profiles',()=>{const {curve}=require('../src/corners.js');assert.match(curve(100,100,24,.5,.38,1.25),/^M 29.875 0.5/);const H=require('../src/hardware.js');assert.equal(H.detect(594,466,90).id,'FL1');assert.equal(H.detect(594,466,270).id,'FL2');});
 test('approved global tokens have one CSS owner and curve consumes them',()=>{const js=fs.readFileSync('src/corners.js','utf8');const values={'card-radius':'24px','button-radius':'16px','curve-ratio':'.38','curve-multiplier':'1.25','outline-width':'1px','compact':'36px','standard':'48px','large':'56px','input':'54px','target':'44px','card-padding':'16px','inset':'calc(var(--card-padding) + var(--outline-width))'};const root=css.match(/^:root\{([^}]+)\}/)[1];for(const [key,value] of Object.entries(values)){const pattern=new RegExp('--'+key+':([^;}]*)','g');const entries=[...css.matchAll(pattern)];assert.equal(entries.length,1,key+' must have one declaration');assert.equal(entries[0][1],value,key);assert.ok(root.includes('--'+key+':'+value),key+' must be global');}for(const key of ['card-radius','button-radius','curve-ratio','curve-multiplier','outline-width'])assert.ok(js.includes("'--"+key+"'"),key+' consumed by renderer');assert.doesNotMatch(js,/\b1\.25\b|=\.38\b/);const {curve}=require('../src/corners.js');const number=key=>parseFloat(values[key]);const args=[100,100,number('card-radius'),number('outline-width')/2,number('curve-ratio'),number('curve-multiplier')];const path=curve(...args);assert.match(path,/^M 29.875 0.5/);assert.notEqual(curve(...args.slice(0,5),1),path);assert.notEqual(curve(...args.slice(0,4),.5,args[5]),path);assert.equal(curve(...args.slice(0,5)),'');assert.equal((css.match(/padding:var\(--inset\)/g)||[]).length,1);});

test('surface families share explicit geometry and fractional dimensions',()=>{
const {surfacePath,capsule}=require('../src/corners.js');
const t={card:24,button:16,ratio:.38,multiplier:1.25,outline:1};
const c=surfacePath('card',150.25,80.75,t);
assert.equal(c,surfacePath('input',150.25,80.75,t));
assert.equal(c,surfacePath('settings',150.25,80.75,t));
assert.match(c,/^M 29.875 0.5/);
assert.ok(c.includes('149.75'));
for(const height of [36,48,56]){
 const path=surfacePath('button',120.5,height,t);
 assert.equal(path,surfacePath('button',120.5,height,{...t,stroke:'none',variant:'primary'}));
 assert.equal(path,surfacePath('button',120.5,height,{...t,stroke:'visible',variant:'secondary'}));
 assert.equal(path,surfacePath('button',120.5,height,{...t,selected:true}));
 assert.match(path,height===36?/^M 18 0.5/:/^M 19.875 0.5/);
}
assert.notEqual(c,surfacePath('card',151.25,80.75,t));
assert.equal(surfacePath('circle',48,48,t),capsule(48,48,.5));
assert.equal(surfacePath('capsule',120,48,t),capsule(120,48,.5));
assert.equal(surfacePath('capsule',48,120,t),capsule(48,120,.5));
assert.equal(surfacePath('circle',48,49,t),'');
assert.equal(surfacePath('unknown',100,100,t),'');
assert.equal(surfacePath('card',0,80,t),'');
assert.equal(surfacePath('card',100,100,{...t,outline:NaN}),'');
assert.equal(capsule(Infinity,48,.5),'');
const js=fs.readFileSync('src/corners.js','utf8');
assert.match(js,/getBoundingClientRect\(\)/);assert.doesNotMatch(js,/offsetWidth|offsetHeight/);
assert.match(js,/getComputedStyle\(document.documentElement\)/);
assert.match(js,/MutationObserver/);assert.match(js,/unobserve/);
assert.match(css,/\[data-surface=button\]\[aria-pressed=true\]>\.form-surface>path/);
});
