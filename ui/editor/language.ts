import { KEYWORDS } from '../../core/common/keywords.ts';
import { StreamLanguage } from '@codemirror/language';
import type { StreamParser } from '@codemirror/language';

const WORD_SET = new Set(KEYWORDS.map((entry) => entry.word));

interface PixelCraftState {
  inBlockComment: boolean;
}

const pixelcraftParser: StreamParser<PixelCraftState> = {
  name: 'pixelcraft',
  startState: () => ({ inBlockComment: false }),
  token(stream, state) {
    if (state.inBlockComment) {
      if (stream.skipTo('*/')) {
        stream.match('*/');
        state.inBlockComment = false;
      } else {
        stream.skipToEnd();
      }
      return 'comment';
    }
    if (stream.eatSpace()) return null;

    if (stream.match('//')) {
      stream.skipToEnd();
      return 'comment';
    }
    if (stream.match('/*')) {
      state.inBlockComment = true;
      return 'comment';
    }
    if (stream.match(/^"(?:[^"\\\r\n]|\\.)*"/)) return 'string';
    if (stream.match(/^"(?:[^"\\\r\n]|\\.)*$/)) return 'string.invalid';
    if (stream.match(/^\d+\.\d+/)) return 'number';
    if (stream.match(/^\d+/)) return 'number';

    if (stream.match(/^[A-Za-z_][A-Za-z0-9_]*/)) {
      return WORD_SET.has(stream.current()) ? 'keyword' : 'variableName';
    }

    if (stream.match(/^(==|!=|<=|>=|&&|\|\||\+=|-=)/)) return 'operator';
    if (stream.match(/^[+\-*/%=<>!]/)) return 'operator';
    if (stream.match(/^[()[\]{},;:]/)) return 'punctuation';

    stream.next();
    return 'invalid';
  },
};

export const pixelcraftLanguage = StreamLanguage.define(pixelcraftParser);
