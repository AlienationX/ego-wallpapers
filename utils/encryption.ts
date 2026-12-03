// utils/encryption.ts —— token 存储混淆
// 注意：uni-app x 的 uts 不支持 crypto-js（CommonJS/UMD，无 default 导出），
// 此处用纯 JS 的 XOR + Hex 做可逆混淆，仅用于避免 token 明文落盘，不等同于安全加密。
// 如需强加密，请改用 App 端原生插件（Android Keystore / iOS Keychain）。
const SECRET = 'wallpaper-app-secret-key';
const PREFIX = 'x1';

const xorHexEncode = (input: string): string => {
    let out = '';
    for (let i = 0; i < input.length; i++) {
        const code = (input.charCodeAt(i) ^ SECRET.charCodeAt(i % SECRET.length)) & 0xff;
        out += (code < 16 ? '0' : '') + code.toString(16);
    }
    return out;
};

const xorHexDecode = (hex: string): string => {
    let out = '';
    for (let i = 0; i < hex.length; i += 2) {
        const code = parseInt(hex.substring(i, i + 2), 16) ^ SECRET.charCodeAt((i / 2) % SECRET.length);
        out += String.fromCharCode(code & 0xff);
    }
    return out;
};

/** 混淆加密（返回带前缀的 hex 字符串，先 encodeURIComponent 避免非 ASCII 字符高位截断） */
export const encrypt = (data: string | object): string => {
    const input = typeof data === 'object' ? JSON.stringify(data) : String(data ?? '');
    if (!input) return '';
    return PREFIX + xorHexEncode(encodeURIComponent(input));
};

/** 解密（兼容未混淆的旧明文） */
export const decrypt = (ciphertext: string): string => {
    if (!ciphertext) return '';
    if (!ciphertext.startsWith(PREFIX)) {
        // 旧数据/明文直接返回
        return ciphertext;
    }
    const hex = ciphertext.substring(PREFIX.length);
    const isHex = hex.length > 0 && hex.length % 2 === 0 && /^[0-9a-f]+$/i.test(hex);
    if (!isHex) return ciphertext;
    const decoded = xorHexDecode(hex);
    try {
        return decodeURIComponent(decoded);
    } catch (e) {
        return decoded;
    }
};
