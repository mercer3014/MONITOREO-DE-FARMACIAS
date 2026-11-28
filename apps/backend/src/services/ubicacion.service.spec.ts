import { lookup } from 'node:dns/promises';
import { UbicacionService } from './ubicacion.service.js';

vi.mock('node:dns/promises', () => ({
  lookup: vi.fn(),
}));

function redireccion(location: string): Response {
  return new Response(null, { status: 302, headers: { location } });
}

function fijarDns(registros: ReadonlyArray<{ address: string; family: number }>) {
  vi.mocked(lookup).mockReset();
  (
    lookup as unknown as {
      mockResolvedValue: (valor: ReadonlyArray<{ address: string; family: number }>) => void;
    }
  ).mockResolvedValue(registros);
}

describe('UbicacionService', () => {
  const cercanas = vi.fn().mockResolvedValue([]);

  function servicio(): UbicacionService {
    return new UbicacionService({ cercanas } as never);
  }

  beforeEach(() => {
    cercanas.mockClear();
    fijarDns([{ address: '142.250.64.110', family: 4 }]);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rechaza un host que no es de Google sin consultarlo', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(servicio().resolver('https://example.com/mapa')).rejects.toMatchObject({ codigo: 'url_no_permitida' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rechaza una IP literal', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(servicio().resolver('https://127.0.0.1/latest')).rejects.toMatchObject({
      codigo: 'url_no_permitida',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rechaza http aunque el enlace traiga coordenadas', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(
      servicio().resolver('http://maps.google.com/?q=-17.7597468,-63.1823806'),
    ).rejects.toMatchObject({ codigo: 'url_no_permitida' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('acepta una cadena de redirecciones hacia Google Maps', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(redireccion('https://maps.app.goo.gl/segunda'))
      .mockResolvedValueOnce(redireccion('https://www.google.com/maps?q=-17.7597468,-63.1823806'))
      .mockResolvedValueOnce(new Response('', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    cercanas.mockResolvedValue([{ codigo: 'F-010', nombre: null, latitud: -17.76, longitud: -63.18, distanciaMetros: 12 }]);

    const resultado = await servicio().resolver('https://maps.app.goo.gl/abc', fetchMock);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ redirect: 'manual', method: 'HEAD' });
    expect(lookup).toHaveBeenCalledWith('maps.app.goo.gl', { all: true });
    expect(lookup).toHaveBeenCalledWith('www.google.com', { all: true });
    expect(resultado.latitud).toBeCloseTo(-17.7597468, 5);
    expect(resultado.longitud).toBeCloseTo(-63.1823806, 5);
    expect(resultado.fueraDeBolivia).toBe(false);
    expect(resultado.urlResuelta).toBe('https://www.google.com/maps?q=-17.7597468,-63.1823806');
    expect(resultado.cercanas).toHaveLength(1);
  });

  it('no sigue una redirección hacia una IP', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(redireccion('https://169.254.169.254/latest'));
    await expect(servicio().resolver('https://maps.app.goo.gl/abc', fetchMock)).rejects.toMatchObject({
      codigo: 'url_no_permitida',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['https://google.xyz/maps', 'https://evil.google.com.attacker.net/maps'])(
    'rechaza el host fuera de la lista %s',
    async (enlace) => {
      const fetchMock = vi.fn();
      await expect(servicio().resolver(enlace, fetchMock)).rejects.toMatchObject({ codigo: 'url_no_permitida' });
      expect(fetchMock).not.toHaveBeenCalled();
      expect(lookup).not.toHaveBeenCalled();
    },
  );

  it.each([
    '127.0.0.1',
    '10.1.2.3',
    '172.16.0.1',
    '192.168.0.5',
    '169.254.169.254',
    '100.64.0.1',
    '0.1.2.3',
    '224.0.0.1',
    '::1',
    'fd00::1',
    'fe80::1',
    'ff02::1',
    '::ffff:10.0.0.5',
  ])('rechaza la IP %s devuelta por el DNS', async (address) => {
    fijarDns([{ address, family: address.includes(':') ? 6 : 4 }]);
    const fetchMock = vi.fn();
    await expect(servicio().resolver('https://maps.app.goo.gl/abc', fetchMock)).rejects.toMatchObject({
      codigo: 'url_no_permitida',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rechaza si alguna de las IPs resueltas es privada', async () => {
    fijarDns([
      { address: '142.250.64.110', family: 4 },
      { address: '192.168.1.10', family: 4 },
    ]);
    const fetchMock = vi.fn();
    await expect(servicio().resolver('https://goo.gl/maps/abc', fetchMock)).rejects.toMatchObject({
      codigo: 'url_no_permitida',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('si HEAD responde 405 reintenta con GET y no lee el cuerpo', async () => {
    const cuerpo = new ReadableStream({
      pull() {
        throw new Error('el cuerpo no debe leerse');
      },
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(cuerpo, { status: 405 }))
      .mockResolvedValueOnce(redireccion('https://www.google.com/maps?q=-17.7597468,-63.1823806'))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));

    const resultado = await servicio().resolver('https://maps.app.goo.gl/abc', fetchMock);

    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ method: 'HEAD' });
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({ method: 'GET' });
    expect(resultado.latitud).toBeCloseTo(-17.7597468, 5);
  });
});
