/**
 * 将后端/远程 HTML 转换为 uni-app x <rich-text mode="native"> 兼容的富文本 HTML
 * - 剔除 script / style / svg 等不支持节点
 * - 将 div / section / blockquote / table / h1-h6 等转换为 p / span / strong / a / img / ul / li
 * - 为文本标签注入显式内联 color，确保 Light/Dark 模式下清晰可读
 */
export function formatHtmlForRichText(rawHtml: string, isDark: boolean): string {
    if (!rawHtml) return '';

    const textPrimary = isDark ? '#f1f5f9' : '#1e293b';
    const textSecondary = isDark ? '#cbd5e1' : '#475569';
    const textMuted = isDark ? '#94a3b8' : '#64748b';
    const accent = '#2b8cee';

    let out = rawHtml
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<svg[\s\S]*?<\/svg>/gi, '');

    // 移除远程协议页顶部的语言切换栏
    out = out.replace(/<div[^>]*class="lang-switch-bar"[^>]*>[\s\S]*?<\/div>/gi, '');

    // 若是完整 HTML 文档，仅提取 body 内部
    const bodyMatch = out.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (bodyMatch && bodyMatch[1]) {
        out = bodyMatch[1];
    }

    // 语义高亮 class 转为内联颜色 span（在清理 class 前处理）
    out = out
        .replace(/<span[^>]*class="[^"]*highlight-red[^"]*"[^>]*>([\s\S]*?)<\/span>/gi, '<span style="color:#ef4444;font-weight:bold;">$1</span>')
        .replace(/<span[^>]*class="[^"]*highlight-purple[^"]*"[^>]*>([\s\S]*?)<\/span>/gi, '<span style="color:#a855f7;font-weight:bold;">$1</span>')
        .replace(/<span[^>]*class="[^"]*highlight-blue[^"]*"[^>]*>([\s\S]*?)<\/span>/gi, '<span style="color:#3b82f6;font-weight:bold;">$1</span>')
        .replace(/<span[^>]*class="[^"]*faq-bullet[^"]*"[^>]*>([\s\S]*?)<\/span>/gi, '<span style="color:#ef4444;font-weight:bold;">$1 </span>');

    // FAQ / 卡片标题 div 转为加粗段落
    out = out.replace(
        /<div[^>]*class="[^"]*(?:faq-title|section-title)[^"]*"[^>]*>([\s\S]*?)<\/div>/gi,
        `<p style="color:${textPrimary};font-weight:bold;margin-bottom:6px;"><strong>$1</strong></p>`,
    );

    // 标题 h1-h6 转为加粗 p（native 模式 h 标签不支持部分颜色样式）
    out = out
        .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, `<p style="color:${textPrimary};font-weight:bold;margin-top:12px;margin-bottom:6px;"><strong>$1</strong></p>`)
        .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, `<p style="color:${textPrimary};font-weight:bold;margin-top:12px;margin-bottom:6px;"><strong>▎ $1</strong></p>`)
        .replace(/<h[3-6][^>]*>([\s\S]*?)<\/h[3-6]>/gi, `<p style="color:${textPrimary};font-weight:bold;margin-top:10px;margin-bottom:4px;"><strong>$1</strong></p>`);

    // 表格与引用块转换为段落
    out = out
        .replace(/<\/?(table|thead|tbody)[^>]*>/gi, '')
        .replace(/<tr[^>]*>/gi, `<p style="color:${textPrimary};margin-bottom:6px;">`)
        .replace(/<\/tr>/gi, '</p>')
        .replace(/<\/t[dh]>/gi, ' ｜ ')
        .replace(/<t[dh][^>]*>/gi, '')
        .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, `<p style="color:${textSecondary};margin-top:8px;margin-bottom:8px;"><i>$1</i></p>`);

    // 移除结构容器标签（避免产生多余空行）
    out = out
        .replace(/<(div|section|article|header|footer|main)[^>]*>/gi, '')
        .replace(/<\/(div|section|article|header|footer|main)>/gi, '<br/>');

    // 清理原有 style，统一注入当前主题文字色（保留上面已写入内联色的 span）
    out = out
        .replace(/<p(?![^>]*style=)([^>]*)>/gi, `<p$1 style="color:${textPrimary};background-color:transparent;margin-bottom:8px;">`)
        .replace(/<li(?![^>]*style=)([^>]*)>/gi, `<li$1 style="color:${textPrimary};background-color:transparent;margin-bottom:6px;">`)
        .replace(/<span(?![^>]*style=)([^>]*)>/gi, `<span$1 style="color:${textPrimary};background-color:transparent;">`)
        .replace(/<small(?![^>]*style=)([^>]*)>/gi, `<small$1 style="color:${textMuted};">`)
        .replace(/<a(?![^>]*style=)([^>]*)>/gi, `<a$1 style="color:${accent};">`);

    // 去掉多余连续 <br/> 及首尾 <br/>
    out = out
        .replace(/(<\/p>\s*)(<br\s*\/?>\s*)+/gi, '$1')
        .replace(/(<br\s*\/?>\s*){2,}/gi, '<br/>')
        .replace(/^(<br\s*\/?>|\s)+/gi, '')
        .replace(/(<br\s*\/?>|\s)+$/gi, '');

    return out.trim();
}

export interface NoticeCardItem {
    bullet: string;
    title: string;
    paragraphs: string[];
}

function stripTags(html: string): string {
    return html
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .trim();
}

/**
 * 尝试将纯文本类 faq-item / section-card 解析为原生卡片数据结构，避免 rich-text native 默认底色产生内框
 */
export function parseNativeNoticeCards(rawHtml: string): NoticeCardItem[] | null {
    if (!rawHtml || /<(img|table|a)\b/i.test(rawHtml)) return null;

    const parts = rawHtml.split(/(?=<div[^>]*class="[^"]*(?:faq-item|section-card)[^"]*"[^>]*>)/i);
    const cards: NoticeCardItem[] = [];

    for (const part of parts) {
        if (!/class="[^"]*(?:faq-item|section-card)/i.test(part)) continue;

        let bullet = '';
        let title = '';
        const titleMatch = part.match(/<div[^>]*class="[^"]*(?:faq-title|section-title)[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
        if (titleMatch && titleMatch[1]) {
            const bulletMatch = titleMatch[1].match(/<span[^>]*class="[^"]*faq-bullet[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
            if (bulletMatch && bulletMatch[1]) {
                bullet = stripTags(bulletMatch[1]);
                title = stripTags(titleMatch[1].replace(bulletMatch[0], ''));
            } else {
                title = stripTags(titleMatch[1]);
                const leadBullet = title.match(/^([•·▪‣◦]+)\s*(.+)$/);
                if (leadBullet) {
                    bullet = leadBullet[1];
                    title = leadBullet[2];
                }
            }
        }

        const bodyHtml = titleMatch ? part.replace(titleMatch[0], '') : part;
        const paragraphs: string[] = [];
        const pReg = /<(?:p|li|div)[^>]*>([\s\S]*?)<\/(?:p|li|div)>/gi;
        let pm: RegExpExecArray | null;
        while ((pm = pReg.exec(bodyHtml)) !== null) {
            const txt = stripTags(pm[1]);
            if (txt) paragraphs.push(txt);
        }
        if (paragraphs.length === 0) {
            const fallback = stripTags(bodyHtml);
            if (fallback) paragraphs.push(fallback);
        }

        if (title || paragraphs.length > 0) {
            cards.push({ bullet, title, paragraphs });
        }
    }

    return cards.length > 0 ? cards : null;
}

export interface HtmlRichSegment {
    type: 'html';
    content: string;
}

export interface HtmlTableSegment {
    type: 'table';
    headers: string[];
    rows: string[][];
}

export type HtmlSegment = HtmlRichSegment | HtmlTableSegment;

function parseTableElement(tableHtml: string): HtmlTableSegment {
    const headers: string[] = [];
    const rows: string[][] = [];
    const trReg = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let trMatch: RegExpExecArray | null;

    while ((trMatch = trReg.exec(tableHtml)) !== null) {
        const trInner = trMatch[1];
        const thMatches = trInner.match(/<th[^>]*>([\s\S]*?)<\/th>/gi);
        if (thMatches && thMatches.length > 0 && headers.length === 0) {
            for (const th of thMatches) {
                headers.push(stripTags(th));
            }
            continue;
        }
        const tdMatches = trInner.match(/<t[dh][^]*?>([\s\S]*?)<\/t[dh]>/gi);
        if (tdMatches && tdMatches.length > 0) {
            rows.push(tdMatches.map((td) => stripTags(td)));
        }
    }

    return { type: 'table', headers, rows };
}

export interface LegalBlock {
    type: 'h1' | 'h2' | 'h3' | 'date' | 'p' | 'li' | 'note' | 'table';
    text?: string;
    headers?: string[];
    rows?: string[][];
}

/**
 * 将远程协议 HTML（privacy/terms/vip_terms）解析为纯原生渲染块，彻底避免 rich-text 色差与表格后截断
 */
export function parseLegalBlocks(rawHtml: string): LegalBlock[] {
    if (!rawHtml) return [];

    let out = rawHtml
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<svg[\s\S]*?<\/svg>/gi, '')
        .replace(/<div[^>]*class="lang-switch-bar"[^>]*>[\s\S]*?<\/div>/gi, '');

    const bodyMatch = out.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (bodyMatch && bodyMatch[1]) {
        out = bodyMatch[1];
    }

    const blocks: LegalBlock[] = [];
    const tokenReg = /<(h1|h2|h3|p|li|table)\b[^>]*>[\s\S]*?<\/\1>|<div[^>]*class="[^"]*(?:date|note)[^"]*"[^>]*>[\s\S]*?<\/div>/gi;
    let match: RegExpExecArray | null;

    while ((match = tokenReg.exec(out)) !== null) {
        const chunk = match[0];
        const tag = (match[1] || '').toLowerCase();

        if (tag === 'table') {
            const tableSeg = parseTableElement(chunk);
            if (tableSeg.headers.length > 0 || tableSeg.rows.length > 0) {
                blocks.push({ type: 'table', headers: tableSeg.headers, rows: tableSeg.rows });
            }
            continue;
        }

        if (!tag) {
            const isDate = /class="[^"]*\bdate\b/i.test(chunk);
            const txt = stripTags(chunk);
            if (txt) {
                blocks.push({ type: isDate ? 'date' : 'note', text: txt });
            }
            continue;
        }

        const txt = stripTags(chunk);
        if (txt) {
            blocks.push({ type: tag as 'h1' | 'h2' | 'h3' | 'p' | 'li', text: txt });
        }
    }

    return blocks;
}

/**
 * 将包含 <table> 的 HTML 拆分为「富文本段」与「原生表格段」，使表格在 Vapor 端完整渲染
 */
export function parseHtmlSegments(rawHtml: string, isDark: boolean): HtmlSegment[] {
    if (!rawHtml) return [];

    const segments: HtmlSegment[] = [];
    const tableReg = /<table[^>]*>[\s\S]*?<\/table>/gi;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = tableReg.exec(rawHtml)) !== null) {
        const before = rawHtml.slice(lastIndex, match.index);
        const formattedBefore = formatHtmlForRichText(before, isDark);
        if (formattedBefore) {
            segments.push({ type: 'html', content: formattedBefore });
        }
        const tableSeg = parseTableElement(match[0]);
        if (tableSeg.headers.length > 0 || tableSeg.rows.length > 0) {
            segments.push(tableSeg);
        }
        lastIndex = match.index + match[0].length;
    }

    const tail = rawHtml.slice(lastIndex);
    const formattedTail = formatHtmlForRichText(tail, isDark);
    if (formattedTail) {
        segments.push({ type: 'html', content: formattedTail });
    }

    return segments;
}

/**
 * 解析公告内容：若包含 faq-item / section-card，拆分为独立卡片列表以 1:1 还原原版卡片排版
 */
export function parseNoticeBlocks(rawHtml: string, isDark: boolean): { isCardList: boolean; blocks: string[] } {
    if (!rawHtml) return { isCardList: false, blocks: [] };

    const cardReg = /<div[^>]*class="[^"]*(?:faq-item|section-card)[^"]*"[^>]*>([\s\S]*?)<\/div>\s*(?=<div[^>]*class="[^"]*(?:faq-item|section-card)|<\/div>\s*$|$)/gi;
    const matches: string[] = [];
    let match: RegExpExecArray | null;

    // 匹配以 <div class="faq-item"> 或 <div class="section-card"> 开头的顶层卡片
    const parts = rawHtml.split(/(?=<div[^>]*class="[^"]*(?:faq-item|section-card)[^"]*"[^>]*>)/i);
    if (parts.length > 1) {
        for (const part of parts) {
            if (!/class="[^"]*(?:faq-item|section-card)/i.test(part)) continue;
            const formatted = formatHtmlForRichText(part, isDark);
            if (formatted) matches.push(formatted);
        }
        if (matches.length > 0) {
            return { isCardList: true, blocks: matches };
        }
    }

    // 兜底正则尝试
    while ((match = cardReg.exec(rawHtml)) !== null) {
        const formatted = formatHtmlForRichText(match[1], isDark);
        if (formatted) matches.push(formatted);
    }
    if (matches.length > 0) {
        return { isCardList: true, blocks: matches };
    }

    return { isCardList: false, blocks: [formatHtmlForRichText(rawHtml, isDark)] };
}
