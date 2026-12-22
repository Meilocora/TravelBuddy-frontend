import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

const mockPdf = { name: 'TravelBuddy - Japan.pdf', uri: 'file:///cache/x.pdf' };
const mockShareText = jest.fn(async (_text: string) => {});
const mockCreatePdf = jest.fn(async (_html: string, _name: string) => mockPdf);
const mockSavePdf = jest.fn(
  async (_pdf: unknown, _title: string): Promise<'saved' | 'cancelled'> =>
    'saved',
);
const mockSharePdf = jest.fn(async (_pdf: unknown, _title: string) => {});
jest.mock('../../utils/shareTrip', () => ({
  shareTextViaWhatsApp: (text: string) => mockShareText(text),
  createPdf: (html: string, name: string) => mockCreatePdf(html, name),
  savePdf: (pdf: unknown, title: string) => mockSavePdf(pdf, title),
  sharePdf: (pdf: unknown, title: string) => mockSharePdf(pdf, title),
}));

import ShareMenu from './ShareMenu';
import { renderWithProviders } from '../../test-utils/render';

const buildText = jest.fn(
  (options: { includeCosts: boolean }) => `text costs=${options.includeCosts}`,
);
const buildHtml = jest.fn(
  (options: { includeCosts: boolean }) => `html costs=${options.includeCosts}`,
);
const onClose = jest.fn();

function renderMenu() {
  return renderWithProviders(
    <ShareMenu
      visible
      title='Japan'
      buildText={buildText}
      buildHtml={buildHtml}
      onClose={onClose}
    />,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('ShareMenu', () => {
  it('sends the text to WhatsApp without costs and closes', async () => {
    renderMenu();

    fireEvent.press(screen.getByLabelText('Send via WhatsApp'));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mockShareText).toHaveBeenCalledWith('text costs=false');
  });

  it('includes costs when the switch is on', async () => {
    renderMenu();

    fireEvent(screen.getByLabelText('Include costs'), 'valueChange', true);
    fireEvent.press(screen.getByLabelText('Share PDF'));

    await waitFor(() => expect(mockSharePdf).toHaveBeenCalled());
    expect(mockCreatePdf).toHaveBeenCalledWith(
      'html costs=true',
      'TravelBuddy - Japan.pdf',
    );
  });

  it('confirms a saved PDF', async () => {
    renderMenu();

    fireEvent.press(screen.getByLabelText('Save as PDF'));

    expect(
      await screen.findByText('Saved as "TravelBuddy - Japan.pdf"'),
    ).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('says nothing when choosing the folder is cancelled', async () => {
    mockSavePdf.mockResolvedValueOnce('cancelled');
    renderMenu();

    fireEvent.press(screen.getByLabelText('Save as PDF'));

    await waitFor(() => expect(mockSavePdf).toHaveBeenCalled());
    expect(screen.queryByText(/Saved as/)).toBeNull();
  });

  it('shows an error when the PDF cannot be created', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockCreatePdf.mockRejectedValueOnce(new Error('print failed'));
    renderMenu();

    fireEvent.press(screen.getByLabelText('Save as PDF'));

    expect(await screen.findByText('Could not create the PDF.')).toBeTruthy();
  });
});
