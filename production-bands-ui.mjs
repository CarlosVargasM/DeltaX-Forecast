import {productionBands} from './production-bands.mjs';
import {encodeCsv} from './csv.mjs';
const $=id=>document.getElementById(id);
const form=$('bands-form'),country=$('country'),status=$('bands-status'),body=$('bands-rows'),exportButton=$('bands-export');
let result=null;
const fields=['territory','crop','period','source','area','mode','plants','rowSpacing','plantSpacing','low','mid','high','actual','actualSource','price','currency'];
const fmt=v=>v===null||v===undefined?'Sin dato':typeof v==='number'?v.toLocaleString('es',{maximumFractionDigits:2}):v;
function reset(){result=null;body.replaceChildren();exportButton.disabled=true;status.textContent='';$('bands-chart').replaceChildren();}
function syncMode(){const plant=$('bands-mode').value==='plant';for(const k of ['plants','rowSpacing','plantSpacing']){const e=$('bands-'+k);e.disabled=!plant;if(!plant)e.value='';} $('bands-rate-unit').textContent=plant?'kg por planta productiva durante el período':'kg por hectárea durante el período';}
function row(values){const tr=document.createElement('tr');for(const value of values){const td=document.createElement('td');td.textContent=fmt(value);tr.append(td);}body.append(tr);}
function show(r){
 for(const b of r.bands)row([b.kind,b.kg,b.income]);
 row(['Producción observada',r.actual,r.actualIncome]);
 const entries=[...r.bands.map(b=>[b.kind,b.kg]),['Observada',r.actual]].filter(x=>x[1]!==null);
 const max=Math.max(1,...entries.map(x=>x[1]));
 for(const [name,value] of entries){const label=document.createElement('div'),bar=document.createElement('progress');bar.max=max;bar.value=value;bar.setAttribute('aria-label',name+' '+fmt(value)+' kg');label.textContent=name+' · '+fmt(value)+' kg';$('bands-chart').append(label,bar);}
 status.textContent=r.actualPosition+' · Base: '+r.basis+' · Capacidad geométrica (plantas): '+fmt(r.capacity)+' · Techo geométrico (kg): '+fmt(r.theoreticalMaximum)+' · Desviación respecto al promedio (%): '+fmt(r.deviationPct)+' · Moneda: '+fmt(r.currency)+'. Bandas deterministas, no probabilidades ni garantías.';
 exportButton.disabled=false;
}
form.addEventListener('input',()=>{syncMode();reset();});
country.addEventListener('change',reset);
form.addEventListener('submit',e=>{e.preventDefault();reset();try{const data=Object.fromEntries(fields.map(k=>[k,$('bands-'+k).value]));result=productionBands({...data,country:country.value});show(result);}catch(e){status.textContent=e.message;}});
exportButton.addEventListener('click',()=>{if(!result)return;const r=result;
 const headers=['pais','territorio','cultivo','periodo','fuente_rendimientos','ha','base','plantas_declaradas','capacidad_geometrica','tipo','produccion_kg','precio_kg','moneda','valor_bruto','fuente_observada','techo_geometrico_kg','posicion_observada'];
 const common=[r.country,r.territory,r.crop,r.period,r.source,r.area,r.basis,r.plants??'',r.capacity??''];
 const rows=[headers,...r.bands.map(b=>[...common,b.kind,b.kg,r.price??'',r.currency??'',b.income??'','',r.theoreticalMaximum??'','']),[...common,'observada',r.actual??'',r.price??'',r.currency??'',r.actualIncome??'',r.actualSource??'',r.theoreticalMaximum??'',r.actualPosition]];
 const url=URL.createObjectURL(new Blob([encodeCsv(rows)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='DeltaX-Forecast-bandas.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
syncMode();
