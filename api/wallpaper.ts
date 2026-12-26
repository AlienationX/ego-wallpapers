// api/wallpaper.ts —— 壁纸业务接口（由 api/wallpaper.js 迁移）
import { request, uploadRequest, streamRequest, getDeviceId } from '@/api/request';
import { CHANNEL } from '@/constants';

// 访问接口
export const apiPostAccess = (data = {}) => request({ url: '/access/', data, method: 'POST' });

// 获取 banner
export const apiGetBanner = () => request({ url: '/banner/' });

// 获取随机推荐图片（支持可选 classify_type / limit 等过滤参数）
export const apiGetRandomDay = (data = {}) => request({ url: '/wall/random_daily/', data });

// 获取每日精选/福利壁纸
export const apiGetDailyFeatured = () => request({ url: '/wall/daily_featured/' });

// 获取桌面小组件每日精选数据
export const apiGetWidgetDaily = (data = {}) => request({ url: '/widget/daily/', data });

// 获取桌面小组件随机壁纸
export const apiGetWidgetRandom = (data = {}) => request({ url: '/widget/random/', data });

// 获取随机推荐图片
export const apiGetRandomRecommend = (data = {}) => request({ url: '/wall/random_recommend/', data });

// 获取 TOP 榜图片
export const apiGetTopWall = (data = {}) => request({ url: '/wall/top/', data });

// 获取通知
export const apiGetNotice = (data = {}, id = '') => request({ url: id ? `/notice/${id}/` : '/notice/', data });

// 获取分类
export const apiGetClassify = (data = {}) => request({ url: '/classify/', data });

// 获取专题列表
export const apiGetSubjects = (data = {}) => request({ url: '/subject/', data });

// 获取专题详情
export const apiGetSubjectDetail = (id: string | number, data = {}) => request({ url: `/subject/${id}/`, data });

// 获取分类下的所有图片
export const apiGetClassList = (data = {}) => request({ url: '/wall/', data });

// 获取单张壁纸详情
export const apiGetWallDetail = (id = '') => request({ url: `/wall/${id}/` });

// 获取新增壁纸数量
export const apiGetCheckUpdates = (data = {}) => request({ url: '/wall/check_updates/', data });

// 搜索
export const apiGetSearchData = (data = {}) => request({ url: '/wall/search/', data });

// 热门搜索关键词
export const apiGetHotKeywords = () => request({ url: '/wall/hot_keywords/', method: 'GET' });

// 增加图片访问量
export const apiPostIncrementViews = (id = '') => request({ url: `/wall/${id}/increment_views/`, method: 'POST' });

// 增加图片下载量
export const apiPostIncrementDownloads = (id = '') => request({ url: `/wall/${id}/increment_downloads/`, method: 'POST' });

// 微信登录
export const apiPostLoginByWechat = (data = {}) => request({ url: '/login/wechat/', data, method: 'POST' });

// 华为登录
export const apiPostLoginByHuawei = (data = {}) => request({ url: '/login/huawei/', data, method: 'POST' });

// 登录
export const apiPostLogin = (data = {}) => request({ url: '/login/', data, method: 'POST' });

// 注册
export const apiPostRegister = (data = {}) => request({ url: '/register/', data, method: 'POST' });

// 获取用户个人信息
export const apiGetProfile = () => request({ url: '/user/me/', isAuth: true });

// 扣除能量
export const apiPostConsumeEnergy = (data = {}) => request({ url: '/user/consume_energy/', data, method: 'POST', isAuth: true });

// 获取能量
export const apiPostEarnEnergy = (data = {}) => request({ url: '/user/earn_energy/', data, method: 'POST', isAuth: true });

// 反馈
export const apiPostFeedback = (data = {}) =>
    request({ url: '/feedback/', data: { channel: CHANNEL, device_id: getDeviceId(), ...data }, method: 'POST' });

// 获取版本与广告配置
export const apiGetVersionConfig = (data = {}) => request({ url: '/versions/', data, method: 'GET' });

// 上传反馈图片
export const apiUploadFeedback = async (data: any = {}) => {
    const images = data.images || [];
    const { images: _ignored, ...formData } = data;

    // #ifdef MP-WEIXIN
    if (images.length > 0) {
        const uploadPromises = images.map((uri: string) =>
            uploadRequest({ url: '/feedback/upload_image/', filePath: uri, name: 'image' }),
        );
        const uploadResults = await Promise.all(uploadPromises);
        const uploadedImages: unknown[] = [];
        uploadResults.forEach((res: any) => {
            const list = res?.data?.images || res?.images || [];
            uploadedImages.push(...list);
        });
        return apiPostFeedback({ ...formData, images: uploadedImages });
    }
    return apiPostFeedback(formData);
    // #endif

    // #ifndef MP-WEIXIN
    const files = images.map((uri: string, index: number) => ({ name: `images_${index}`, uri }));
    return uploadRequest({
        url: '/feedback/',
        files,
        data: { channel: CHANNEL, device_id: getDeviceId(), ...formData },
    });
    // #endif
};

// 用户操作（自动附加渠道）
export const apiPostActions = (data = {}) => request({ url: '/actions/', data: { ...data, channel: CHANNEL }, method: 'POST', isAuth: true });

// 获取用户操作数据
export const apiGetActions = (data = {}) => request({ url: '/actions/', data, isAuth: true });

// 更新头像
export const apiUploadProfile = (data: any = {}) =>
    uploadRequest({ url: '/user/update_profile/', filePath: data.avatar, name: 'avatar', data, isAuth: true });

// 更新个人信息
export const apiPostProfile = (data = {}) => request({ url: '/user/update_profile/', data, method: 'POST', isAuth: true });

// 修改密码
export const apiPostChangePassword = (data = {}) => request({ url: '/user/change_password/', data, method: 'POST', isAuth: true });

// 重置密码
export const apiPostResetPassword = (data = {}) => request({ url: '/verify/reset_password/', data, method: 'POST' });

// 注销用户
export const apiPostDeactivateUser = (data = {}) => request({ url: '/user/deactivate/', data, method: 'POST', isAuth: true });

// 发送邮件验证码
export const apiPostSendEmailCode = (data = {}) => request({ url: '/verify/send_email_verification_code/', data, method: 'POST' });

// 校验验证码
export const apiPostVerifyCode = (data = {}) => request({ url: '/verify/', data, method: 'POST' });

// 编辑壁纸
export const apiPostUpdateWall = (data = {}) => request({ url: '/wall/', data, method: 'POST', isAuth: true });

// 更新分类图片
export const apiPostClassifyPicUrl = (data = {}, id = '') =>
    request({ url: `/classify/${id}/update_picurl/`, data, method: 'POST', isAuth: true });

// 奖励用户
export const apiPostRewards = (data = {}) => request({ url: '/rewards/', data, method: 'POST' });

// 获取相似壁纸
export const apiGetSimilarWall = (id = '') => request({ url: `/similar/${id}/precomputed/`, method: 'GET' });

// 推荐壁纸
export const apiPostRecommend = (data = {}) => request({ url: '/recommend/', data, method: 'POST' });

// 发现分析
export const apiPostDiscoverAnalyze = (data = {}) => request({ url: '/discover/', data, method: 'POST', timeout: 180000 });

// 发现分析流式
export const apiPostDiscoverStream = (data = {}, options = {}) =>
    streamRequest({ url: '/discover/stream/', data, method: 'POST', timeout: 180000, ...options });

// 获取最新一期每日必应壁纸
export const apiGetDailyBing = () => request({ url: '/wall/daily_bing/', method: 'GET' });

// 获取画板列表
export const apiGetBoards = (data = {}) => request({ url: '/board/', data, method: 'GET', isAuth: true });

// 创建画板
export const apiCreateBoard = (data = {}) => request({ url: '/board/', data, method: 'POST', isAuth: true });

// 获取画板详情
export const apiGetBoardDetail = (id: string | number) => request({ url: `/board/${id}/`, method: 'GET', isAuth: true });

// 更新画板
export const apiUpdateBoard = (id: string | number, data = {}) => request({ url: `/board/${id}/`, data, method: 'PATCH', isAuth: true });

// 删除画板
export const apiDeleteBoard = (id: string | number) => request({ url: `/board/${id}/`, method: 'DELETE', isAuth: true });

// 获取画板内壁纸列表
export const apiGetBoardWalls = (id: string | number, data = {}) => request({ url: `/board/${id}/walls/`, data, method: 'GET', isAuth: true });

// 批量添加壁纸到画板
export const apiAddBoardWalls = (id: string | number, data = {}) => request({ url: `/board/${id}/add_walls/`, data, method: 'POST', isAuth: true });

// 批量从画板移除壁纸
export const apiDelBoardWalls = (id: string | number, data = {}) => request({ url: `/board/${id}/del_walls/`, data, method: 'POST', isAuth: true });

// 设为/取消自动轮播画板
export const apiSetBoardRotate = (id: string | number) => request({ url: `/board/${id}/set_rotate/`, method: 'POST', isAuth: true });
