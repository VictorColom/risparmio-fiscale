const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const workspace=path.resolve(__dirname,'../..');const portable=path.join(workspace,'RisparmioFiscale-Portable');
const testRoot=fs.mkdtempSync(path.join(workspace,'.portable-check-'));const first=path.join(testRoot,'Primo PC');const second=path.join(testRoot,'Altro PC con spazi');
function launch(folder,stop=false){const r=spawnSync(path.join(folder,'runtime','node.exe'),[path.join(folder,'launcher.cjs'),stop?'--stop':'--no-browser'],{cwd:folder,encoding:'utf8',windowsHide:true,timeout:35000});assert.equal(r.status,0,r.stderr||r.stdout);return r.stdout}
function state(folder){return JSON.parse(fs.readFileSync(path.join(folder,'data/runtime.json'),'utf8'))}
async function api(folder,url,method='GET',body){const s=state(folder);return fetch(`http://127.0.0.1:${s.port}${url}`,{method,headers:{Origin:`http://127.0.0.1:${s.port}`,'Content-Type':'application/json',Connection:'close'},body:body?JSON.stringify(body):undefined})}
async function main(){try{
fs.cpSync(portable,first,{recursive:true});launch(first);assert.equal((await api(first,'/api/workspace')).status,200);
assert.equal((await api(first,'/api/demo','POST')).status,200);let snapshot=await (await api(first,'/api/workspace')).json();assert.equal(snapshot.data.companies.length,2);
snapshot.data.companies[0].name='Azienda di verifica portabilità';snapshot.data.companies[0].balance.revenue=123456.78;
assert.equal((await api(first,'/api/workspace','PUT',snapshot)).status,200);assert.equal((await api(first,'/api/workspace','PUT',snapshot)).status,409);
const port=state(first).port;assert.equal((await fetch(`http://127.0.0.1:${port}/api/backup`,{method:'POST',headers:{Origin:'https://example.invalid',Connection:'close'}})).status,403);
assert.equal((await api(first,'/api/backup','POST')).status,200);assert(fs.readdirSync(path.join(first,'data/backup')).some(f=>f.endsWith('.sqlite')));
const originalPid=state(first).pid;launch(first);assert.equal(state(first).pid,originalPid);launch(first,true);
assert(!fs.existsSync(path.join(first,'data/runtime.json')));fs.cpSync(first,second,{recursive:true});launch(second);
const copied=await (await api(second,'/api/workspace')).json();assert.equal(copied.data.companies[0].name,'Azienda di verifica portabilità');assert.equal(copied.data.companies[0].balance.revenue,123456.78);
launch(first);assert.notEqual(state(first).port,state(second).port);assert.notEqual(state(first).fingerprint,state(second).fingerprint);launch(first,true);assert.equal((await api(second,'/api/health')).status,200);launch(second,true);
console.log('OK: avvio autonomo, SQLite, conflitti, protezione origine, backup, doppio avvio, arresto, copia in percorso con spazi, dati conservati, porte e istanze indipendenti.');
}finally{for(const folder of [first,second]){if(fs.existsSync(path.join(folder,'launcher.cjs')))try{launch(folder,true)}catch{}}
const resolved=fs.realpathSync(testRoot);if(!resolved.startsWith(workspace+path.sep+'.portable-check-'))throw new Error('Percorso di pulizia non valido');fs.rmSync(resolved,{recursive:true,force:true});}}
main().catch(e=>{console.error(e);process.exitCode=1});
