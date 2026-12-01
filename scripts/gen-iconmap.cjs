// 从 appicons.css 提取「图标名 -> unicode 码点」映射，生成 iconmap.ts
// 用途：uni-app x 不支持伪元素（::before），字体图标改为 text 直显 unicode
const fs = require('fs');
const path = require('path');

const cssPath = path.join(__dirname, '../static/iconfont/appicons.css');
const outPath = path.join(__dirname, '../components/mdi-icon/iconmap.ts');
const css = fs.readFileSync(cssPath, 'utf8');

const re = /\.appicons-([a-z0-9-]+)::before\s*\{\s*content:\s*"\\?([a-f0-9]+)"/g;
let m;
const lines = [];
while ((m = re.exec(css))) {
    lines.push(`  '${m[1]}': '\\u${m[2]}',`);
}

const out = `// 由 appicons.css 自动生成（图标名 -> unicode 码点）\n// 生成脚本：scripts/gen-iconmap.cjs（修改 static/icons 后重新运行）\n\nexport const ICON_MAP: Record<string, string> = {\n${lines.join('\n')}\n};\n`;
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, out, 'utf8');
console.log('generated', lines.length, 'icons ->', outPath);
