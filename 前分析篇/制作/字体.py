"""可选。版式、文字有较大变动时，重新从本机 Noto 字体制作共享子集。"""
from base64 import b64encode
from io import BytesIO
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

book = Path(__file__).resolve().parents[1]
assets = book / '书页'
fonts = Path('/usr/share/fonts')
archive = book / '制作/分节试读/第一卷第一节/前分析篇-第一卷第一节-精读第二版.html'
license_text = archive.read_text().split('<!-- Noto Serif and Noto Serif CJK SC,')[1].split('-->')[0]
chars = {ord(c) for path in [*book.glob('index.html'), *book.glob('第*卷/**/index.html'), *assets.glob('*.js')] for c in path.read_text() if not c.isspace()} | set(range(32,127))
css = ['/* Noto Serif and Noto Serif CJK SC,' + license_text + '*/']
missing = set(chars)
for family, name, weight, style in [
    ('Classics', 'noto/NotoSerif-Regular.ttf', '300 700', 'normal'),
    ('Classics', 'noto/NotoSerif-Italic.ttf', '300 700', 'italic'),
    ('Song', 'noto-cjk/NotoSerifCJK-Regular.ttc', '300 500', 'normal'),
    ('Song', 'noto-cjk/NotoSerifCJK-SemiBold.ttc', '501 800', 'normal'),
]:
    font = TTFont(fonts / name, fontNumber=2 if family=='Song' else 0)
    requested = chars if family=='Classics' else {c for c in chars if c>255}
    sub = subset.Subsetter()
    sub.populate(unicodes=requested)
    sub.subset(font)
    missing.difference_update(font.getBestCmap())
    stream=BytesIO()
    font.flavor='woff2'
    font.save(stream)
    src=b64encode(stream.getvalue()).decode('ascii')
    css.append(f'@font-face{{font-family:{family};font-weight:{weight};font-style:{style};src:url(data:font/woff2;base64,{src}) format("woff2");font-display:swap}}')
print('交给系统字形的字符', ''.join(chr(c) for c in sorted(missing)))
(assets/'字体.css').write_text('\n'.join(css)+'\n')
