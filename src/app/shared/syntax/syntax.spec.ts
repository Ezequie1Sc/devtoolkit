import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { CodeViewComponent } from '../components/code/code-view.component';
import { tokenizeJson, tokenizeJwt, tokenizeRegex, toLines, Token } from './syntax';

const join = (tokens: Token[]) => tokens.map((t) => t.t).join('');
const kindOf = (tokens: Token[], text: string) => tokens.find((t) => t.t === text)?.k;

describe('syntax highlighting', () => {
  it('classifies JSON keys, strings, numbers, booleans, null and punctuation', () => {
    const src = '{\n  "a": "x\\n", "n": -1.5e3, "b": true, "z": null, "l": [1]\n}';
    const tokens = tokenizeJson(src);
    expect(join(tokens)).toBe(src);
    expect(kindOf(tokens, '"a"')).toBe('key');
    expect(kindOf(tokens, '\\n')).toBe('escape');
    expect(kindOf(tokens, '-1.5e3')).toBe('number');
    expect(kindOf(tokens, 'true')).toBe('bool');
    expect(kindOf(tokens, 'null')).toBe('null');
    expect(kindOf(tokens, '[')).toBe('punct');
  });

  it('marks invalid JSON fragments without altering the text', () => {
    const src = '{ "a": undefined }';
    const tokens = tokenizeJson(src);
    expect(join(tokens)).toBe(src);
    expect(kindOf(tokens, 'undefined')).toBe('invalid');
  });

  it('splits a JWT into header, payload and signature', () => {
    const tokens = tokenizeJwt('aaa.bbb.ccc');
    expect(tokens.map((t) => t.k)).toEqual([
      'jwt-header',
      'punct',
      'jwt-payload',
      'punct',
      'jwt-signature',
    ]);
  });

  it('classifies regex groups, classes, quantifiers, escapes, anchors and alternation', () => {
    const src = '^(?<y>\\d{4})-[a-z]+|x*$';
    const tokens = tokenizeRegex(src);
    expect(join(tokens)).toBe(src);
    expect(kindOf(tokens, '(?<y>')).toBe('group');
    expect(kindOf(tokens, '\\d')).toBe('escape');
    expect(kindOf(tokens, '{4}')).toBe('quant');
    expect(kindOf(tokens, '[a-z]')).toBe('class');
    expect(kindOf(tokens, '|')).toBe('op');
    expect(kindOf(tokens, '^')).toBe('anchor');
  });

  it('splits tokens into lines', () => {
    expect(toLines(tokenizeJson('{\n}')).length).toBe(2);
  });

  it('renders user content as text, never as HTML', () => {
    const fixture = TestBed.createComponent(CodeViewComponent);
    fixture.componentRef.setInput('code', '{"x": "<img src=x onerror=alert(1)>"}');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('img')).toBeNull();
    expect(el.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(el.querySelector('.tok-key')?.textContent).toBe('"x"');
    expect(el.querySelectorAll('.code-gutter').length).toBe(1);
  });
});
