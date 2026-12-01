import { describe, expect, it } from 'vitest';
import { HTMLCS_PATTERNS, ruleOfHtmlcsCode } from '../src/local/htmlcs-compare.ts';

// Session C8: the error codes of HTML_CodeSniffer (pa11y's engine, WCAG2AA) that stand for our seven axe rules.

const P = 'WCAG2AA.Principle';

describe('ruleOfHtmlcsCode', () => {
  it('maps the errors of our six error types to the axe rules', () => {
    expect(ruleOfHtmlcsCode(`${P}1.Guideline1_4.1_4_3.G18.Fail`)).toBe('color-contrast');
    expect(ruleOfHtmlcsCode(`${P}1.Guideline1_4.1_4_3.G145.Fail`)).toBe('color-contrast');
    expect(ruleOfHtmlcsCode(`${P}1.Guideline1_1.1_1_1.H37`)).toBe('image-alt');
    expect(ruleOfHtmlcsCode(`${P}4.Guideline4_1.4_1_2.H91.A.EmptyNoId`)).toBe('link-name');
    expect(ruleOfHtmlcsCode(`${P}4.Guideline4_1.4_1_2.H91.A.NoContent`)).toBe('link-name');
    expect(ruleOfHtmlcsCode(`${P}1.Guideline1_1.1_1_1.H30.2`)).toBe('link-name');
    expect(ruleOfHtmlcsCode(`${P}4.Guideline4_1.4_1_2.H91.Button.Name`)).toBe('button-name');
    expect(ruleOfHtmlcsCode(`${P}1.Guideline1_3.1_3_1.F68`)).toBe('label');
    for (const field of ['InputText', 'InputEmail', 'InputCheckbox', 'Select', 'Textarea']) expect(ruleOfHtmlcsCode(`${P}4.Guideline4_1.4_1_2.H91.${field}.Name`), field).toBe('label');
    expect(ruleOfHtmlcsCode(`${P}3.Guideline3_1.3_1_1.H57.2`)).toBe('html-has-lang');
    expect(ruleOfHtmlcsCode(`${P}3.Guideline3_1.3_1_1.H57.3.Lang`)).toBe('html-lang-valid');
  });

  it('leaves warnings of the same checks and errors of other rules out', () => {
    for (const code of [
      `${P}1.Guideline1_4.1_4_3.G18.Abs`,
      `${P}1.Guideline1_4.1_4_3.G18.BgImage`,
      `${P}1.Guideline1_4.1_4_3.G145.Alpha`,
      `${P}4.Guideline4_1.4_1_2.H91.A.Empty`,
      `${P}4.Guideline4_1.4_1_2.H91.InputButton.Name`,
      `${P}4.Guideline4_1.4_1_2.H91.InputSubmit.Name`,
      `${P}4.Guideline4_1.4_1_2.H91.InputImage.Name`,
      `${P}4.Guideline4_1.4_1_2.H91.Div.Name`,
      `${P}4.Guideline4_1.4_1_2.H91.Select.Value`,
      `${P}1.Guideline1_1.1_1_1.H36`,
      `${P}1.Guideline1_1.1_1_1.H67.1`,
      `${P}3.Guideline3_1.3_1_1.H57.3.XmlLang`,
      `${P}1.Guideline1_3.1_3_1.H44.NonExistent`,
    ]) {
      expect(ruleOfHtmlcsCode(code), code).toBeNull();
    }
  });

  it('gives the page patterns that are valid regular expressions', () => {
    for (const [source] of HTMLCS_PATTERNS) expect(() => new RegExp(source)).not.toThrow();
  });
});
