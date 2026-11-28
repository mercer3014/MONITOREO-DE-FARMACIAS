import { TIPOS_CAMPO, type TipoCampo } from '@farmacia/shared';
import { valorCampoValido } from './campos.js';

const OPCIONES = ['Farmacia', 'Botica', 'Droguería o distribuidora', 'Otro'];

describe('valorCampoValido', () => {
  const casos: [TipoCampo, string, boolean][] = [
    ['texto', 'Centro', true],
    ['texto_largo', 'Atiende de lunes a sábado.', true],
    ['numero', '12', true],
    ['numero', '-3.5', true],
    ['numero', '1,5', true],
    ['numero', '10a', false],
    ['numero', '0x10', false],
    ['si_no', 'si', true],
    ['si_no', 'no', true],
    ['si_no', 'SI', false],
    ['opcion', 'Botica', true],
    ['opcion', 'Farmacia privada', false],
    ['fecha', '2026-02-28', true],
    ['fecha', '2026-02-31', false],
    ['fecha', '28/02/2026', false],
    ['telefono', '+591 700-0000', true],
    ['telefono', '(3) 334-2211', true],
    ['telefono', '123', false],
    ['telefono', 'abc12345', false],
    ['url', 'https://ejemplo.bo/ficha', true],
    ['url', 'http://ejemplo.bo', true],
    ['url', 'ftp://ejemplo.bo', false],
    ['url', 'javascript:alert(1)', false],
  ];

  it.each(casos)('%s «%s» → %s', (tipo, valor, esperado) => {
    expect(valorCampoValido(tipo, valor, tipo === 'opcion' ? OPCIONES : null)).toBe(esperado);
  });

  it('cubre todos los tipos del catálogo', () => {
    for (const tipo of TIPOS_CAMPO) {
      expect(typeof valorCampoValido(tipo, 'x', null)).toBe('boolean');
    }
  });
});
