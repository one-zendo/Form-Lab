// Current application shell structure (replaces superseded reset-stage snapshot assertions).
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('src/style.css','utf8');
test('pages, destinations and subpage ownership',()=>{
 assert.deepEqual([...html.matchAll(/data-page="([^"]+)"/g)].map(m=>m[1]),['Progress','Workouts','Exercises','History','Profile','Data','Units','Rest timer','About','Theme','Username','Diagnostics']);
 const nav=[...html.matchAll(/<button data-nav="([^"]+)"[^>]*aria-label="([^"]+)"/g)].map(m=>[m[1],m[2]]);
 assert.deepEqual(nav,[['Progress','Progress'],['Workouts','Workouts'],['Profile','Profile']]);
 assert.equal((html.match(/class="nav-label" aria-hidden="true"/g)||[]).length,3);
 const app=fs.readFileSync('src/app.js','utf8');
 assert.match(app,/page==='Exercises'\|\|page==='History'\?'Workouts'/);
 for(const id of ['history-open','routine-add','workout-empty','data-open','exercise-library-open'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.doesNotMatch(html,/id="routine-add"[^>]*disabled/);assert.doesNotMatch(html,/id="history-open"[^>]*disabled/);
});
test('build marker, asset versions and release manifest agree',()=>{
 const build=html.match(/name="form-build" content="(\d+)"/)[1];
 const versions=new Set([...html.matchAll(/\?v=(\d+)/g)].map(m=>m[1]));
 assert.deepEqual([...versions],[build]);
 assert.equal(JSON.parse(fs.readFileSync('version.json','utf8')).build,Number(build));
 assert.match(html,new RegExp('Build '+build+' · Unknown'));
 for(const m of html.matchAll(/<script src="([^"?]+)\?v=/g))assert.ok(fs.existsSync(m[1]),m[1]);
});
test('headline keeps natural casing and the header action stays reachable above the glass overlay',()=>{
 assert.doesNotMatch(css,/#headline[^{]*\{[^}]*text-transform:uppercase/);
 assert.match(css,/#shell\[data-glass-ready=true\]>header #routine-add\{pointer-events:auto\}/);
});
test('offline worker is registered and never caches the release manifest',()=>{
 const sw=fs.readFileSync('sw.js','utf8');
 assert.match(fs.readFileSync('src/update.js','utf8'),/serviceWorker\.register\('sw\.js'\)/);
 assert.match(sw,/version\.json/);assert.match(sw,/url\.origin !== self\.location\.origin\) return/);
});
