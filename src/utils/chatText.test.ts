import { describe, expect, it } from '@jest/globals';

import { parseChatText, parseInline } from './chatText';

describe('parseInline', () => {
  it('finds bold text, Markdown links and bare addresses', () => {
    expect(
      parseInline(
        'Take the **Alfa Pendular** ([CP](https://www.cp.pt/x)), see https://visitporto.travel.',
      ),
    ).toEqual([
      { text: 'Take the ' },
      { text: 'Alfa Pendular', bold: true },
      { text: ' (' },
      { text: 'CP', url: 'https://www.cp.pt/x' },
      { text: '), see ' },
      { text: 'https://visitporto.travel', url: 'https://visitporto.travel' },
      { text: '.' },
    ]);
  });

  it('keeps plain text as one span', () => {
    expect(parseInline('No links here')).toEqual([{ text: 'No links here' }]);
  });
});

describe('parseChatText', () => {
  it('turns headings, lists and paragraphs into blocks', () => {
    const blocks = parseChatText(
      '## **Route**\n\nLisbon first.\n- 3 days Lisbon\n* 2 days Porto\n2. Day trip to Sintra\n---\n',
    );

    expect(blocks.map((block) => block.kind)).toEqual([
      'heading',
      'paragraph',
      'bullet',
      'bullet',
      'numbered',
    ]);
    expect(blocks[0].spans).toEqual([{ text: 'Route' }]);
    expect(blocks[4]).toEqual({
      kind: 'numbered',
      marker: '2',
      spans: [{ text: 'Day trip to Sintra' }],
    });
  });
});
