import { label, number } from './csv.mjs';

export function analyze(input) {
    const rows = input.map((row, i) => {
        const area = number(row, 'hectareas', i);
        const yieldRate = number(row, 'quintales_ha', i);
        const price = number(row, 'precio_quintal', i);
        const volume = area * yieldRate;
        return [label(row, 'territorio', i), label(row, 'cultivo', i), label(row, 'escenario', i),
            area, yieldRate, price, volume, volume * price];
    });
    return {
        columns: ['Territorio', 'Cultivo', 'Escenario', 'Hectáreas', 'Quintales/ha', 'Precio por quintal',
            'Producción proyectada (quintales)', 'Ingreso bruto proyectado'],
        rows, summary: rows.length + ' escenarios calculados',
    };
}
