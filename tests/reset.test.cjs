// Reset-stage source integrity checks. Build 222 removed 14 snapshot tests whose exact markup/CSS
// assertions described superseded builds (icon-only nav, Build 161 labels, uppercase headline, empty
// Workouts, retired Studio Flow selectors). Current structure is asserted in tests/shell.test.cjs.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('src/style.css','utf8');test('shared curve and hardware profiles',()=>{const {curve}=require('../src/corners.js');assert.match(curve(100,100,24,.5,.38,1.25),/^M 29.875 0.5/);const H=require('../src/hardware.js');assert.equal(H.detect(594,466,90).id,'FL1');assert.equal(H.detect(594,466,270).id,'FL2');});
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
assert.match(css,/\[data-variant\]>\.form-surface>path/);
});

test('destructive text contrast against tinted Studio surfaces',()=>{
 const luminance=rgb=>rgb.map(v=>{const s=v/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;}).reduce((a,v,i)=>a+v*[.2128,.7152,.0722][i],0);
 const contrast=(a,b)=>{const l=[luminance(a),luminance(b)].sort((x,y)=>y-x);return(l[0]+.05)/(l[1]+.05);};
 for(const [ink,bgs] of [[[215,0,21],[[255,255,255],[245,245,247]]],[[255,105,97],[[28,28,30],[0,0,0]]]])for(const bg of bgs){
 const tint=bg.map((v,i)=>v*.93+[255,59,48][i]*.07);
 assert.ok(contrast(ink,tint)>=4.5);
 }
});

test('shared component dimensions and independent compact hit targets',()=>{
 const rule=selector=>{const matches=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m=>m[1].trim()===selector);assert.equal(matches.length,1,selector);return matches[0][2];};
 assert.match(rule('button'),/min-height:var\(--target\);min-width:var\(--target\)/);
 assert.match(rule('[data-surface=button],[data-surface=capsule],[data-surface=circle]'),/--visible-height:var\(--standard\);min-height:max\(var\(--visible-height\),var\(--target\)\)/);
 assert.equal(rule('[data-surface=button][data-size=compact],[data-surface=capsule][data-size=compact]'),'--visible-height:var(--compact)');
 assert.equal(rule('[data-surface=button][data-size=large],[data-surface=capsule][data-size=large]'),'--visible-height:var(--large)');
 assert.match(rule('[data-size=compact]:is([data-surface=button],[data-surface=capsule])>.form-surface'),/height:calc\(100% - max\(0px, var\(--target\) - var\(--compact\)\)\)/);
 assert.match(rule('[data-surface=circle]'),/width:var\(--standard\);height:var\(--standard\)/);
 assert.equal(rule('[data-surface=input]'),'min-height:var(--input);min-width:var(--target)');
 assert.match(rule('.input-wrap input'),/min-height:var\(--input\)/);
 assert.match(rule('.settings-row'),/min-height:var\(--large\)/);
 assert.match(rule('.diagnostic-switch'),/width:var\(--target\);height:var\(--target\)/);
 assert.equal(rule('[data-surface=card]:not(nav),[data-surface=settings]'),'padding:var(--inset)');
 assert.ok(![...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].some(m=>m[1].trim()==='.progress-segments button'&&/height|width|padding/.test(m[2])));
 const js=fs.readFileSync('src/corners.js','utf8');
 assert.match(js,/const h=visibleHeight\(el.dataset.surface,el.dataset.size,hostHeight,t\)/);
 assert.match(js,/compact:n\('--compact'\),target:n\('--target'\)/);
 assert.match(js,/attributeFilter:\['data-surface','data-size'/);
});

test('compact geometry grows with content while preserving nominal size and target inset',()=>{
 const {visibleHeight,surfacePath}=require('../src/corners.js');
 const t={card:24,button:16,ratio:.38,multiplier:1.25,outline:1,compact:36,target:44};
 for(const family of ['button','capsule']){
 assert.equal(visibleHeight(family,'compact',44,t),36);
 assert.equal(visibleHeight(family,'compact',64,t),56);
 assert.equal(visibleHeight(family,'large',64,t),64);
 assert.notEqual(surfacePath(family,120,visibleHeight(family,'compact',44,t),t),surfacePath(family,120,visibleHeight(family,'compact',64,t),t));
 }
 assert.equal(visibleHeight('card','compact',80,t),80);
 assert.equal(visibleHeight('circle','compact',48,t),48);
 assert.equal(visibleHeight('button','compact',50,{...t,target:50}),36);
 assert.equal(visibleHeight('button','compact',36,{...t,target:32}),36);
 assert.match(css,/\.input-wrap input\{[^}]*min-width:var\(--target\)/);
});
test('approved typography roles have one relative token owner and no local numeric font sizes',()=>{
 const expected=[["display-metric",36,600,44],["display-headline",30,600,36],["large-title",24,600,30],["page-headline",26,600,32],["card-title",18,500,24],["body",19,400,27],["button",19,500,24],["secondary",16,400,22],["caption",14,400,20],["micro",11,400,16]];
 const root=css.match(/^:root\{([^}]+)\}/)[1];
 for(const [role,size,weight,line] of expected){
 const re=new RegExp('--type-'+role+':([^;}]*)','g');const matches=[...css.matchAll(re)];assert.equal(matches.length,1,role);assert.ok(root.includes(matches[0][0]));
 const m=matches[0][1].match(/^(\d+) ([\d.]+)rem\/([\d.]+) var\(--font-family\)$/);assert.ok(m,role);assert.equal(Number(m[1]),weight);assert.equal(Number(m[2])*16,size);assert.ok(Math.abs(Number(m[3])*size-line)<.000001);assert.ok(css.includes('[data-type='+role+']'));
 }
 assert.doesNotMatch(css,/font-size\s*:\s*\d/);assert.doesNotMatch(fs.readFileSync('src/history.js','utf8'),/'font-size':\s*\d/);assert.match(css,/body\{margin:0;font:var\(--type-body\)/);assert.match(css,/font-variant-numeric:tabular-nums/);
});

test('interaction token ownership and layered rendering',()=>{
 const root=css.match(/^:root\{([^}]+)\}/)[1];
 for(const [k,v] of Object.entries({'press-opacity':'.12','disabled-opacity':'.4','focus-width':'2px','focus-gap':'2px','loading-size':'20px'})){
 assert.ok(root.includes('--'+k+':'+v+';'));assert.equal([...css.matchAll(new RegExp('--'+k+':','g'))].length,1);
 }
 assert.match(css,/--focus-color:#007aff/);assert.match(css,/--focus-color:#0a84ff/);
 assert.match(css,/--destructive-press-opacity:0;/);assert.match(css,/--destructive-press-opacity:var\(--press-opacity\)/);
 assert.match(css,/opacity:var\(--disabled-opacity\)/);assert.match(css,/opacity:var\(--press-opacity\)/);
 assert.match(css,/stroke-width:calc\(var\(--outline-width\) \+ 2 \* \(var\(--focus-gap\) \+ var\(--focus-width\)\)\)/);
 const js=fs.readFileSync('src/corners.js','utf8');assert.match(js,/appendInteractionLayers/);assert.match(js,/maskUnits:'userSpaceOnUse'/);assert.match(js,/querySelectorAll\('path'\)/);
 const interaction=fs.readFileSync('src/interactions.js','utf8');assert.match(interaction,/aria-busy/);assert.match(interaction,/aria-disabled/);assert.match(interaction,/active\.has\(button\)/);assert.match(interaction,/addEventListener\('submit'/);assert.match(interaction,/role','status'/);
 assert.match(html,/src\/interactions\.js\?v=\d+/);assert.deepEqual([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map(m=>m[1]),['form-loading-spin']);
 const {blocked}=require('../src/interactions.js');assert.equal(blocked(null),false);assert.equal(blocked({closest:s=>s.includes('[aria-busy=true]')?{}:null}),true);assert.equal(blocked({closest:()=>null}),false);
});
test('Studio pressed text and focus contrast including destructive exception',()=>{
 const rgb=s=>s.length===4?[...s.slice(1)].map(x=>parseInt(x+x,16)):[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
 const mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
 const lum=a=>a.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2128,.7152,.0722][i],0);
 const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
 const base=css.match(/^:root\{([^}]+)\}/)[1],dark=css.match(/:root\[data-appearance=dark\]\{([^}]+)\}/)[1];
 const tokens=s=>Object.fromEntries([...s.matchAll(/--([\w-]+):([^;]+)/g)].map(m=>[m[1],m[2]]));
 for(const isDark of [false,true]){
 const t={...tokens(base),...(isDark?tokens(dark):{})},[canvas,surface,ink,muted,selected,red,focus]=['canvas','surface','ink','muted','selected','destructive-ink','focus-color'].map(k=>rgb(t[k]));
 const press=Number(t['press-opacity']),destructive=isDark?press:Number(t['destructive-press-opacity']);
 for(const [fg,bg] of [[surface,ink],[ink,surface],[ink,selected],[muted,canvas],[muted,surface]])assert.ok(contrast(fg,mix(bg,fg,press))>=4.5);
 for(const bg of [canvas,surface]){const tint=mix(bg,[255,59,48],.07);assert.ok(contrast(red,mix(tint,red,destructive))>=4.5);if(!isDark)assert.ok(contrast(red,mix(tint,red,press))<4.5);}
 for(const bg of [canvas,surface,selected])assert.ok(contrast(focus,bg)>=3);
 }
});

test('approved global motion roles and reduced-motion overrides',()=>{
 const root=css.match(/^:root\{([^}]+)\}/)[1];
 const expected={'motion-instant':'0ms','motion-quick':'120ms','motion-standard':'240ms','motion-extended':'320ms','ease-standard':'cubic-bezier(.2,0,0,1)','ease-entry':'cubic-bezier(0,0,.2,1)','ease-linear':'linear','motion-reveal':'8px','motion-loading':'1000ms'};
 for(const [k,v] of Object.entries(expected)){const entries=[...css.matchAll(new RegExp('--'+k+':([^;}]+)','g'))];assert.equal(entries.length,1,k);assert.equal(entries[0][1],v);assert.ok(root.includes(entries[0][0]));}
 assert.match(css,/transition:opacity var\(--duration-quick\) var\(--ease-standard\)/);
 assert.match(css,/:active>\.form-surface>\.form-press-layer>\.form-press\{opacity:var\(--press-opacity\);transition-duration:var\(--motion-instant\)/);
 assert.match(css,/\[data-variant=selection\]>\.form-surface>path\{transition:fill var\(--duration-quick\)/);
 assert.match(css,/transition:grid-template-rows var\(--duration-standard\)/);
 assert.match(css,/animation:form-loading-spin var\(--motion-loading\) var\(--ease-linear\) infinite/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{:root\{--duration-quick:var\(--motion-instant\);--duration-standard:var\(--motion-instant\);--duration-extended:var\(--motion-instant\)\}\.form-loading-content svg\{animation:none\}/);
 assert.doesNotMatch(css,/transition:\s*all/);
 const m=require('../src/motion.js');assert.equal(m.milliseconds('240ms'),240);assert.equal(m.milliseconds('1s'),1000);assert.equal(m.milliseconds('0ms'),0);assert.equal(m.milliseconds('invalid'),0);
 const js=fs.readFileSync('src/motion.js','utf8');assert.match(js,/panel\.inert=!open/);assert.match(js,/panel\.contains\(document\.activeElement\)\)controller\.focus/);assert.match(js,/getComputedStyle\(highlight\)\.transform/);assert.match(js,/addEventListener\('labgeometry',onGeometry\)/);assert.match(js,/if\(e\.matches\)settle/);assert.doesNotMatch(js,/setTimeout|setInterval/);
 assert.match(html,/src\/motion\.js\?v=\d+/);
});

test('shared review metadata follows existing detector across all ten configurations',()=>{
 const H=require('../src/hardware.js');
 for(const [id,ref] of Object.entries(H.refs))for(const [env,size] of [['Native',ref.full],['Safari',ref.safari]]){
 const angle=id==='FL1'?90:id==='FL2'?270:0;
 assert.equal(H.reviewLabel(161,H.detect(...size,angle)),'Build 161 · '+id+' '+env);
 }
 for(const h of [null,undefined,H.detect(1,1,0),{id:'FP',env:'Unknown'},{id:'Unknown',env:'Safari'},{id:'toString',env:'Native'}])assert.equal(H.reviewLabel(161,h),'Build 161 · Unknown');
 assert.equal((html.match(/id="headline-build"/g)||[]).length,1);
 const app=fs.readFileSync('src/app.js','utf8');
 assert.match(app,/const build=document\.querySelector\('meta\[name="form-build"\]'\)\.content/);
 assert.match(app,/function refresh\(\)\{hardware=Hardware\.read\(\);Layout\.apply\(hardware\);const label=Hardware\.reviewLabel\(build,hardware\);if\(\$\('headline-build'\)\.textContent!==label\)\$\('headline-build'\)\.textContent=label;/);
 assert.match(app,/addEventListener\('resize',refresh\)/);
 assert.match(app,/visualViewport\?\.addEventListener\('resize',refresh\)/);
 assert.match(app,/orientation\?\.addEventListener\('change',refresh\)/);
 assert.match(app,/headline\(\);refresh\(\)/);
});

test('review viewport requests fixed scale and strict reference detection',()=>{
 assert.equal((html.match(/<meta name="viewport"/g)||[]).length,1);
 assert.match(html,/<meta name="viewport" content="width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">/);
 const H=require('../src/hardware.js');
 for(const [w,h,angle] of [[681,885,0],[883,681,270]])assert.deepEqual(H.detect(w,h,angle),{id:'Unknown',env:'Unknown'});
 assert.deepEqual(H.refs.UP.safari,[669,869]);assert.deepEqual(H.refs.UL.safari,[867,669]);
});

test('Lab uses a raster Apple touch icon and manifest icons',()=>{assert.match(html,/rel="apple-touch-icon" sizes="180x180" href="lab-icon-180.png\?v=\d+"/);const m=JSON.parse(fs.readFileSync('manifest.webmanifest'));assert.equal(m.name,'Lab');for(const n of [180,192,512]){const p=fs.readFileSync(`lab-icon-${n}.png`);assert.equal(p.readUInt32BE(16),n);assert.equal(p.readUInt32BE(20),n);assert.equal(p.subarray(1,4).toString(),'PNG');}assert.deepEqual(m.icons.map(i=>i.sizes),['192x192','512x512']);});

test('shell uses measured layout viewport and disables noneditable selection',()=>{const {viewportSize}=require('../src/layout.js');for(const [w,h] of [[382,678],[594,466],[669,869],[867,669]])assert.deepEqual(viewportSize([w,h]),[w,h]);for(const bad of [null,[0,1],[1,-1],[NaN,1],[1,Infinity]])assert.equal(viewportSize(bad),null);assert.match(css,/-webkit-user-select:none;user-select:none/);assert.match(css,/-webkit-user-select:text;user-select:text/);});

test('Lab checks every two seconds and only reloads for a newer valid release',()=>{const {interval,newer}=require('../src/update.js');assert.equal(interval,2000);for(const build of [149,150,151])assert.equal(newer(150,{series:'form-diagnostic',build}),build>150);assert.equal(newer(149,{series:'other',build:150}),false);assert.equal(newer(149,{series:'form-diagnostic',build:'150'}),false);assert.match(html,/src\/update\.js\?v=\d+/);});

test('Studio Glass uses one shared indicator and empty Workouts',()=>{assert.match(html,/<div data-page="Workouts" hidden><section id="workouts-dashboard"/);assert.match(html,/id="nav-indicator" data-surface="capsule"/);const {nearest,clamp}=require('../src/navigation.js');assert.equal(nearest([8,64,120],90),1);assert.equal(nearest([8,64,120],119),2);assert.equal(clamp(-2,8,120),8);assert.equal(clamp(150,8,120),120);assert.match(css,/nav\[data-drag=true\] #nav-indicator/);assert.match(html,/src\/navigation\.js\?v=\d+/);});

test('Safari landscape rails center within safe vertical bounds independently of Native',()=>{assert.ok(css.includes("#shell[data-env=Safari][data-rail=true]:is([data-profile=FL1],[data-profile=FL2]) nav{top:calc((100% + var(--safeT) - var(--safeB))/2);transform:translateY(-50%)}"));const {resolve}=require('../src/layout.js');for(const id of ['FL1','FL2'])assert.equal(resolve(id,'Safari').rail,true);for(const id of ['FP','UP','UL'])assert.equal(resolve(id,'Safari').rail,false);});

test('scroll indicators hidden without disabling scroll',()=>{assert.match(css,/#shell>#scroll\{scrollbar-width:none\}/);assert.match(css,/#shell>#scroll::-webkit-scrollbar\{display:none\}/);assert.match(css,/#scroll\{min-height:0;overflow:auto;/);});

test('navigation suppresses duplicate press paint and native tap highlight',()=>{assert.match(css,/#shell\{-webkit-tap-highlight-color:transparent\}/);assert.match(css,/#shell>nav button\[data-nav\]>\.form-surface>\.form-press-layer>\.form-press\{opacity:0\}/);});

test('official Lucide registry covers all named SVGs and preserves CSS sizes',()=>{const icons=require('../src/icons.js');for(const m of html.matchAll(/<svg data-lucide="([^"]+)"[^>]*>([\s\S]*?)<\/svg>/g)){assert.ok(Object.hasOwn(icons,m[1]));assert.equal(m[2],'');}assert.match(html,/src\/icons\.js\?v=\d+/);assert.match(css,/--icon-nav:24px;--icon-card:16px;--icon-diagnostic:22px/);assert.ok(fs.readFileSync('licenses/lucide.txt','utf8').includes('ISC'));assert.ok(fs.readFileSync('licenses/feather.txt','utf8').includes('MIT'));});

test('shared headline is a non-scrolling shell sibling and reserves natural wrapped height',()=>{assert.match(html,/<main id="shell"><header>[\s\S]*?<\/header><section id="scroll">/);assert.match(css,/#shell\{[^}]*display:grid;grid-template-rows:auto minmax\(0,1fr\)/);assert.match(css,/#shell>header\{margin: max\(var\(--top\),var\(--safeT\)\) calc\(var\(--safeR\) \+ var\(--rail\) \+ var\(--margin\)\) var\(--space-content\) calc\(var\(--safeL\) \+ var\(--margin\)\)/);assert.match(css,/#scroll\{min-height:0;overflow:auto;padding:0 /);});

test('adaptive glass preserves header reserve and clips navigation to shared surface',()=>{const js=fs.readFileSync('src/glass.js','utf8');assert.match(html,/src\/glass\.js\?v=\d+/);assert.ok(css.includes('#shell[data-glass-ready=true]>#scroll{position:absolute;inset:0;padding-top:var(--headline-reserve)}'));assert.ok(css.includes('prefers-reduced-transparency:reduce'));assert.ok(css.includes('clip-path:var(--glass-nav-clip)'));assert.ok(css.includes('backdrop-filter:blur(var(--glass-blur)) saturate(var(--glass-saturation))'));assert.ok(js.includes('height+parseFloat(m.marginTop)+parseFloat(m.marginBottom)'));assert.ok(js.includes("scroll.scrollTop>0.5"));assert.ok(js.includes("querySelector(':scope > .form-surface > path')"));});

test('FP and FL1 Safari top offsets and retained shared glass',()=>{const L=require('../src/layout.js');assert.equal(L.resolve('FP','Safari').top,5);assert.equal(L.resolve('FL1','Safari').top,26);assert.ok(css.includes('--glass-headline-saturation:125%'));assert.ok(css.includes('--glass-nav-tint:rgba(255,255,255,.54)'));assert.ok(css.includes('fill:url(#studio-glass-selection)'));assert.ok(css.includes('--headline-line:2rem'));});

test('portrait navigation meets safe bottom without changing rail or landscape anchors',()=>{assert.ok(css.includes("#shell[data-profile=FP][data-env=Safari][data-rail=false]>nav,#shell[data-profile=UP]:is([data-env=Native],[data-env=Safari])[data-rail=false]>nav{bottom:var(--safeB)}"));assert.ok(css.includes('#shell>nav{position:absolute;bottom:calc(var(--safeB) + 12px)'));const L=require('../src/layout.js');assert.equal(L.resolve('FP','Native').rail,true);assert.equal(L.resolve('FP','Safari').rail,false);for(const env of ['Native','Safari'])assert.equal(L.resolve('UP',env).rail,false);assert.ok(css.includes('calc(var(--safeB) + var(--nav-cross) + 2 * var(--space-associated))'));});

test('adaptive Glass Rim uses shared outline width and all navigation orientations',()=>{assert.ok(css.includes('--glass-rim:rgba(100,100,115,.27)'));assert.ok(css.includes('--glass-rim:rgba(255,255,255,.30)'));assert.ok(css.includes('#shell>nav[data-glass-clip=true]>.form-surface>path{fill:transparent;stroke:var(--glass-rim)}'));assert.ok(css.includes('stroke-width:var(--outline-width)'));assert.ok(css.includes('linear-gradient(180deg,var(--glass-rim-light),transparent 4px)'));assert.ok(css.includes('#shell>nav[data-glass-clip=true]>.form-surface>path{fill:var(--surface);stroke:var(--outline)}'));});

test('Progress date is a single muted caption sharing the first-line axis',()=>{const app=fs.readFileSync('src/app.js','utf8');assert.ok(html.includes('<div id="progress-date"><time id="date-value"></time></div>'));assert.ok(app.includes("weekday:'short',month:'short',day:'numeric'"));assert.ok(!app.includes("$('weekday')"));assert.ok(css.includes("#progress-date{text-align:right;white-space:nowrap;color:var(--muted);margin-left:var(--space-associated);align-self:first baseline}"));assert.ok(css.includes('#progress-date,#name-status,[data-type=caption]{font:var(--type-caption)}'));assert.ok(css.includes('.headline-build{display:inline-block;color:var(--muted);white-space:nowrap;vertical-align:baseline}'));});

test('FL1 Safari camera protection and diagnostic alignment',()=>{const H=require('../src/hardware.js'),L=require('../src/layout.js');assert.deepEqual(H.refs.FL1.offset,[84,0]);assert.deepEqual(H.refs.FL1.camera,[48,48]);assert.deepEqual(H.refs.FL1.safari,[594,466]);assert.equal(L.resolve('FL1','Native').top,76);assert.ok(!css.includes('#shell[data-profile=FL1][data-env=Safari] .headline-row'));assert.equal(L.resolve('FL1','Safari').top+22,H.refs.FL1.camera[1]);assert.equal(H.refs.FL1.offset[0]+L.resolve('FL1','Safari').margin,92);const d=fs.readFileSync('src/diagnostics.js','utf8');assert.ok(d.includes('x:b.x-bounds.x,y:b.y-bounds.y'));assert.ok(d.includes('new ResizeObserver(schedule)'));});

test('Workouts inherits shared surfaces and adaptive routine layout',()=>{assert.match(html,/id="workout-empty" data-surface="button" data-variant="secondary" type="button" disabled/);assert.match(html,/id="routine-grid"/);assert.match(css,/#routine-grid\{display:grid/);assert.match(css,/#routine-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);assert.match(fs.readFileSync('src/history.js','utf8'),/data\.routines/);});

test('shared routine classification is stable, emoji-free and does not mutate data',()=>{const m=require('../src/muscles.js');const r={title:'Push 💥',exercises:[{exercise_template_id:'07B38369',sets:[{type:'normal'},{type:'warmup'}]},{exercise_template_id:'93A552C6',sets:[{type:'normal'},{type:'normal'}]},{exercise_template_id:'unknown',sets:[]}]};const before=JSON.stringify(r);assert.deepEqual(m.summarize(r),{title:'Push',groups:['Triceps','Chest'],exercises:3,sets:4,unknown:1});assert.equal(JSON.stringify(r),before);assert.equal(m.title('Legs 🦿'),'Legs');});

test('add routine belongs to shared Workouts headline only',()=>{assert.doesNotMatch(html,/My routines/);assert.match(html,/<header\b[^>]*>[\s\S]*id="routine-add"[\s\S]*<\/header>/);assert.ok(fs.readFileSync('src/app.js','utf8').includes("$('routine-add').hidden=page!=='Workouts'"));});

test('empty workout is a trailing secondary action',()=>{const section=html.match(/<section id="workouts-dashboard"[^>]*>[\s\S]*?<\/section>/)[0];assert.match(section,/id="workout-empty" data-surface="button" data-variant="secondary" type="button" disabled><svg data-lucide="play" aria-hidden="true"><\/svg>Start empty workout<\/button><\/section>$/);assert.ok(section.indexOf('Workout history')<section.indexOf('id="workout-empty"'));});

test('FP retains original card layout without expansion overrides',()=>{assert.doesNotMatch(css,/--fp-card-(left|right)|#shell\[data-profile=FP\]:is\(\[data-env=Native\],\[data-env=Safari\]\) #scroll article\[data-surface=card\]/);});
