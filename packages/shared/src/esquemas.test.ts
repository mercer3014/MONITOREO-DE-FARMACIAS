import { describe, expect, it } from 'vitest';
import { esquemaActualizarFarmacia, esquemaCrearFarmacia } from './esquemas.js';

describe('esquemas de farmacia', () => {
  it('la edición parcial no inventa campos (no reescribe el estado)', () => {
    expect(esquemaActualizarFarmacia.parse({ nombre: 'X' })).toEqual({ nombre: 'X' });
  });

  it('la creación usa "confirmada" por defecto', () => {
    const r = esquemaCrearFarmacia.parse({ latitud: -17.8, longitud: -63.1, fuente: 'coordenada_manual' });
    expect(r.estado).toBe('confirmada');
  });

  it('texto vacío se guarda como null', () => {
    expect(esquemaActualizarFarmacia.parse({ observacion: '  ' })).toEqual({ observacion: null });
  });
});
