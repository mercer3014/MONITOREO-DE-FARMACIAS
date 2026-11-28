import { describe, expect, it } from 'vitest';
import { extraerCoordenadas } from './coordenadas.js';

const ok = (texto: string) => {
  const r = extraerCoordenadas(texto);
  if (!r.ok) throw new Error(`No reconoció: ${texto} -> ${JSON.stringify(r)}`);
  return r;
};

describe('extraerCoordenadas', () => {
  it('lee el formato de WhatsApp "Ubicación: lat, lng - enlace"', () => {
    const r = ok('Ubicación: -17.7597468, -63.1823806 - https://maps.google.com/?q=-17.7597468,-63.1823806');
    expect([r.latitud, r.longitud]).toEqual([-17.7597468, -63.1823806]);
    expect(r.fueraDeBolivia).toBe(false);
  });

  it('lee ?q= de maps.google.com', () => {
    const r = ok('https://maps.google.com/?q=-17.839751113512996,-63.12155060470104');
    expect(r.origen).toBe('url_consulta');
    expect(r.latitud).toBeCloseTo(-17.8397511, 6);
  });

  it('prefiere el pin !3d!4d sobre el centro @', () => {
    const r = ok(
      'https://www.google.com/maps/place/Farmacia/@-17.78,-63.18,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d-17.7794452!4d-63.1861563',
    );
    expect(r.origen).toBe('url_pin');
    expect([r.latitud, r.longitud]).toEqual([-17.7794452, -63.1861563]);
  });

  it('usa el centro @ cuando no hay pin', () => {
    const r = ok('https://www.google.com/maps/@-17.7832,-63.1821,15z');
    expect(r.origen).toBe('url_centro');
  });

  it('lee coordenadas sueltas y geo:', () => {
    expect(ok('-17.8125317, -63.132335').origen).toBe('texto_decimal');
    expect(ok('geo:-17.81,-63.13').origen).toBe('uri_geo');
  });

  it('lee grados, minutos y segundos', () => {
    const r = ok(`17°50'23.1"S 63°07'17.6"W`);
    expect(r.latitud).toBeCloseTo(-17.839750, 4);
    expect(r.longitud).toBeCloseTo(-63.121555, 4);
  });

  it('pide resolución en el servidor para enlaces cortos', () => {
    const r = extraerCoordenadas('https://maps.app.goo.gl/9SuJCAs7aPVetGVG9?g_st=aw');
    expect(r).toMatchObject({ ok: false, motivo: 'requiere_resolucion' });
  });

  it('no confunde fechas u horas con coordenadas', () => {
    expect(extraerCoordenadas('27/11/2026 21:51').ok).toBe(false);
    expect(extraerCoordenadas('2026 11 28').ok).toBe(false);
  });

  it('marca puntos fuera de Bolivia y rechaza rangos inválidos', () => {
    expect(ok('40.4168, -3.7038').fueraDeBolivia).toBe(true);
    expect(extraerCoordenadas('https://maps.google.com/?q=95.1,-63.1')).toMatchObject({ ok: false, motivo: 'fuera_de_rango' });
  });
});
