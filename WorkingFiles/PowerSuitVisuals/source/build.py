"""Assemble src/ into the single-file viewer. Usage: python3 build.py"""
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE / 'src'
OUT = HERE.parent / 'viewer' / 'index.html'
THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.147.0/'
LIBS = ['build/three.min.js', 'examples/js/controls/OrbitControls.js', 'examples/js/environments/RoomEnvironment.js']
# Order matters: geometry kit, then materials, then the suit that uses both, then the page.
SCRIPTS = ['kit.js', 'materials.js', 'suit.js', 'viewer.js']
SHOW_FALLBACK = "document.getElementById('fallback').style.display='grid';"


def read(name):
    return (SRC / name).read_text(encoding='utf-8')


js = '\n'.join(
    ['(function(){', "'use strict';",
     'if(!window.THREE||!THREE.OrbitControls||!THREE.RoomEnvironment){' + SHOW_FALLBACK + 'return;}', 'try{']
    + [read(f) for f in SCRIPTS]
    + ['}catch(err){' + SHOW_FALLBACK + 'console.error(err);}', '})();'])
libs = '\n'.join(f'<script src="{THREE_CDN}{p}"></script>' for p in LIBS)
html = (read('head.html') + '<style>' + read('style.css') + '</style>\n</head>\n<body>\n' + read('body.html')
        + '\n' + libs + '\n<script>\n' + js + '\n</script>\n</body>\n</html>\n')
OUT.parent.mkdir(exist_ok=True)
OUT.write_text(html, encoding='utf-8')
print('wrote', OUT)
