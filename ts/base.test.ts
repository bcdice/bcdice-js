import { expect } from 'chai';
import Base from './base';
import { mockRandomizer } from './test/randomizer';

describe('Base', () => {
  it('evaluates "2D6>=2"', () => {
    const base = new Base('2d6>=2');

    mockRandomizer(base)
      .onCall(0).returns(1)
      .onCall(1).returns(2);

    const result = base.eval();

    expect(result?.text).to.equal('(2D6>=2) ＞ 3[1,2] ＞ 3 ＞ 成功');
    expect(result?.rands).to.deep.equal([[1, 6], [2, 6]]);

    expect(result?.secret).to.be.false;
    expect(result?.success).to.be.true;
    expect(result?.failure).to.be.false;
    expect(result?.critical).to.be.false;
    expect(result?.fumble).to.be.false;

    expect(result?.detailedRands).to.deep.equal([
      { kind: 'normal', sides: 6, value: 1 },
      { kind: 'normal', sides: 6, value: 2 },
    ]);
  });


  it('preserves old JavaScript edge trimming for system-specific rolls', async () => {
    const { default: DynamicLoader } = await import('./loader/dynamic_loader');
    const System = await new DynamicLoader().dynamicLoad('AFF2e');
    const cases = [
      '\u3000FF13+2',
      '\u00A0FF13+2\u00A0',
      '\uFEFFFF13+2\r\n',
      '\u0000\u3000FF13+2\tコメント',
      '\u3000SFF13+2',
    ];

    for (const input of cases) {
      const game = new System(input);
      const random = mockRandomizer(game).onCall(0).returns(1).onCall(1).returns(2);
      const result = game.eval();
      expect(result?.text).to.equal('(2D6<=15) ＞ 3[1,2] ＞ 成功');
      expect(result?.secret).to.equal(input.includes('SFF'));
      expect(random.args).to.deep.equal([[6], [6]]);
    }
  });

  it('preserves command comments, Choice interiors, and Unicode-only null', () => {
    const dice = new Base('1D1\u00A0コメント');
    mockRandomizer(dice).returns(1);
    expect(dice.eval()?.text).to.equal('(1D1) ＞ 1');

    const choice = new Base('choice[A\u3000B,C]');
    mockRandomizer(choice).returns(1);
    expect(choice.eval()?.text).to.equal('(choice[A\u3000B,C]) ＞ A\u3000B');

    expect(Base.eval('\u3000')).to.be.null;
  });

  it('evaluates static', () => {
    const result = Base.eval('2d6>=2');
    expect(result?.text).to.match(/^\(2D6>=2\) ＞ /);
  });
});
