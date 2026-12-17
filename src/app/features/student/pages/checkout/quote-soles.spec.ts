import { quoteSoles } from './quote-soles';

describe('quoteSoles', () => {
  it('separa el IGV incluido de una matrícula de 230 soles', () => {
    expect(quoteSoles('230.00')).toEqual({ base: '194.92', igv: '35.08', freight: '0.00', total: '230.00', currency: 'PEN' });
  });

  it('rechaza un monto vacío o menor a un sol', () => {
    expect(quoteSoles(null)).toBeNull();
    expect(quoteSoles('0.50')).toBeNull();
  });
});
