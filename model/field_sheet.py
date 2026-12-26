"""Bundle the blank survey for a phone without requiring a server or internet access."""
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
web = root / "web"
dest = root / "量尺资料"
dest.mkdir(exist_ok=True)
page = (web / "measure.html").read_text()
page = page.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-offline>')
css = (web / "measure.css").read_text()
page = page.replace('<link rel="stylesheet" href="measure.css">', '<style>' + css + '</style>')
scripts = []
for name in ("dimensions", "plan", "calibrate", "measure"):
    js = (web / (name + ".js")).read_text()
    scripts.append(re.sub(r"^import .*?$|^export ", "", js, flags=re.M))
page = page.replace('<script type="module" src="measure.js"></script>',
                    '<script>\n(()=>{\n' + '\n'.join(scripts) + '\n})()\n</script>')
(dest / "诊所量尺-离线版.html").write_text(page)
