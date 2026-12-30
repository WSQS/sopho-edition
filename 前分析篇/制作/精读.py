"""将逐句交译材料、采用稿和编注排成整书精读页。"""
import json
import re
from html import escape
from pathlib import Path

WORK = Path(__file__).resolve().parent
ASSETS = WORK.parent / '书页'


def compact_ref(first, last):
    if first == last:
        return first
    end = last[3:] if first[:3] == last[:3] else last
    return f'{first}–{end}'


def align(folder, config, source):
    materials = (folder / 'Gemini 初译材料.md').read_text()
    draft = (folder / '译校记录' / config['draft']).read_text()
    tags = r'(\d\d\.\d+)'
    pairs = re.findall(r'^\[' + tags + r'\] (\d+[ab]\d+)–(\d+[ab]\d+)\n\n(.+)\n\n(.+)$', materials, re.M)
    chinese = re.findall(r'^\[' + tags + r'\] (.+)$', draft, re.M)
    greek = '\n'.join(source['greek'].values()).replace('-\n', '').replace('\n', ' ')
    assert ' '.join(p[3] for p in pairs) == greek, folder
    assert ' '.join(p[4] for p in pairs) == ' '.join(source['english']), folder
    assert [p[0] for p in pairs] == [p[0] for p in chinese], folder
    tags_seen = {pair[0] for pair in pairs}
    for field in ('breaks', 'notes', 'terms', 'supplements'):
        assert set(config.get(field, ())) <= tags_seen, (folder, field)
    paragraphs = [dict(title=t, units=[]) for t in config['titles']]
    for (tag, first, last, gr, en), (_, zh) in zip(pairs, chinese, strict=True):
        n, u = map(int, tag.split('.'))
        p = paragraphs[n-1]
        assert u == len(p['units']) + 1 and first in source['greek'] and last in source['greek']
        if u == 1:
            start = first
        p['ref'] = compact_ref(start, last)
        unit = dict(zh=zh, gr=gr, en=en, ref=compact_ref(first,last))
        if tag in config['notes']:
            unit['note'] = config['notes'][tag]
        p['units'].append(unit)
    assert all(p['units'] for p in paragraphs)
    return paragraphs


def render_article(folder, config, paragraphs):
    pieces = []
    for n, para in enumerate(paragraphs, 1):
        spans = []
        for u, unit in enumerate(para['units'], 1):
            tag = f'{n:02}.{u}'
            text = escape(unit['zh'])
            extra = config.get('supplements', {}).get(tag)
            if extra:
                assert extra in text, (tag, extra, text)
                text = text.replace(extra, f'<em>{extra}</em>', 1)
            for word, original in config['terms'].get(tag, {}).items():
                assert word in text, (tag, word, text)
                text = text.replace(word, f'<strong>{word}</strong><span class="term">（<span lang="grc">{original}</span>）</span>', 1)
            if tag in config['breaks']:
                spans.append('</p>\n    <p>')
            spans.append(f'<span data-u="{u}">{text}</span>')
        ref, title = para['ref'], escape(para['title'])
        art = (folder / '段间图.html').read_text() if n == config['insert'] else ''
        pieces.append(f'''  <section id="p{n:02}" aria-label="第{n}段　{title}">
   <button class="ref" data-heading="{title}" aria-label="{ref} 整段对照" aria-haspopup="dialog">{ref}</button>
   <div class="copy">
    <p>{''.join(spans)}</p>
   </div>
{art}  </section>''')
    return '\n'.join(pieces)


def prepare(item, source, template):
    """沿用第二节的点读、目录和浮窗，节首图和正文分别编排。"""
    label = item['label']
    folder = WORK / '精读' / ('第一卷' + label)
    config = json.loads((folder / '编注.json').read_text())
    paragraphs = align(folder, config, source)
    article = render_article(folder, config, paragraphs)
    styles, icons, _, copy, panel = template
    styles = styles[:styles.index('.choices{')] + '</style>\n<link rel="stylesheet" href="../../书页/精读.css">'
    figure = (ASSETS / '第三节图示.html').read_text() if label == '第三节' else ''
    copy = copy[:copy.index('<article')] + f'<article aria-label="{label}中文试译">\n{article}\n </article>'
    legend = f'''<h3>读法</h3>
  <p>点语句看希腊文和英译，点页行号核对整段。左右方向键可逐处读，按 Esc 或点浮窗外收起。点节名展开段落目录。</p>
  <h3>本节图示</h3><p>{escape(config['guide'])}</p>
  <h3>译文与增补</h3>
  <p>点线标出主要的译者补词，其他省略与展开见语句对照。甲、乙、丙对应 Α、Β、Γ。节题、段题、分段、希腊文括注和图示由编辑添加。相邻两段可以共用一个页行。</p>
  <h3>版本与译校</h3>
  <p>{item['first']}–{item['last']}，据 Bibliotheca Augustana 所录 W. D. Ross 校本，牛津，1964 年。英译据 A. J. Jenkinson 的 <i lang="en">Prior Analytics</i>，The Internet Classics Archive。</p>
  <p>Gemini 据希腊文独立翻译，GPT 审校。{escape(config['edition'])}　<a href="../../制作/精读/版本核查.md">版本核查 ↗</a></p>
 </div>
</template>
<script>
const paragraphs = {json.dumps(paragraphs, ensure_ascii=False, indent=2)};
'''
    shared = panel[panel.index('const $ = id'):panel.index('const reduce =')]
    controls = panel[panel.index('function reading(item)'):].replace('第一卷第二节', folder.name)
    controls = controls.replace('title = p.ref +', 'title = (full ? p.ref : p.units[node.dataset.u-1].ref) +')
    panel = panel[:panel.index('<h3>读法')] + legend + shared + controls
    return styles, icons, figure, copy, panel
