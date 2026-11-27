import { labels, type Balance } from './domain';
export type ImportRow={account:string;description:string;amount:number;target:keyof Balance|''};
export function parseAmount(value:unknown):number{
 let text=String(value??'').trim().replace(/\s|€/g,'');
 if(!text)throw new Error('Importo vuoto');
 if(text.includes(',')) text=text.replace(/\./g,'').replace(',','.');
 if(!/^-?\d+(\.\d+)?$/.test(text))throw new Error(`Importo non valido: ${value}`);
 const result=Number(text);if(!Number.isFinite(result)||Math.abs(result)>1e12)throw new Error('Importo fuori intervallo');return result;
}
export function normalizeRows(rows:Record<string,unknown>[]):ImportRow[]{
 if(!rows.length)throw new Error('Il file non contiene righe');
 if(rows.length>10000)throw new Error('Massimo 10.000 righe');
 return rows.map((raw,i)=>{const row=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k.trim().toLowerCase().replace(/^\uFEFF/,''),v]));
 if(!('importo' in row))throw new Error('Colonne richieste: conto, descrizione, importo. Colonna categoria facoltativa.');
 const target=String(row.categoria??'') as keyof Balance;
 return {account:String(row.conto??i+1),description:String(row.descrizione??''),amount:parseAmount(row.importo),target:target in labels && target!=='taxRate'?target:''};});
}
export function parseCsv(text:string){
 const firstLine=text.split(/\r?\n/)[0];const delimiter=firstLine.includes(';')?';':firstLine.includes('\t')?'\t':',';
 const matrix:string[][]=[];let row:string[]=[],cell='',quoted=false,closed=false;
 const pushCell=()=>{row.push(cell);cell='';closed=false};
 const pushRow=()=>{pushCell();if(row.some(v=>v.trim()))matrix.push(row);row=[]};
 for(let i=0;i<text.length;i++){const ch=text[i];
  if(quoted){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=ch;continue}
  if(ch===delimiter){pushCell();continue}if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;pushRow();continue}
  if(closed){if(ch===' ')continue;throw new Error('CSV non valido: carattere dopo la chiusura delle virgolette')}
  if(ch==='"'){if(cell)throw new Error('CSV non valido: virgolette inattese');quoted=true}else cell+=ch;
 }
 if(quoted)throw new Error('CSV non valido: virgolette non chiuse');if(cell||row.length||closed)pushRow();
 const headers=matrix.shift();if(!headers)throw new Error('CSV vuoto');if(new Set(headers.map(h=>h.trim().toLowerCase())).size!==headers.length)throw new Error('CSV con colonne duplicate');
 return normalizeRows(matrix.map((values,i)=>{if(values.length!==headers.length)throw new Error(`Numero colonne errato alla riga ${i+2}`);return Object.fromEntries(headers.map((h,j)=>[h,values[j]]))}));
}
export async function readImport(file:File):Promise<ImportRow[]>{
 if(file.size>5*1024*1024)throw new Error('Il file supera 5 MB');
 if(/\.csv$/i.test(file.name))return parseCsv(await file.text());
 if(!/\.xlsx$/i.test(file.name))throw new Error('Usare un file CSV oppure XLSX');
 const {default:ExcelJS}=await import('exceljs');const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(await file.arrayBuffer());
 const sheet=workbook.worksheets[0];if(!sheet)throw new Error('Foglio mancante');if(sheet.rowCount>10001)throw new Error('Massimo 10.000 righe');
 const headers:string[]=[];sheet.getRow(1).eachCell((c,i)=>{headers[i]=c.text});const rows:Record<string,unknown>[]=[];
 sheet.eachRow((row,i)=>{if(i===1)return;const data:Record<string,unknown>={};row.eachCell((cell,j)=>{if(cell.type===ExcelJS.ValueType.Formula)throw new Error('Esportare i valori delle formule prima dell’importazione');if(headers[j])data[headers[j]]=cell.text});rows.push(data)});
 return normalizeRows(rows);
}
export const sampleCsv='conto;descrizione;importo;categoria\n4001;Ricavi vendite;1200000;revenue\nRIS;Risultato ante imposte;180000;profit\nFISC;Imponibile riconciliato;195000;taxable\n102;Piccoli cespiti ammissibili;4200;smallAssets\n103;Quote già dedotte;840;depreciation\n201;Crediti commerciali;400000;receivables\n202;Fondo fiscale pregresso;8000;existingFund\n203;Svalutazione già dedotta;0;currentProvision\n501;Spese rappresentanza;6000;representation\n601;Quota TFM proposta;16000;tfm\n';
