"""第一卷第四至六节。两条前提和结论都按原文的谓项、主项次序排字母。"""
import json
from pathlib import Path

TEMPLATE = (Path(__file__).resolve().parents[1] / '书页/三格.html').read_text()
FORMS = {
    'all': ('全称肯定', '所有{1}都是{0}'),
    'none': ('全称否定', '没有一个{1}是{0}'),
    'some': ('特称肯定', '有些{1}是{0}'),
    'someNot': ('特称否定', '有些{1}不是{0}'),
}
# 行为大前提，列为小前提，次序同 FORMS。每格为页行、中文段号、原文所得结论（如有）。
# 这里只列明示全称或特称的前提。两条都是特称时，各节分别有一段合论。
FIRST = ('26b21–25', 14)
SECOND = ('27b36–39', 15)
THIRD = ('29a6–10', 14)
CASES = {
    'I.4': [
        [('25b37–39', 3, 'all'), ('26a2–9', 4), ('26a23–25', 8, 'some'), ('26b3–10', 11)],
        [('25b40–26a2', 3, 'none'), ('26a9–13', 5), ('26a25–28', 8, 'someNot'), ('26b10–14', 12)],
        [('26a30–36', 9), ('26a36–39', 10), FIRST, FIRST],
        [('26a30–36', 9), ('26a36–39', 10), FIRST, FIRST],
    ],
    'I.5': [
        [('27a18–20', 4), ('27a9–14', 3, 'none'), ('27b23–28', 12), ('27a36–27b3', 8, 'someNot')],
        [('27a5–9', 2, 'none'), ('27a20–23', 5), ('27a32–36', 7, 'someNot'), ('27b12–23', 10)],
        [('27b32–34', 14), ('27b6–8', 9), SECOND, SECOND],
        [('27b4–6', 9), ('27b28–32', 13), SECOND, SECOND],
    ],
    'I.6': [
        [('28a17–22', 2, 'some'), ('28a30–33', 4), ('28b11–15', 8, 'some'), ('28b22–31', 10)],
        [('28a26–30', 3, 'someNot'), ('28a33–36', 4), ('28b31–35', 11, 'someNot'), ('28b38–29a6', 13)],
        [('28b7–11', 7, 'some'), ('28b36–38', 12), THIRD, THIRD],
        [('28b17–21', 9, 'someNot'), ('28b38–29a2', 13), THIRD, THIRD],
    ],
}


def render(key, greek, copy):
    name, style, major, minor, ends, middle, role, initial = {
        'I.4': ('第一格', 'firstFigure', 'ΑΒ', 'ΒΓ', 'ΑΓ', 'Β', '甲、乙、丙分别记作 Α、Β、Γ。中项乙一主一谓。', 'all'),
        'I.5': ('第二格', 'secondFigure', 'ΜΝ', 'ΜΞ', 'ΝΞ', 'Μ', 'Μ 两次作谓项', 'none'),
        'I.6': ('第三格', 'thirdFigure', 'ΠΣ', 'ΡΣ', 'ΠΡ', 'Σ', 'Σ 两次作主项', 'all'),
    }[key]
    lines = list(greek)
    rows = CASES[key]
    assert len(rows) == len(FORMS)
    for row in rows:
        assert len(row) == len(FORMS)
        for ref, paragraph, *result in row:
            start, end = ref.split('–')
            if end.isdigit():
                end = start[:3] + end
            assert lines.index(start) <= lines.index(end), (key, ref)
            assert f'id="p{paragraph:02}"' in copy and (not result or result[0] in FORMS)

    def options(selected):
        return ''.join(f'<option value="{k}"{" selected" if k == selected else ""}>{v[0]}</option>'
                       for k, v in FORMS.items())

    def relation(pair, selected, attr):
        def term(letter):
            css = 'term middle' if letter == middle else 'term'
            return f'<span class="{css}" aria-hidden="true">{letter}</span>'
        words = pair.translate(str.maketrans('ΑΒΓ', '甲乙丙'))
        phrases = '|'.join(form.format(*words) for _, form in FORMS.values())
        phrase = FORMS[selected][1].format(*words)
        return f'{term(pair[0])}<span {attr} data-phrases="{phrases}">{phrase}</span>{term(pair[1])}'

    ref, p, result = rows[list(FORMS).index(initial)][0]
    return TEMPLATE.format(name=name, style=style, role=role, major_options=options(initial), minor_options=options('all'),
        major=relation(major, initial, 'id="majorPhrase"'), minor=relation(minor, 'all', 'id="minorPhrase"'),
        verdict=relation(ends, result, 'class="verdict"'), kind=FORMS[result][0],
        paragraph=f'{p:02}', first=ref.split('–')[0], ref=ref, cases=json.dumps(rows, ensure_ascii=False))
