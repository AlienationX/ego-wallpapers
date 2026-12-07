// 从 static/iconfont/appicons.css 自动生成 components/mdi-icon/iconmap.ts
// 用法：新增/替换字体后执行 npm run icons
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cssPath = resolve(root, 'static/iconfont/appicons.css');
const outPath = resolve(root, 'components/mdi-icon/iconmap.ts');

const css = readFileSync(cssPath, 'utf8');
const re = /\.appicons-([\w-]+)::before\s*\{\s*content:\s*"\\([0-9a-fA-F]+)";?\s*\}/g;

const entries = [];
let match;
while ((match = re.exec(css)) !== null) {
    entries.push([match[1], match[2].toLowerCase()]);
}

if (!entries.length) {
    console.error('未从 appicons.css 解析到任何图标，请检查文件格式');
    process.exit(1);
}

entries.sort((a, b) => a[0].localeCompare(b[0]));

const lines = entries.map(([name, code]) => `    '${name}': '\\u${code}',`).join('\n');
const content = `// 由 appicons.css 自动生成（图标名 -> unicode 码点）\n// 修改图标字体后执行 npm run icons 重新生成，请勿手动编辑\nexport const ICON_MAP: Record<string, string> = {\n${lines}\n};\n`;

writeFileSync(outPath, content, 'utf8');
console.log(`已生成 ${entries.length} 个图标映射 -> ${outPath}`);
