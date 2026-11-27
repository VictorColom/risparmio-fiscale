import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import path from 'node:path';
import {workspaceSchema,type Workspace} from '../src/lib/domain';
export class LocalStore{
 readonly db:DatabaseSync;readonly file:string;
 constructor(directory:string){mkdirSync(directory,{recursive:true});this.file=path.join(directory,'risparmio-fiscale.sqlite');this.db=new DatabaseSync(this.file);this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL DEFAULT 0,data TEXT NOT NULL CHECK(json_valid(data)));
 CREATE TABLE IF NOT EXISTS audit_log(id INTEGER PRIMARY KEY,revision INTEGER NOT NULL,created_at TEXT NOT NULL,action TEXT NOT NULL);
 INSERT OR IGNORE INTO workspace(id,data) VALUES(1,'{"companies":[],"scenarios":[]}');
 PRAGMA user_version=1;`)}
 read(){const row=this.db.prepare('SELECT revision,data FROM workspace WHERE id=1').get() as {revision:number;data:string};return {revision:row.revision,data:workspaceSchema.parse(JSON.parse(row.data))}}
 save(revision:number,data:Workspace){const valid=workspaceSchema.parse(data);const ids=valid.companies.map(c=>c.id);if(new Set(ids).size!==ids.length)throw new Error('Identificativi azienda duplicati');
 this.db.exec('BEGIN IMMEDIATE');try{const result=this.db.prepare('UPDATE workspace SET data=?,revision=revision+1 WHERE id=1 AND revision=?').run(JSON.stringify(valid),revision);if(result.changes!==1){this.db.exec('ROLLBACK');return null}const next=revision+1;this.db.prepare('INSERT INTO audit_log(revision,created_at,action) VALUES(?,?,?)').run(next,new Date().toISOString(),'workspace.updated');this.db.exec('COMMIT');return next}catch(e){this.db.exec('ROLLBACK');throw e}}
 backup(directory:string){mkdirSync(directory,{recursive:true});const filename=`risparmio-fiscale-${new Date().toISOString().replace(/[:.]/g,'-')}.sqlite`;const target=path.join(directory,filename);this.db.prepare('VACUUM INTO ?').run(target);return {filename,path:target}}
 close(){this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');this.db.close()}
}
