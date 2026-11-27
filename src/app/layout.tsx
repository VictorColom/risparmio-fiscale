import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:'RisparmioFiscale | Il futuro, nei tuoi numeri',description:'Analisi di bilancio, pianificazione fiscale e scenari per il tuo studio.'};
export default function Layout({children}:{children:React.ReactNode}) {return <html lang="it"><body>{children}</body></html>}
