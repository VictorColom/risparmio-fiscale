import Decimal from 'decimal.js';
import { balanceSchema, type Balance, type RuleId } from './domain';
export const RULES_VERSION='2026-demo.1';
const money=(x:Decimal.Value)=>new Decimal(x).toDecimalPlaces(2,Decimal.ROUND_HALF_UP).toNumber();
const positive=(x:Decimal.Value)=>Decimal.max(0,x);
export type Opportunity={id:RuleId;title:string;area:string;description:string;reference:string;deduction:number;cost:number;temporary:boolean;requirement:string};
export function opportunities(input:Balance):Opportunity[]{
 const b=balanceSchema.parse(input); const d=(x:number)=>new Decimal(x);
 const cap=d(Math.min(b.revenue,1e7)).mul(.015).add(d(Math.max(0,Math.min(b.revenue-1e7,4e7))).mul(.006)).add(d(Math.max(0,b.revenue-5e7)).mul(.004));
 return [{id:'assets',title:'Rivedere le deduzioni dei piccoli cespiti',area:'Ammortamenti',description:'Simula l’anticipazione della quota residua dei beni ammissibili indicati nel bilancio.',reference:'Art. 102 TUIR — da verificare',deduction:money(positive(d(b.smallAssets).minus(b.depreciation))),cost:0,temporary:true,requirement:'Verificare costo unitario, autonomia del bene, entrata in funzione e quote già dedotte.'},
 {id:'credits',title:'Verificare la capienza del fondo crediti',area:'Crediti commerciali',description:'Confronta la svalutazione già dedotta con i limiti ipotizzati nel set dimostrativo.',reference:'Art. 106 TUIR — da verificare',deduction:money(positive(Decimal.min(d(b.receivables).mul(.005),positive(d(b.receivables).mul(.05).minus(b.existingFund))).minus(b.currentProvision))),cost:0,temporary:true,requirement:'Confermare base ammissibile, fondo fiscalmente dedotto e imputazione contabile. Escludere crediti già stralciati.'},
 {id:'representation',title:'Pianificare le spese di rappresentanza',area:'Costi e deducibilità',description:'Simula una nuova spesa pari alla capienza residua. La spesa comporta un’uscita superiore al beneficio fiscale.',reference:'Art. 108 TUIR — da verificare',deduction:money(positive(cap.minus(b.representation))),cost:money(positive(cap.minus(b.representation))),temporary:false,requirement:'Verificare inerenza, qualificazione della spesa, documentazione e condizioni di deducibilità.'},
 {id:'tfm',title:'Valutare l’accantonamento TFM',area:'Amministratori',description:'Utilizza soltanto l’importo proposto dal professionista, senza percentuali automatiche sui compensi.',reference:'Artt. 17 e 105 TUIR — da verificare',deduction:money(b.tfm),cost:0,temporary:true,requirement:'Verificare delibera, data certa, mandato, congruità e trattamento fiscale. Esborso futuro non quantificato.'}];
}
export function calculate(input:Balance,selected:RuleId[]){
 const b=balanceSchema.parse(input); const chosen=opportunities(b).filter(a=>selected.includes(a.id));
 const deduction=chosen.reduce((n,a)=>n.add(a.deduction),new Decimal(0));
 const cost=chosen.reduce((n,a)=>n.add(a.cost),new Decimal(0));
 const rate=new Decimal(b.taxRate).div(100);
 const before=positive(b.taxable).mul(rate); const taxableAfter=positive(new Decimal(b.taxable).minus(deduction));
 const after=taxableAfter.mul(rate); const savings=before.minus(after);
 return {before:money(before),after:money(after),taxableAfter:money(taxableAfter),deduction:money(deduction),savings:money(savings),cost:money(cost),cashEffect:money(savings.minus(cost)),unusedDeduction:money(positive(deduction.minus(positive(b.taxable)))),temporaryDeduction:money(chosen.filter(a=>a.temporary).reduce((n,a)=>n.add(a.deduction),new Decimal(0))),chosen};
}
export const euro=(n:number)=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
export const euroExact=(n:number)=>new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(n);
