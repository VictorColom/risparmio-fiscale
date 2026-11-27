import express from 'express';
import path from 'node:path';
const app=express();app.use(express.static(path.resolve('out'),{extensions:['html']}));
app.listen(4173,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4173'));
