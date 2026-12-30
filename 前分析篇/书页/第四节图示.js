(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const particularMajor = ['有些乙是甲','有些乙不是甲'];
  const particularMinor = ['有些丙是乙','有些丙不是乙'];
  // 每组先给出字母句，再按原例补足量词。末项换了，前提的形式保持不变。
  const examples = [
    {
      id:'p04', title:'动物、人与马或石头', terms:['动物','人','马','石头'],
      citations:[[5],[1],[3,5],[3,4,5]],
      major:['所有乙都是甲'], minor:['没有一个丙是乙'],
      majorSentences:['所有乙都是甲'], minorSentences:['没有一匹丙是乙'],
      contrastMinor:'没有一块丙是乙',
      question:'丙是不是甲', facts:['所有丙都是甲','没有一块丙是甲'],
      notes:[
        '两句都用到乙。要考察的是两端的丙和甲。',
        '“人”在大前提里作主项，在小前提里作谓项。这就是第一格。',
        '我们知道马是动物。仅凭上面两句话，也能推出这一点吗？',
        '马和石头都不是人。两条前提只排除了人的范围，没说末项在动物圈内还是圈外。'
      ],
      descriptions:['人和马都在动物圈内，彼此分开。','人和马都在动物圈内，石头在圈外。'],
      drawing:`<ellipse class="outerRange" cx="109" cy="76" rx="103" ry="70"/>
        <text class="outerTerm" x="109" y="40">动物</text>
        <circle class="middleRange" cx="65" cy="88" r="32"/><text class="middleTerm" x="65" y="96">人</text>
        <g class="original"><circle cx="153" cy="88" r="32"/><text x="153" y="96">马</text></g>
        <g class="contrast"><circle cx="260" cy="88" r="36"/><text x="260" y="96">石头</text></g>`
    },
    {
      id:'p05', title:'科学、线与医学或单位', terms:['科学','线','医学','单位'],
      citations:[[2],[1],[2],[1,2]],
      major:['没有一个乙是甲'], minor:['没有一个丙是乙'],
      majorSentences:['没有一条乙是甲'], minorSentences:['丙不是一条乙'],
      question:'丙是不是甲', facts:['丙是一门甲','丙不是甲'],
      notes:[
        '两条前提都是否定的。先看它们各自排除了什么。',
        '第一句排除了线是科学，第二句排除了医学是线。',
        '医学和线分开，却在科学的范围内。',
        '医学和单位都不是线。一个是科学，另一个不是。'
      ],
      descriptions:['线在科学圈外，医学在圈内。','线和单位都在科学圈外，医学在圈内。'],
      drawing:`<ellipse class="outerRange" cx="71" cy="76" rx="65" ry="70"/>
        <text class="outerTerm" x="71" y="44">科学</text>
        <circle class="middleRange" cx="177" cy="92" r="33"/><text class="middleTerm" x="177" y="100">线</text>
        <g class="original"><circle cx="71" cy="93" r="35"/><text x="71" y="101">医学</text></g>
        <g class="contrast"><circle cx="257" cy="92" r="36"/><text x="257" y="100">单位</text></g>`
    },
    {
      id:'p09', title:'善、状态与明智或无知', terms:['善','状态','明智','无知'],
      citations:[[3],[2],[2,3],[1,2,3]],
      major:particularMajor, minor:['所有丙都是乙'],
      majorSentences:['有些乙是甲的','有些乙不是甲的'], minorSentences:['丙是一种乙'],
      question:'丙是不是甲的', facts:['丙是甲的','丙不是甲的'],
      notes:[
        '大前提只说“有些”。点大前提的句式，试读原文的两种说法。',
        '明智是一种状态。“有些状态”指的恰好是明智吗？',
        '原例取明智为善。它在两个圈重叠的地方。',
        '无知也是一种状态。只说“有些”，并没有指明是哪一种状态。'
      ],
      descriptions:['善和状态有重叠，明智在重叠处。','明智和无知都是状态，明智在善的范围内，无知在它以外。'],
      drawing:`<ellipse class="outerRange" cx="103" cy="76" rx="98" ry="71"/>
        <ellipse class="middleRange" cx="199" cy="76" rx="98" ry="71"/>
        <text class="outerTerm" x="58" y="84">善</text><text class="middleTerm" x="236" y="49">状态</text>
        <g class="original"><circle cx="151" cy="84" r="35"/><text x="151" y="92">明智</text></g>
        <g class="contrast"><circle cx="241" cy="91" r="33"/><text x="241" y="99">无知</text></g>`
    },
    {
      id:'p10', title:'白色、马与天鹅或乌鸦', terms:['白色','马','天鹅','乌鸦'],
      citations:[[2],[1],[1,2],[1,2]],
      major:[...particularMajor,'并非所有乙都是甲'], minor:['没有一个丙是乙'],
      majorSentences:['有些乙是甲的','有些乙不是甲的','并非所有乙都是甲的'],
      minorSentences:['没有一只丙是乙'],
      question:'丙是不是甲的', facts:['丙是甲的','丙不是甲的'],
      notes:[
        '这里把“白色”放在首项。大前提可换成原文列出的三种说法。',
        '第一句说马的颜色。第二句只说天鹅不是马。',
        '按原例，天鹅在白色的范围内，也在马的范围外。',
        '原例取白天鹅和黑乌鸦。都不是马，颜色却不同。'
      ],
      descriptions:['白色和马有重叠，天鹅在白色圈内、马圈外。','天鹅和乌鸦都在马圈外，天鹅在白色圈内，乌鸦在白色圈外。'],
      drawing:`<ellipse class="outerRange" cx="81" cy="76" rx="76" ry="70"/>
        <ellipse class="middleRange" cx="158" cy="76" rx="60" ry="69"/>
        <text class="outerTerm" x="65" y="45">白色</text><text class="middleTerm" x="183" y="84">马</text>
        <g class="original"><circle cx="54" cy="92" r="34"/><text x="54" y="100">天鹅</text></g>
        <g class="contrast"><circle cx="259" cy="92" r="36"/><text x="259" y="100">乌鸦</text></g>`
    },
    {
      id:'p12', terms:['动物','人','白色'],
      citations:[[1],[1,2],[2,3],[2,3]],
      major:['所有乙都是甲'], minor:['有些丙不是乙'],
      majorSentences:['所有乙都是甲'], minorSentences:['有些丙事物不是乙'],
      question:'丙事物是不是甲', facts:['天鹅是甲','雪不是甲'],
      notes:[
        '这里“白色”是末项。原文要从白色事物中取出两个例子。',
        '两条前提承接上一段。说有些白色事物不是人，还能知道什么？',
        '先取白天鹅。它不是人，却是动物。',
        '雪也不是人。白天鹅是动物，雪却不是。'
      ],
      alternate:{
        terms:['无生命之物','人','白色'], citations:[[5],[4,5],[6,7],[6,7]],
        major:['没有一个乙是甲'], majorSentences:['没有一个乙是甲'], facts:['天鹅不是甲','雪是甲'],
        notes:[
          '首项换成“无生命之物”。中项和末项仍是人和白色。',
          '大前提改成全称否定。小前提仍说有些白色事物不是人。',
          '白天鹅不是人，也不是无生命之物。',
          '雪也不是人，却是无生命之物。原来两个例子的答案对调了。'
        ]
      }
    },
    {
      id:'p14', title:'动物、白色与马或石头', terms:['动物','白色','马','石头'],
      citations:[[2],[1],[1,2],[1,2]],
      major:particularMajor, minor:particularMinor,
      majorSentences:['有些乙事物是甲','有些乙事物不是甲'],
      minorSentences:['有些丙是乙的','有些丙不是乙的'],
      question:'丙是不是甲', facts:['所有丙都是甲','没有一块丙是甲'],
      notes:[
        '这里“白色”是中项。两条特称前提都可以换成肯定或否定。',
        '第一句说有些白色事物，第二句说有些马。两处“有些”各指哪些？',
        '马有白的，也有其他颜色的。无论颜色如何，马都是动物。',
        '石头也有白的和其他颜色的。两句的形式照旧，石头却不是动物。'
      ],
      descriptions:['马都在动物圈内，只有一部分在白色圈内。','马在动物圈内，石头在圈外。两个圈都与白色圈部分重叠。'],
      drawing:`<ellipse class="outerRange" cx="78" cy="76" rx="72" ry="71"/>
        <ellipse class="middleRange" cx="152" cy="76" rx="59" ry="71"/>
        <text class="outerTerm" x="54" y="47">动物</text><text class="middleTerm" x="168" y="47">白色</text>
        <g class="original"><circle cx="73" cy="94" r="36"/><text x="73" y="102">马</text></g>
        <g class="contrast"><circle cx="231" cy="94" r="38"/><text x="238" y="102">石头</text></g>`
    }
  ];

  const kinds = ['特称肯定','特称否定','并非所有'];
  const letters = ['甲','乙','丙'];
  const roles = ['首项','中项','末项'];
  const colors = ['outerTerm','middleTerm',''];
  const word = (n,text) => `<b class="${colors[n]}" data-term="${n}">${text}</b>`;
  const fill = (pattern, terms) => pattern.replace(/[甲乙丙]/g, letter=>{
    const n = letters.indexOf(letter);
    return word(n,terms[n]);
  });

  function animateTerms(terms, reading) {
    const starts = [...terms.querySelectorAll('b:last-child')].map(el=>el.getBoundingClientRect());
    reading.querySelectorAll('b').forEach((term,n)=>{
      const from = starts[term.dataset.term], to = term.getBoundingClientRect();
      term.animate([{transform:`translate(${from.left-to.left}px,${from.top-to.top}px)`},{transform:'none'}],
        {duration:460,delay:Math.floor(n/2)*170,easing:'ease-in-out',fill:'backwards'});
    });
  }

  function mount(item) {
    const section = document.getElementById(item.id);
    // 第十二段沿用天鹅与雪的分支图。这里换的是首项，取出的两例都属于白色事物。
    const white = section.querySelector('.whiteThings');
    const figure = white || document.createElement('figure');
    figure.classList.add('termCase');
    if (item.id==='p04') figure.classList.add('animalCase');
    if (!white) {
      figure.innerHTML = `<figcaption><span>编辑图示 · ${item.title}</span></figcaption>`;
      section.append(figure);
    }
    const counter = document.createElement('span');
    figure.querySelector('figcaption').append(counter);
    const scene = document.createElement('div');
    scene.className = 'animalScene';
    scene.innerHTML = `<div class="animalTerms"></div><div class="animalExamples" inert></div>
      <div class="animalReading" aria-live="polite" aria-atomic="true">${['大前提','小前提','考察两端'].map(label=>`<div><small>${label}</small><span></span></div>`).join('')}</div>`;
    const terms = scene.querySelector('.animalTerms');
    const ranges = scene.querySelector('.animalExamples');
    const reading = scene.querySelector('.animalReading');
    const rows = [...reading.children];
    const note = document.createElement('div');
    note.className = 'animalNote';
    figure.append(scene,note);
    if (white) {
      ranges.append(...white.querySelectorAll('.whiteJoint,svg,.instances'));
    } else {
      ranges.innerHTML = `<svg viewBox="0 0 302 152" role="img">${item.drawing}</svg>
        <div role="group" aria-label="选择末项"><small>末项</small>${item.terms.slice(2).map(t=>`<button type="button">${t}</button>`).join('')}</div>`;
    }
    const choices = [...figure.querySelectorAll('button')];
    let data = item;
    const pattern = [item.major,item.minor].map((forms,n)=>{
      const small = rows[n].firstElementChild;
      if (forms.length===1) return null;
      const select = document.createElement('select');
      select.setAttribute('aria-label',small.textContent+'句式');
      select.innerHTML = forms.map(form=>`<option value="${form}"></option>`).join('');
      small.append(select);
      return select;
    });
    function paint(i) {
      const compare = i===3 ? 1 : 0;
      const names = data.terms.slice(0,3);
      if (!white && compare) names[2] = data.terms[3];
      counter.textContent = `第 ${i+1} / 4 步`;
      terms.inert = i>=2;
      ranges.inert = i<2;
      terms.innerHTML = roles.map((role,n)=>`<div><small>${role}</small>${word(n,letters[n])}<i></i>${word(n,names[n])}</div>`).join('');
      if (!white) {
        ranges.querySelector('svg').setAttribute('aria-label',data.descriptions[compare]);
        choices.forEach((button,n)=>button.setAttribute('aria-pressed',i===n+2));
      }
      const [a,b] = pattern.map(select=>select?.selectedIndex ?? 0);
      const forms = [data.major[a],data.minor[b]];
      const minor = compare && data.contrastMinor ? data.contrastMinor : data.minorSentences[b];
      const sentences = i ? [data.majorSentences[a],minor] : forms;
      const words = i ? names : letters;
      for (const n of [0,1]) {
        if (pattern[n]) {
          [...pattern[n].options].forEach((opt,j)=>opt.text = i ? opt.value : kinds[j]);
        } else {
          rows[n].firstElementChild.textContent = (n?'小前提':'大前提') + (i?'　'+forms[n]:'');
        }
        rows[n].lastElementChild.innerHTML = fill(sentences[n],words)+'。';
      }
      const question = i ? data.question : '丙和甲有什么关系';
      rows[2].firstElementChild.textContent = i<2?'考察两端':'原例中的事实';
      rows[2].lastElementChild.innerHTML = i<2 ? fill(question,words)+'？' : fill(data.facts[compare],words)+'。';
      note.textContent = data.notes[i];
      if (item.id==='p04' && i===1) note.insertAdjacentHTML('beforeend',' <a href="../第三十二节/index.html#p08">据中项辨格 ↗</a>');
      if (white && data===item && i===1) note.insertAdjacentHTML('beforeend',' <a href="#p11">核对前提 ↑</a>');
      if (reduce.matches) return;
      if (i===1) animateTerms(terms,reading);
      else if (i>=2) {
        const target = white ? ranges.querySelector('.instances').children[compare] : ranges.querySelector(compare?'.contrast':'.original');
        for (const el of [target,rows[1],rows[2]]) el.animate({opacity:[.25,1]},{duration:320});
      }
    }
    const show = proofSteps(figure,['词项','前提','原例','对照'],i=>data.citations[i],paint);
    for (const select of pattern) if (select) select.onchange = () => {
      if (select.selectedIndex<0) select.selectedIndex = 0;
      show();
    };
    choices.forEach((button,n)=>button.onclick=()=>{
      if (!white) return show(n+2);
      data = n ? {...item,...item.alternate} : item;
      choices.forEach((option,j)=>option.setAttribute('aria-pressed',n===j));
      white.classList.toggle('inanimate',n===1);
      white.querySelectorAll('strong').forEach((answer,j)=>{
        answer.textContent = (n===j?'是':'不是') + button.textContent;
      });
      show();
    });
  }
  examples.forEach(mount);
})();
