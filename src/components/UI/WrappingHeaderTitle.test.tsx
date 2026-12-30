import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import WrappingHeaderTitle from './WrappingHeaderTitle';

describe('WrappingHeaderTitle', () => {
  it('wraps to two lines and shrinks a little before it cuts off', () => {
    render(
      <WrappingHeaderTitle tintColor='#123456'>
        A very long journey name along the whole coast
      </WrappingHeaderTitle>,
    );

    const title = screen.getByRole('header');
    expect(title.props.numberOfLines).toBe(2);
    expect(title.props.adjustsFontSizeToFit).toBe(true);
    expect(title.props.minimumFontScale).toBe(0.8);
    expect(title).toHaveStyle({ color: '#123456', textAlign: 'center' });
  });
});
