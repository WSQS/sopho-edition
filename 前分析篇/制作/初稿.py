"""将全书初译和原译者复订按希文分段排入。精读各节另用精读程序。"""
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parent / '初稿'


def translations(path):
    body = path.read_text().partition('\n译者附记')[0]
    rows = {}
    for line in body.splitlines():
        if not line.strip():
            continue
        match = re.fullmatch(r'\[(I{1,2}\.\d+\.\d{2})\]\s*(\S.*)', line.strip())
        if not match or match[1] in rows:
            raise ValueError(f'{path} 编号缺失或重复，{line[:50]}')
        rows[match[1]] = match[2]
    return rows


def passages(text, counts):
    # 按合并断词后的希文词数保存分界。同一行可能分属两段，不能只记行号。
    source, locations = '', []
    for ref, line in text['greek'].items():
        part = line[:-1] if line.endswith('-') else line + ' '
        source += part
        locations.extend([ref] * len(part))
    words = list(re.finditer(r'\S+', source))
    if sum(counts) != len(words) or min(counts) < 1:
        raise ValueError('分段与底本不符，请复核 ' + text['first'])
    offset = 0
    for count in counts:
        start = words[offset].start()
        offset += count
        end = words[offset - 1].end()
        yield locations[start:end], source[start:end]


def annotate(tag, zh, greek, lines, entry):
    # 在原译中分出要加注的词。采用稿中相邻的同名词可能来自不同希文。
    original, term, sources = entry['原译'], entry['采用'], entry['原文']
    if not original or not term or not sources or zh.count(original) != len(sources):
        raise ValueError(f'{tag} 译注与原译不符')
    parts = zh.split(original)
    note = entry.get('译注', '这里原文称“中格”，即第一卷第五节（26b36）所说的“第二格”。')
    html = [escape(parts[0])]
    cursor = 0
    for i, (ref, phrase) in enumerate(sources):
        # 同行同形词按底本顺序逐个匹配。合并断词后，仍能查出词首和词尾的页行。
        if not phrase:
            raise ValueError(f'{tag} 译注缺少希文')
        matches = [m for m in re.finditer(r'(?<!\w)' + re.escape(phrase) + r'(?!\w)', greek)
                   if lines[m.start()] == ref]
        if not matches or len(matches) != sources.count([ref, phrase]):
            raise ValueError(f'{tag} 请核对 {ref} 的 {phrase}')
        n = sources[:i].count([ref, phrase])
        match = matches[n]
        if match.start() < cursor:
            raise ValueError(f'{tag} 译注次序与希文不符')
        cursor = match.end()
        last = lines[cursor-1]
        label = ref if ref == last else f'{ref}–{last}'
        if len(matches) > 1:
            label += f' 第 {n+1} 处'
        # 词仍是正文，只有词后的「注」是按钮。标志由样式排出，不混入复制或引用的文字。
        html.append(f'<span class="glossAnchor">{escape(term)}<sup class="citeAnchor">'
                    f'<button type="button" class="gloss" aria-label="查看译注，{escape(term)}，{label}" '
                    f'aria-haspopup="dialog" aria-controls="citePanel" aria-expanded="false" '
                    f'data-ref="{label}" data-greek="{escape(phrase)}" data-gloss="{escape(note)}">'
                    f'</button></sup></span>')
        html.append(escape(parts[i+1]))
    return term.join(parts), ''.join(html)


def load(texts):
    result = {}
    supplements = translations(ROOT / '删括附译.txt')
    supplements.update(translations(ROOT / '删括附译修订.txt'))
    notes = json.loads((ROOT / '校记.json').read_text())
    readings = json.loads((ROOT / '译注.json').read_text())
    for batch in json.loads((ROOT / '分段.json').read_text()):
        folder = ROOT / batch['批次']
        rows = translations(folder / '初译.txt')
        expected = [f'{key}.{i+1:02}' for key, counts in batch['分节'].items() for i in range(len(counts))]
        if list(rows) != expected:
            raise ValueError(f'{folder} 初译与底本的段号不符')
        for file in sorted(folder.glob('修订*.txt')):
            edits = translations(file)
            if edits.keys() - rows.keys():
                raise ValueError(f'{file} 修订段号有误')
            rows.update(edits)
        digest = sha256()
        for key, counts in batch['分节'].items():
            if key in result:
                raise ValueError(f'{key} 重复')
            result[key] = []
            for i, (lines, greek) in enumerate(passages(texts[key], counts), 1):
                digest.update((greek + '\n').encode())
                tag = f'{key}.{i:02}'
                zh = rows[tag]
                note = supplements.pop(tag, '')
                if bool(note) != ('[' in greek):
                    raise ValueError(f'{tag} 删括附译不符')
                deleted = greek.startswith('[') and greek.endswith(']')
                if deleted:
                    zh, note = note, ''
                if not re.search('[一-鿿]', zh) or '不入正文' in zh:
                    raise ValueError(f'{tag} 缺中文')
                annotated = ''
                if tag in readings:
                    zh, annotated = annotate(tag, zh, greek, lines, readings.pop(tag))
                result[key].append((lines[0], lines[-1], greek, zh, note, deleted, notes.pop(tag, ''), annotated))
        if digest.hexdigest() != batch['希文校验']:
            raise ValueError(f'{folder} 希文或分段已变，请核对译文')
    if notes or readings or supplements or list(result) != list(texts):
        raise ValueError('初译与分节目录或附译不符')
    return result


def render(rows):
    guide = '点页行号对照希腊原文　·　英译按节查阅'
    if any(row[-1] for row in rows):
        guide = '点词后的「注」看译注　·　点页行号看希腊文'
    result = [f'<div class="draftText"><div class="draftGuide">{guide}</div>']
    for i, (first, last, gr, zh, note, deleted, caution, annotated) in enumerate(rows, 1):
        label = f'{first}–{last}' if first != last else first
        heading = '<small>校本整段删括 · 附译</small>' if deleted else ''
        extra = f'<aside>方括号内删文附译　{escape(note)}</aside>' if note else ''
        link, description = first, f'对照希腊文 {label}'
        if caution:
            link += ' <span>校</span>'
            description += ' 及编校记'
            extra += f'<aside>编校记　{escape(caution)}</aside>'
        result.append(f'''<section class="draftPassage" id="p{i:02}">{heading}<p>{annotated or escape(zh)}</p>
<details><summary aria-label="{description}">{link}</summary>
<div class="draftSource"><a href="#L{first}">{label}　查看分行原文 ↗</a><p lang="grc">{escape(gr)}</p>{extra}</div></details></section>''')
    result.append('</div>')
    return '\n'.join(result)
