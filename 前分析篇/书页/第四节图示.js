(() => {
  'use strict';
  const figure = document.querySelector('#figure.firstFigure');
  const find = selector => figure.querySelector(selector);
  const major = find('[name=major]'), minor = find('[name=minor]');
  const outcome = find('.outcome'), source = find('.caseSource');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // 只列明示全称或特称的前提。26a28–30 另论不定的肯定前提。
  const forms = {
    all: (s,p) => `所有${s}都是${p}`,
    none: (s,p) => `没有一个${s}是${p}`,
    some: (s,p) => `有些${s}是${p}`,
    someNot: (s,p) => `有些${s}不是${p}`
  };
  // 大前提为特称的两行共用原文的论证。
  const particular = {all:'26a30–36', none:'26a36–39', some:'26b21–25', someNot:'26b21–25'};
  const passages = {
    all: {all:'25b37–39', none:'26a2–9', some:'26a23–25', someNot:'26b3–10'},
    none: {all:'25b40–26a2', none:'26a9–13', some:'26a25–28', someNot:'26b10–14'},
    some: particular, someNot: particular
  };
  const cases = {'25b37':'03','25b40':'03','26a2':'04','26a9':'05','26a23':'08','26a25':'08','26a30':'09','26a36':'10','26b3':'11','26b10':'12','26b21':'14'};
  function render() {
    const a = major.value, b = minor.value;
    find('#majorPhrase').textContent = forms[a]('乙','甲');
    find('#minorPhrase').textContent = forms[b]('丙','乙');
    const result = {
      all: {all:'all', some:'some'},
      none: {all:'none', some:'someNot'}
    }[a]?.[b];
    outcome.classList.toggle('broken', !result);
    find('.kind').textContent = result ? '结论 · ' + major.querySelector(`[value=${result}]`).text : '不成三段论';
    find('.verdict').textContent = result ? forms[result]('丙','甲') : '两端无必然结论';
    const ref = passages[a][b];
    const first = ref.split('–')[0];
    source.href = '#L' + first;
    find('.readCase').href = '#p' + cases[first];
    source.setAttribute('aria-label', '读希腊原文 ' + ref);
    source.querySelector('span').textContent = ref;
  }

  // 沿用第一节的扇形弧线。两道短弧会于 Β，结论的长弧只连 Α、Γ。
  const fans = [...figure.querySelectorAll('.fan')];
  for (const fan of fans) {
    const w = fan.viewBox.baseVal.width;
    const y = outcome.contains(fan) ? 1 : 43;
    for (let i=0; i<=16; i++) {
      const t = i/16, h = (y===1 ? 1 : -1)*(51-43*t);
      const path = document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d', `M0 ${y} c${w*(.07+.44*t)} ${h*1.22} ${w*(.56+.37*t)} ${h*.8} ${w} 0`);
      path.setAttribute('pathLength','1');
      fan.append(path);
    }
  }
  function stop() {
    figure.getAnimations({subtree:true}).forEach(animation => animation.cancel());
    find('#replay').hidden = reduce.matches;
  }
  function replay() {
    stop();
    if (reduce.matches) return;
    const ease = 'cubic-bezier(.25,.6,.25,1)';
    fans.forEach((fan,i) => {
      const broken = i===2 && outcome.classList.contains('broken');
      const strokes = broken ? ['0 1 0 1','.46 .08 .46 1','.32 .36 .32 1'] : ['0 1','1 1'];
      [...fan.children].forEach((line,j) => {
        line.animate({strokeDasharray:strokes}, {duration:broken?600:465,delay:i*350+j*10,easing:ease,fill:'backwards'});
      });
    });
    find('.joint').animate({transform:['scaleY(0)','scaleY(1)']},{duration:300,delay:290,easing:ease,fill:'backwards'});
    outcome.animate({opacity:[0,1]},{duration:250,delay:650,fill:'backwards'});
  }
  for (const choice of [major, minor]) choice.addEventListener('change', () => {render(); replay()});
  find('#replay').onclick = replay;
  reduce.addEventListener('change',stop);
  render();
  if (!location.hash || location.hash==='#top') replay(); else stop();

  const examples = document.querySelector('.whiteThings');
  const choices = [...examples.querySelectorAll('button')];
  const answers = examples.querySelectorAll('strong');
  choices.forEach((button,i) => button.onclick=()=>{
    choices.forEach((option,j)=>option.setAttribute('aria-pressed',String(i===j)));
    examples.classList.toggle('inanimate',i===1);
    answers.forEach((answer,j)=>{
      answer.textContent = (i===j?'是':'不是') + button.textContent;
      if (!reduce.matches) answer.animate({opacity:[.3,1]},{duration:280});
    });
  });
})();
