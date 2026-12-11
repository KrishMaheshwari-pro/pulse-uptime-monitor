import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import StatusBanner from './StatusBanner.jsx';

describe('StatusBanner', () => {
  it('shows "all systems operational" when nothing is down', () => {
    render(<StatusBanner summary={{ total: 3, up: 3, down: 0, paused: 0, overallUptime: 100 }} />);
    expect(screen.getByText(/all systems operational/i)).toBeInTheDocument();
  });

  it('shows the down count when a monitor is down', () => {
    render(<StatusBanner summary={{ total: 3, up: 2, down: 1, paused: 0, overallUptime: 80 }} />);
    expect(screen.getByText(/1 monitor down/i)).toBeInTheDocument();
  });

  it('renders nothing when there are no monitors', () => {
    const { container } = render(<StatusBanner summary={{ total: 0 }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
