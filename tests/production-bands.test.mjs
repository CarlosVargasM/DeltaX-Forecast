import test from 'node:test';
import assert from 'node:assert/strict';
import {productionBands} from '../production-bands.mjs';
const common={country:'El Salvador',territory:'fixture',crop:'cultivo de prueba',period:'2026',source:'fixture',area:2,mode:'plant',rowSpacing:2,plantSpacing:2,plants:4000,low:1,mid:2,high:3,actual:7000,actualSource:'fixture',price:2,currency:'USD'};
test('plant count and theoretical ceiling are distinct',()=>{
 const r=productionBands(common);
 assert.equal(r.capacity,5000);assert.deepEqual(r.bands.map(b=>b.kg),[4000,8000,12000]);
 assert.equal(r.theoreticalMaximum,15000);assert.equal(r.actualPosition,'Dentro de banda');
 assert.equal(r.deviationPct,-12.5);assert.equal(r.actualIncome,14000);
});
test('hectare basis and all three countries',()=>{
 for(const country of ['El Salvador','República Dominicana','Perú']){
 const r=productionBands({...common,country,mode:'hectare',plants:'',rowSpacing:'',plantSpacing:'',low:100,mid:200,high:300,actual:'',price:''});
 assert.deepEqual(r.bands.map(b=>b.kg),[200,400,600]);assert.equal(r.actual,null);assert.equal(r.capacity,null);assert.equal(r.bands[0].income,null);
 }
});
test('missing observations, zero harvest and invalid assumptions',()=>{
 assert.equal(productionBands({...common,actual:0}).actualPosition,'Bajo mínimo');
 assert.equal(productionBands({...common,actual:13000}).actualPosition,'Sobre máximo');
 assert.throws(()=>productionBands({...common,plants:5001}),/capacidad/);
 assert.throws(()=>productionBands({...common,low:4}),/mínimo/);
 assert.throws(()=>productionBands({...common,actualSource:''}),/fuente de producción/);
 assert.throws(()=>productionBands({...common,plantSpacing:''}),/distancias/);
 assert.throws(()=>productionBands({...common,area:0}),/superficie/);
});
