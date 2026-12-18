import React from 'react';
import { screen } from '@testing-library/react';
import { render } from '../../test/test-utils';
import ShippingInformationPage from '../ShippingInformationPage';
import { UK_SHIPPING_BANDS, formatGbp } from '../../utils/shippingBands';

// UK delivery (Royal Mail Special Delivery) is priced by the order's goods
// value — owner decision 17 Dec 2026. The page must show every band and never
// the old flat £20.45; the international rate is unchanged.
describe('ShippingInformationPage — UK delivery priced by order value', () => {
  it('lists each UK band with its price instead of a flat rate', () => {
    render(<ShippingInformationPage />);
    const uk = screen.getByRole('heading', { name: 'United Kingdom' }).closest('.card');
    expect(uk).toHaveTextContent('Royal Mail Special Delivery');
    for (const band of UK_SHIPPING_BANDS) {
      expect(uk).toHaveTextContent(`Order value up to ${formatGbp(band.upTo)}`);
      expect(uk).toHaveTextContent(formatGbp(band.cost));
    }
    expect(uk).not.toHaveTextContent('£20.45');
  });

  it('leaves the international rate as it was', () => {
    render(<ShippingInformationPage />);
    const international = screen.getByRole('heading', { name: 'International Shipping' }).closest('.card');
    expect(international).toHaveTextContent('£13.95');
  });
});
