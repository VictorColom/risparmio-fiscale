import express,{type Request,type Response,type NextFunction} from 'express';
import path from 'node:path';import {mkdirSync,writeFileSync,readFileSync,existsSync,unlinkSync,realpathSync} from 'node:fs';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';import {z} from 'zod';
import {LocalStore} from './db';import {workspaceSchema,demoWorkspace} from '../src/lib/domain';import {calculate,RULES_VERSION} from '../src/lib/engine';
const root=realpathSync(process.env.RF_ROOT??process.cwd());const directory=path.join(root,'data');mkdirSync(directory,{recursive:true});
const fingerprint=createHash('sha256').update(root.toLowerCase()).digest('hex');
const store=new LocalStore(directory);const backups=path.join(directory,'backup');
const marker=path.join(directory,'last-backup.txt');const today=new Date().toISOString().slice(0,10);
if(store.read().revision>0&&(!existsSync(marker)||readFileSync(marker,'utf8')!==today)){store.backup(backups);writeFileSync(marker,today)}
const token=randomBytes(32).toString('hex');const statePath=path.join(directory,'runtime.json');let port=Number(process.env.RF_PORT??3100);let closing=false;
const app=express();app.disable('x-powered-by');app.use(express.json({limit:'5mb'}));
app.use((req,res,next)=>{const origin=`http://127.0.0.1:${port}`;const host=req.headers.host;if(host!==`127.0.0.1:${port}`&&host!==`localhost:${port}`){res.status(403).json({error:'Il servizio è disponibile soltanto da questo PC.'});return}res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');if(req.path.startsWith('/api'))res.setHeader('Cache-Control','no-store');if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.headers.origin!==origin&&req.headers.origin!==`http://localhost:${port}`){res.status(403).json({error:'Richiesta da origine non autorizzata'});return}next()});
app.get('/api/health',(_req,res)=>res.json({app:'risparmio-fiscale-local',fingerprint,storage:'sqlite',version:'0.2.0'}));
app.get('/api/workspace',(_req,res)=>res.json(store.read()));
app.put('/api/workspace',(req,res)=>{const {revision,data}=z.object({revision:z.number().int().min(0),data:workspaceSchema}).parse(req.body);const next=store.save(revision,data);if(next===null){res.status(409).json({error:'Dati modificati in un’altra finestra. Ricarica il portale prima di salvare.'});return}res.json({revision:next})});
app.post('/api/demo',(_req,res)=>{const current=store.read();if(current.data.companies.length||current.data.scenarios.length){res.status(409).json({error:'I dati di esempio sono caricabili soltanto in un archivio vuoto.'});return}store.save(current.revision,demoWorkspace);res.json(store.read())});
app.post('/api/backup',(_req,res)=>{const backup=store.backup(backups);res.json({filename:backup.filename,directory:'data/backup'})});
app.post('/api/analyze',(req,res)=>{const input=z.object({companyId:z.string(),selected:z.array(z.enum(['assets','credits','representation','tfm']))}).parse(req.body);const company=store.read().data.companies.find(c=>c.id===input.companyId);if(!company){res.status(404).json({error:'Azienda non trovata'});return}res.json({rulesVersion:RULES_VERSION,result:calculate(company.balance,input.selected)})});
app.post('/api/shutdown',(req,res)=>{const supplied=String(req.headers['x-rf-control']??'');if(supplied.length!==token.length||!timingSafeEqual(Buffer.from(supplied),Buffer.from(token))){res.status(403).json({error:'Comando non autorizzato'});return}res.json({ok:true});setTimeout(shutdown,100)});
app.use('/api',(_req,res)=>res.status(404).json({error:'Endpoint non trovato'}));app.use(express.static(path.join(root,'out'),{extensions:['html']}));
app.use((e:unknown,_req:Request,res:Response,_next:NextFunction)=>{if(e instanceof z.ZodError){res.status(400).json({error:'Dati non validi'});return}console.error(e instanceof Error?e.message:e);res.status(500).json({error:'Operazione non riuscita. Controlla il log locale.'})});
const server=app.listen(port,'127.0.0.1');let retries=0;
server.on('listening',()=>{writeFileSync(statePath,JSON.stringify({pid:process.pid,port,token,fingerprint}));console.log(`RisparmioFiscale locale: http://127.0.0.1:${port}`)});
server.on('error',(e:NodeJS.ErrnoException)=>{if(e.code==='EADDRINUSE'&&retries++<20){port++;server.listen(port,'127.0.0.1')}else{console.error(e.message);store.close();process.exit(1)}});
function shutdown(){if(closing)return;closing=true;server.close(()=>{store.close();try{const state=JSON.parse(readFileSync(statePath,'utf8'));if(state.pid===process.pid)unlinkSync(statePath)}catch{}process.exit(0)});server.closeIdleConnections();setTimeout(()=>{server.closeAllConnections()},3000).unref()}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
