// 字体图标构建：static/icons/*.svg -> static/iconfont/appicons.*
// 用法：把新增的 svg 放到 static/icons 下，执行 npm run icons（会顺带重新生成 iconmap.ts）
const path = require('path');
const fs = require('fs');
const svgtofont = require('svgtofont').default;

const root = path.resolve(__dirname, '..');
const distDir = path.resolve(root, 'static/iconfont');

svgtofont({
    src: path.resolve(root, 'static/icons'),
    dist: distDir,
    fontName: 'appicons',
    css: true,
    outSVGReact: false,
    outSVGPath: false,
    svgicons2svgfont: {
        fontHeight: 1024,
        normalize: true,
    },
})
    .then(() => {
        // 清理 svgtofont 附带生成的预处理器与框架文件
        const unwantedFiles = ['appicons.less', 'appicons.module.less', 'appicons.scss', 'appicons.styl'];
        const unwantedDirs = ['react', 'vue'];

        unwantedFiles.forEach((file) => {
            const filePath = path.join(distDir, file);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        });
        unwantedDirs.forEach((dir) => {
            const dirPath = path.join(distDir, dir);
            if (fs.existsSync(dirPath)) fs.rmSync(dirPath, { recursive: true, force: true });
        });

        // 修正 @font-face，兼容 App-Plus（iOS / Android）多端
        const cssPath = path.join(distDir, 'appicons.css');
        if (fs.existsSync(cssPath)) {
            let cssContent = fs.readFileSync(cssPath, 'utf8');
            const fontFaceBlock = `@font-face {
  font-family: "appicons";
  src: url('~@/static/iconfont/appicons.ttf') format('truetype'),
       url('appicons.ttf') format('truetype'),
       url('appicons.woff2') format('woff2'),
       url('appicons.woff') format('woff');
}`;
            cssContent = cssContent.replace(/@font-face\s*\{[\s\S]*?\}/, fontFaceBlock);
            // 微信小程序 wxss 禁止属性选择器，替换为标准 class 选择器
            cssContent = cssContent.replace(
                /\[class\^=["']appicons-["']\],\s*\[class\*=["']\s*appicons-["']\]/g,
                '.mdi-icon-font, .appicons',
            );
            fs.writeFileSync(cssPath, cssContent);
        }

        console.log('字体图标构建完成：static/iconfont');
    })
    .catch((err) => {
        console.error('字体图标构建失败：', err);
        process.exit(1);
    });
