import type {
  AspectRatioOption,
  CompilePromptInput,
  CompilePromptOutput,
  CompileWarning,
  PromptSegment,
  SeedreamCompilePromptInput,
  CategoryOption,
  StyleCategoryId,
  StyleItem,
  StyleSortMode,
  ModelKey,
  SubjectPreset,
  SubjectPresetId,
} from "./types.js";
import { compileGptImage } from "./gpt-image.js";
import { compileNanoBanana } from "./nano-banana.js";
import { FLARE_SEEDS } from "./flare-styles.js";
import { GPT_IMAGE_MODEL_IDS } from "./image-models.js";
import { IMAGE_RATIOS } from "./image-ratios.js";

export const CATEGORY_OPTIONS: CategoryOption[] = [
  {
    id: "anime-acg",
    label: "动漫与二次元",
    dotColor: "bg-violet-600",
    hex: "#7C3AED",
  },
  {
    id: "graphic-print",
    label: "平面与印刷",
    dotColor: "bg-cobalt-blue",
    hex: "#2D52EC",
  },
  {
    id: "illustration-handcraft",
    label: "插画与手绘艺术",
    dotColor: "bg-coral-red",
    hex: "#FF4136",
  },
  {
    id: "3d-toy-material",
    label: "3D 潮玩与材质",
    dotColor: "bg-mint-teal",
    hex: "#00C2B2",
  },
  {
    id: "photography-realistic",
    label: "摄影与写实光影",
    dotColor: "bg-amber-gold",
    hex: "#FF9E00",
  },
];

export const DEFAULT_SUBJECT_PRESET_ID: SubjectPresetId = "seed";

export const ASPECT_RATIO_OPTIONS: AspectRatioOption[] = [
  "3:4",
  "1:1",
  "16:9",
  "4:3",
  "9:16",
  "2:3",
  "3:2",
  "21:9",
];

export const ANCHOR_SUBJECT =
  "紫发青梢科技偶像少女，紫色眼瞳，斜刘海与单侧高马尾，头顶紫青圆环发饰；穿白色露肩露脐短上衣，胸前紫青C形圆环标志与白色工牌，配深紫立领、白紫青渐变宽袖套；白色不对称百褶短裙，蓝腰带与紫青长飘摆，不对称紫白中筒袜、白紫青高帮运动鞋与单腿腿环";

export const SUBJECT_PRESETS: SubjectPreset[] = [
  {
    id: "seed",
    name: "Seed娘 · 科技偶像少女",
    badge: "默认主体 · 官方",
    summary:
      "紫发青梢单侧高马尾少女，紫青圆环发饰，穿白色露脐短上衣、渐变宽袖套与不对称百褶裙，配紫白袜与拼色高帮鞋。",
    prompt: ANCHOR_SUBJECT,
    anchorFeatures: [
      "紫发青梢单侧高马尾与紫青圆环发饰",
      "紫青C形标志短上衣、白色工牌与渐变宽袖套",
      "不对称百褶裙、紫白中筒袜与拼色高帮鞋",
    ],
    source: "官方",
  },
  {
    id: "trae",
    name: "TRAE宝 · 方块机器人",
    badge: "主题主体 · 机器人",
    summary: "纯黑正方体头部与积木四肢，脸屏仅有两只薄荷青竖线发光眼。",
    prompt: "纯黑方块机器人，头是长宽高相近的实体正方体，硬朗直角，正面为齐平黑色脸屏，无显示器外框；仅有两只细小薄荷青竖线发光眼“| |”。二头身，大头短身，躯干和四肢都是短小黑色长方体积木，无脖子、无手指、无复杂关节、无服装。禁止圆角电视机、内凹屏幕、大眼睛和复杂机甲。",
    anchorFeatures: [
      "长宽高相近的纯黑实体正方体头部",
      "齐平黑色脸屏与两只薄荷青竖线发光眼",
      "二头身比例与短小黑色长方体积木四肢",
    ],
  },
  {
    id: "kitty",
    name: "Kitty · 猫耳少女",
    badge: "可选主体 · 官方",
    summary:
      "黑棕长直发金琥珀眼猫耳少女，头顶黑绒猫耳与金球细触角，穿黑金水手服、明黄蝴蝶结与金色蜂巢纹黑百褶裙。",
    prompt:
      "黑棕长直发猫耳少女，金琥珀眼，头顶两侧黑绒猫耳，头顶中央一对黑色细蜜蜂触角、顶端各一颗金色圆球，不戴发箍；穿白底黑金边短袖水手服，黑色水手领配明黄大蝴蝶结，金色六边形蜂巢纹黑百褶短裙，黑过膝袜与黑乐福鞋",
    anchorFeatures: [
      "黑棕长直发与金琥珀眼",
      "黑绒猫耳与头顶中央金球细触角",
      "黑金水手服、明黄蝴蝶结与蜂巢纹百褶裙",
    ],
    source: "官方",
  },
  {
    id: "hajimi",
    name: "Hajimi · 小蜂猫",
    badge: "可选主体 · 官方",
    summary:
      "橘虎斑白嘴小蜂猫，奶凶琥珀眼、纯黄无黑边蜜蜂兜帽配棕色圆球细触角、黄深棕条纹蜜蜂衣与透明小蜂翅。",
    prompt:
      "圆胖橘虎斑小蜂猫，橘虎斑白嘴猫脸配奶凶琥珀眼与粉腮红；纯黄无黑边蜜蜂兜帽，帽顶露出两只橘色猫耳，兜帽中央一对棕色细触角、顶端棕色圆球；黄深棕横条纹蜜蜂衣，背部一对透明小蜂翅，短圆爪与条纹尾",
    anchorFeatures: [
      "橘虎斑白嘴猫脸",
      "纯黄兜帽、帽顶橘猫耳与棕色圆球细触角",
      "黄深棕条纹蜜蜂衣与透明小蜂翅",
    ],
    source: "官方",
  },
];

export function getSubjectPreset(id?: string): SubjectPreset | undefined {
  return SUBJECT_PRESETS.find((item) => item.id === id);
}

export const ENABLED_SUBJECT_PRESET_IDS: readonly SubjectPresetId[] = [
  DEFAULT_SUBJECT_PRESET_ID,
  "trae",
];

export function isSubjectPresetEnabled(id?: SubjectPresetId): boolean {
  return id !== undefined && ENABLED_SUBJECT_PRESET_IDS.includes(id);
}

export function getEnabledSubjectPreset(id?: string): SubjectPreset | undefined {
  const preset = getSubjectPreset(id);
  return preset && isSubjectPresetEnabled(preset.id) ? preset : undefined;
}

type StyleSeed = {
  id: string;
  sortOrder: number;
  category: StyleCategoryId;
  subCategory: string;
  title: string;
  image?: string;
  palette: string;
  style: string;
  action: string;
  scene: string;
  light: string;
  composition?: string;
  genre?: string;
  tags: string[];
  sticker?: boolean;
  typography?: boolean;
  ratio?: AspectRatioOption;
};

function defineStyle(seed: StyleSeed): StyleItem {
  return {
    id: seed.id,
    sortOrder: seed.sortOrder,
    favoriteCount: 0,
    category: seed.category,
    subCategory: seed.subCategory,
    title: `${seed.subCategory} · ${seed.title}`,
    caseTitle: `${seed.title}品牌主视觉应用`,
    ipImage: seed.image ?? `/assets/images/ip_${seed.id}_seed.webp`,
    caseImage: null,
    assetStatus: "draft",
    tags: seed.tags,
    supportsSticker: seed.sticker ?? false,
    supportsTypography: seed.typography ?? true,
    defaultSubject: ANCHOR_SUBJECT,
    defaultTypo: "",
    defaultAspectRatio: seed.ratio ?? "3:4",
    kernel: {
      genre: seed.genre ?? "竖版商业海报",
      styleAndMaterial: seed.style,
      actionAndExpression: seed.action,
      sceneAndProps: seed.scene,
      compositionAndMargin: seed.composition ?? "中心构图，四周留白10%",
      lightingAndCamera: seed.light,
      colorPalette: seed.palette,
      exclusions: "无杂乱元素、无水印、无棋盘格",
    },
  };
}

const STYLE_SEEDS: StyleSeed[] = [
  {
    id: "riso-overprint",
    sortOrder: 26,
    category: "graphic-print",
    subCategory: "Riso 孔版叠印",
    title: "朱红与钴蓝专色",
    image: "/assets/images/ip_riso_bee_cat.webp",
    genre: "竖版商业海报",
    palette: "Riso朱红钴蓝专色",
    style: "Riso双色孔版叠印，大豆油墨网点、微错位套印与棉纸肌理",
    action: "正面俏皮微笑，微微歪头",
    scene: "暖白棉纸底配简约几何色块",
    light: "均匀平光无投影",
    composition: "中心构图，四周留白10%",
    tags: ["孔版印刷", "专色叠印", "棉纸肌理"],
    sticker: true,
  },
  {
    id: "swiss-grid",
    sortOrder: 27,
    category: "graphic-print",
    subCategory: "瑞士国际网格",
    title: "几何网格与负空间",
    image: "/assets/images/ip_swiss_grid_bee_cat.webp",
    genre: "瑞士网格海报",
    palette: "包豪斯红蓝黄原色",
    style: "瑞士国际主义网格排版，包豪斯几何色块与粗体无衬线构成",
    action: "正面从容微笑，姿态利落",
    scene: "冷白网格版面与包豪斯色块装饰",
    light: "平面均匀平光",
    composition: "十二栏网格对齐，主体居左下，右上大面积负空间",
    tags: ["国际主义", "网格排版", "几何色块"],
    typography: true,
  },
  {
    id: "flat-vector-sticker",
    sortOrder: 28,
    category: "graphic-print",
    subCategory: "扁平矢量贴纸",
    title: "粗描边与明快色块",
    image: "/assets/images/ip_line_sticker_bee_cat.webp",
    genre: "扁平矢量贴纸图",
    palette: "明快糖果四色",
    style: "粗描边扁平矢量插画，闭合纯色块与简洁商业IP轮廓",
    action: "元气眨眼比耶，动作灵动",
    scene: "简洁纯色底配星光小贴纸点缀",
    light: "无阴影均匀平光",
    composition: "中心构图，四周留白10%",
    tags: ["矢量", "粗描边", "表情包"],
    sticker: true,
    ratio: "1:1",
  },
  {
    id: "memphis-pop",
    sortOrder: 29,
    category: "graphic-print",
    subCategory: "孟菲斯波普拼贴",
    title: "俏皮几何与印刷拼贴",
    genre: "波普拼贴海报",
    palette: "孟菲斯糖果撞色",
    style: "孟菲斯波普拼贴，手绘波浪圆点与彩色印刷纸片错层叠加",
    action: "活泼挥手微笑，神态俏皮",
    scene: "明快纯色底配稀疏波浪圆点几何装饰",
    light: "明亮平光，纸片微接触影",
    composition: "中心构图，四周留白10%",
    tags: ["波普", "拼贴", "几何图案"],
    sticker: true,
  },
  {
    id: "neo-brutalism",
    sortOrder: 30,
    category: "graphic-print",
    subCategory: "新粗野主义",
    title: "高对比粗黑与硬阴影",
    genre: "新粗野主义海报",
    palette: "黑底荧光黄钴蓝强对比",
    style: "新粗野主义平面构成，粗黑描边、硬朗框线与偏移实色硬阴影",
    action: "自信酷感直视镜头，单手叉腰",
    scene: "高对比硬边色块与粗框标签装饰",
    light: "硬边平面光",
    composition: "主体居中填满网格，硬边块面分区",
    tags: ["粗野主义", "粗描边", "高对比"],
    typography: true,
  },
  {
    id: "modern-woodblock",
    sortOrder: 31,
    category: "illustration-handcraft",
    subCategory: "现代木刻版画",
    title: "刻刀线条与和纸纤维",
    image: "/assets/images/ip_woodblock_bee_cat.webp",
    genre: "套色木刻版画",
    palette: "矿物青赭和纸色",
    style: "现代套色木刻版画，粗犷刻刀刀痕、矿物颜料平涂与和纸纤维",
    action: "端庄平和微笑，侧身回眸",
    scene: "越前和纸底配简约版画云纹枝叶",
    light: "漫射平光无立体影",
    composition: "中心构图，四周留白10%",
    tags: ["木刻", "和纸", "手工印刷"],
  },
  {
    id: "retro-watercolor",
    sortOrder: 32,
    category: "illustration-handcraft",
    subCategory: "日系复古水彩",
    title: "淡彩晕染与旧纸呼吸",
    genre: "日系复古水彩插画",
    palette: "低饱和灰粉水彩色",
    style: "日系复古水彩，透明水色湿画晕染、边缘水痕沉淀与水彩纸纹",
    action: "温柔浅笑轻托腮，神情舒缓",
    scene: "淡雅旧水彩纸底配少量水色花枝",
    light: "柔和自然窗光",
    composition: "主体略偏上，下方透气留白",
    tags: ["水彩", "日系复古", "透明晕染"],
  },
  {
    id: "picturebook-crayon",
    sortOrder: 33,
    category: "illustration-handcraft",
    subCategory: "儿童绘本蜡笔",
    title: "温暖蜡痕与童趣轮廓",
    genre: "儿童绘本插画",
    palette: "绘本暖橘鼠尾草色",
    style: "儿童绘本蜡笔彩铅，明显油画棒蜡痕、手绘柔边与肌理纸面",
    action: "开心扬手微笑，充满童趣",
    scene: "暖米画纸底配手绘小花与星点",
    light: "温暖柔和漫射光",
    composition: "主体居中偏下，大面积童话留白",
    tags: ["绘本", "蜡笔", "童趣"],
    sticker: true,
  },
  {
    id: "chinese-ink-gongbi",
    sortOrder: 34,
    category: "illustration-handcraft",
    subCategory: "新中式水墨工笔",
    title: "工线勾勒与淡墨设色",
    genre: "新中式工笔插画",
    palette: "宣纸石青朱砂色",
    style: "新中式水墨工笔，铁线勾勒、淡墨渲染与矿物青绿设色",
    action: "温婉含笑微颔首，手执团扇",
    scene: "淡雅宣纸背景配清疏淡墨花枝",
    light: "清淡均匀平光",
    composition: "画心居中，四周大面积留白",
    tags: ["新中式", "工笔", "水墨"],
    typography: true,
  },
  {
    id: "impasto-oil",
    sortOrder: 35,
    category: "illustration-handcraft",
    subCategory: "厚涂油画丙烯",
    title: "刀触肌理与古典体积",
    genre: "厚涂油画肖像",
    palette: "古典厚涂赭青金",
    style: "刮刀厚涂油画丙烯，立体颜料堆叠、粗犷刀触与亚麻画布肌理",
    action: "优雅沉静凝视镜头，微微侧身",
    scene: "古典暗调油画布背景与柔和肌理",
    light: "侧上方暖色伦勃朗光",
    composition: "经典肖像居中，四周留白10%",
    tags: ["油画", "厚涂", "刮刀肌理"],
  },
  {
    id: "cel-shading-anime",
    sortOrder: 36,
    category: "anime-acg",
    subCategory: "日系赛璐璐动画",
    title: "干净线稿与两段阴影",
    genre: "赛璐璐动画设定图",
    palette: "赛璐璐明快橘蓝黄",
    style: "日系赛璐璐动画，干净闭合线稿、两段式硬边阴影与平涂高光",
    action: "元气微笑看向镜头，轻抬手打招呼",
    scene: "清透浅蓝渐变背景配微光星点",
    light: "左上明快主光，锐利赛璐璐影",
    composition: "中心构图，四周留白10%",
    tags: ["赛璐璐", "动画", "干净线稿"],
    sticker: true,
  },
  {
    id: "screentone-manga",
    sortOrder: 37,
    category: "anime-acg",
    subCategory: "网点复古漫画",
    title: "黑白网点与墨线分镜",
    genre: "复古黑白漫画扉页",
    palette: "复古漫画纯黑白",
    style: "复古日系黑白漫画，蘸水笔墨线、规则网点纸与少量速度线",
    action: "元气挑眉自信一笑，单手指向镜头",
    scene: "黑白漫画网点底配边缘放射速度线",
    light: "强烈单侧高反差光，实黑阴影",
    composition: "主体居中，顶部留白",
    tags: ["漫画", "网点", "黑白墨线"],
    typography: true,
  },
  {
    id: "game-gacha-vn",
    sortOrder: 38,
    category: "anime-acg",
    subCategory: "游戏立绘视觉小说",
    title: "精致华彩与角色光环",
    genre: "游戏角色全身立绘",
    palette: "幻想紫青金色",
    style: "二次元游戏厚涂立绘，精致饰边刻画、通透色彩与金属微光",
    action: "自信优雅站姿，轻抬指尖微扬下巴",
    scene: "深邃星夜光环背景与悬浮微光粒子",
    light: "正面柔光配冷色轮廓光与背光光环",
    composition: "全身居中，四周留白10%",
    tags: ["游戏立绘", "视觉小说", "华丽饰边"],
    typography: true,
  },
  {
    id: "chibi-kawaii-ip",
    sortOrder: 39,
    category: "anime-acg",
    subCategory: "萌系 Q 版轻 IP",
    title: "三头身与糖果高光",
    genre: "Q版萌系IP形象图",
    palette: "粉蓝明黄糖果色",
    style: "Q版萌系IP插画，三头身圆润造型、简化线条与糖果色块",
    action: "开心歪头眨眼，张开双臂打招呼",
    scene: "马卡龙糖果纯色底配小爱心星点",
    light: "明亮柔光，局部糖果高光",
    composition: "中心构图，四周留白12%",
    tags: ["Q 版", "萌系", "轻 IP"],
    sticker: true,
    ratio: "1:1",
  },
  {
    id: "guochao-anime",
    sortOrder: 40,
    category: "anime-acg",
    subCategory: "国风二次元",
    title: "东方纹样与奇幻配色",
    genre: "国风二次元插画",
    palette: "朱红石青流金色",
    style: "国风二次元插画，现代动画线稿融合祥云纹样、矿物色与描金",
    action: "清雅回眸微笑，轻抬手势",
    scene: "暖米底配圆形简化祥云纹与金箔星点",
    light: "清透正面柔光，局部金箔高光",
    composition: "主体居中，四周留白",
    tags: ["国风", "二次元", "东方纹样"],
    typography: true,
  },
  {
    id: "wool-felt-stopmotion",
    sortOrder: 41,
    category: "3d-toy-material",
    subCategory: "手作羊毛毡定格",
    title: "纤维绒毛与微距柔光",
    image: "/assets/images/ip_wool_felt_bee_cat.webp",
    genre: "定格动画微距摄影",
    palette: "羊毛毡暖驼草绿色",
    style: "手作针毡羊毛毡定格质感，可见毛绒纤维与圆润布偶造型",
    action: "软萌端坐直视镜头，微微歪头",
    scene: "柔和浅米布景与微缩毛毡小道具",
    light: "微距侧逆柔光，浅景深虚化",
    composition: "平视微距居中，柔和景深过渡",
    tags: ["羊毛毡", "定格动画", "手作"],
    sticker: true,
    ratio: "1:1",
  },
  {
    id: "polymer-clay-diorama",
    sortOrder: 42,
    category: "3d-toy-material",
    subCategory: "软陶粘土微缩",
    title: "指纹痕迹与微缩场景",
    image: "/assets/images/ip_clay_diorama_bee_cat.webp",
    genre: "软陶微缩模型摄影",
    palette: "软陶陶橘青米色",
    style: "手工软陶粘土微缩模型，细腻指印压痕、手捏弧面与哑光陶感",
    action: "可爱站立微笑，双手微张",
    scene: "简洁软陶底座配微缩植物小道具",
    light: "微缩摄影柔和侧光，自然浅景深",
    composition: "居中构图，四周留白10%",
    tags: ["软陶", "粘土", "微缩模型"],
    sticker: true,
    ratio: "1:1",
  },
  {
    id: "frosted-acrylic",
    sortOrder: 43,
    category: "3d-toy-material",
    subCategory: "磨砂亚克力透明",
    title: "半透散射与通透切边",
    image: "/assets/images/ip_frosted_acrylic_bee_cat.webp",
    genre: "亚克力立牌静物图",
    palette: "磨砂冰蓝雾白色",
    style: "磨砂亚克力潮玩材质，半透明次表面散射、雾面肌理与清晰切边",
    action: "正面可爱站姿，甜美微笑",
    scene: "亚克力透明底座与微反光浅色台面",
    light: "柔光箱侧逆光，通透切边高光",
    composition: "主体居中，四周留白10%",
    tags: ["亚克力", "磨砂", "半透明"],
    ratio: "1:1",
  },
  {
    id: "pvc-vinyl-blindbox",
    sortOrder: 44,
    category: "3d-toy-material",
    subCategory: "PVC 搪胶盲盒",
    title: "亮面搪胶与收藏玩偶",
    genre: "PVC盲盒潮玩棚拍",
    palette: "搪胶珊瑚青黄亮色",
    style: "PVC搪胶盲盒公仔，圆润注塑大头与细腻亮面涂层",
    action: "俏皮歪头比心，盲盒经典站姿",
    scene: "极简圆形展示底座与干净浅色影棚",
    light: "影棚柔光配窄条轮廓高光",
    composition: "玩偶正面居中，四周留白",
    tags: ["PVC", "搪胶", "盲盒"],
    sticker: true,
    ratio: "1:1",
  },
  {
    id: "papercraft-lightbox",
    sortOrder: 45,
    category: "3d-toy-material",
    subCategory: "折纸剪纸灯箱",
    title: "层叠纸艺与透光边缘",
    genre: "剪纸灯箱微距摄影",
    palette: "纸艺暖黄琥珀青",
    style: "多层折纸剪纸灯箱工艺，三层卡纸镂空、精确折痕与纸面透光",
    action: "正面温柔微笑，轮廓舒展",
    scene: "层叠剪纸远山花草与暖光灯箱景深",
    light: "背部暖光透纸，边缘明亮",
    composition: "三层浅浮雕居中，保留边框留白",
    tags: ["折纸", "剪纸", "灯箱"],
    sticker: true,
  },
  {
    id: "cinema-film-kodak",
    sortOrder: 46,
    category: "photography-realistic",
    subCategory: "电影胶片摄影",
    title: "电影宽幅与胶片颗粒",
    genre: "宽幅电影胶片剧照",
    palette: "柯达暖金青绿暗部",
    style: "Kodak Vision3 500T胶片摄影，细腻胶片颗粒与暗部青绿",
    action: "侧目回望，神情松弛自然",
    scene: "虚化都市街头与暖色街灯",
    light: "傍晚金色侧逆光，电影浅景深散景",
    composition: "中景偏左，右侧负空间留白",
    tags: ["电影感", "胶片", "颗粒"],
    ratio: "16:9",
  },
  {
    id: "tilt-shift-macro",
    sortOrder: 47,
    category: "photography-realistic",
    subCategory: "微距移轴微缩",
    title: "移轴浅景深与微缩世界",
    genre: "微距移轴摄影",
    palette: "微距清新自然色",
    style: "微距移轴摄影，真实物理材质细节与微缩模型空间感",
    action: "自然微笑望向镜头，姿态灵动",
    scene: "微缩花园草地与柔焦光斑背景",
    light: "自然侧光，极浅景深奶油虚化",
    composition: "正面微距居中，焦点锁面部，前后虚化",
    tags: ["微距", "移轴", "浅景深"],
    ratio: "1:1",
  },
  {
    id: "studio-product-shot",
    sortOrder: 48,
    category: "photography-realistic",
    subCategory: "商业静物棚拍",
    title: "干净高光与产品级质感",
    genre: "商业静物棚拍图",
    palette: "棚拍纯净浅灰金",
    style: "商业静物棚拍，精密实体造型、干净无瑕背景与可控高光",
    action: "标准正面展示姿态，神态自然",
    scene: "纯白浅灰渐变影棚与地面微接触影",
    light: "正面大柔光箱，双侧白板勾边",
    composition: "正面居中，留白均衡",
    tags: ["棚拍", "产品摄影", "干净背景"],
    typography: false,
    ratio: "1:1",
  },
  {
    id: "polaroid-retro-ccd",
    sortOrder: 49,
    category: "photography-realistic",
    subCategory: "复古拍立得 CCD",
    title: "暖色闪拍与旧相机噪点",
    genre: "复古拍立得CCD快照",
    palette: "旧CCD暖灰胶片色",
    style: "复古拍立得与旧款CCD摄影，暖色偏移、轻微数码噪点与暗角",
    action: "随性比耶浅笑，生活化抓拍姿态",
    scene: "夜晚微暗室内咖啡馆背景与暖色点光",
    light: "机顶正面直闪，背景略暗",
    composition: "抓拍居中，带自然胶片暗角",
    tags: ["拍立得", "CCD", "复古闪拍"],
    ratio: "1:1",
  },
  {
    id: "soft-editorial-portrait",
    sortOrder: 50,
    category: "photography-realistic",
    subCategory: "柔光杂志肖像",
    title: "细腻肤质与杂志留白",
    genre: "柔光杂志肖像摄影",
    palette: "杂志低饱和暖灰青",
    style: "高级时装杂志肖像摄影，细腻质感、低对比柔和影调",
    action: "从容松弛凝视镜头，轻拂发丝",
    scene: "干净低饱和浅灰米色影棚背景",
    light: "大面积正面柔光，边缘微轮廓光",
    composition: "胸像居中偏右，左侧杂志标题留白",
    tags: ["杂志", "肖像", "柔光"],
    typography: true,
  },
  {
    id: "art-nouveau-poster",
    sortOrder: 1,
    category: "graphic-print",
    subCategory: "新艺术石版海报",
    title: "藤蔓曲线与装饰边框",
    genre: "新艺术石版海报",
    palette: "鼠尾草绿赭金奶油纸色",
    style: "新艺术石版印刷，藤蔓鞭梢曲线、装饰边框与平版油墨颗粒",
    action: "侧身回眸浅笑，一手轻抬，长发与藤蔓曲线呼应",
    scene: "奶油色旧纸底，鸢尾花与藤蔓沿装饰边框舒展",
    light: "均匀平光，哑光油墨",
    composition: "全身居中，花框环抱，顶部留白",
    tags: ["新艺术运动", "石版印刷", "藤蔓边框"],
  },
  {
    id: "art-deco-luxury",
    sortOrder: 2,
    category: "graphic-print",
    subCategory: "装饰艺术奢金海报",
    title: "轴对称扇纹与黑金几何",
    genre: "装饰艺术奢金海报",
    palette: "曜石黑香槟金象牙白",
    style: "Art Deco装饰艺术，轴对称扇纹、阶梯几何与烫金光泽",
    action: "正面挺拔站立，双臂舒展对称，神情自信优雅",
    scene: "黑色几何殿堂背景，金色扇形放射纹与阶梯边框",
    light: "顶部柔光，金属边缘高光",
    composition: "中轴对称，主体居中，扇纹放射",
    tags: ["装饰艺术", "黑金几何", "轴对称"],
  },
  {
    id: "constructivist-poster",
    sortOrder: 3,
    category: "graphic-print",
    subCategory: "构成主义海报",
    title: "红黑米色对角构成",
    genre: "构成主义无字海报",
    palette: "红米黑限定色",
    style: "构成主义粗块与摄影拼贴，对角交叠、丝网肌理，无文字",
    action: "前倾迈步并伸展手臂，姿态富有动感与力量",
    scene: "米色粗纸底，斜切摄影色块、红色圆环与黑色几何楔形体",
    light: "高反差硬光",
    composition: "左下至右上对角构图，主体穿插粗块",
    tags: ["构成主义", "对角构图", "摄影拼贴"],
    typography: false,
  },
  {
    id: "psychedelic-sixties",
    sortOrder: 4,
    category: "graphic-print",
    subCategory: "迷幻六十年代",
    title: "融化曲线与高饱和波纹",
    genre: "六十年代迷幻海报",
    palette: "橙紫酸绿高饱和撞色",
    style: "六十年代迷幻插画，融化曲线、密集波纹、高饱和平涂，无文字",
    action: "轻快旋转起舞，双臂展开，紫青发梢随曲线飞扬",
    scene: "橙紫酸绿色波纹空间，融化花形与旋涡从画面边缘蔓延",
    light: "均匀平光无投影",
    composition: "主体居中，波纹自轮廓向外扩散",
    tags: ["迷幻艺术", "融化曲线", "高饱和波纹"],
    typography: false,
  },
  {
    id: "cyanotype-blueprint",
    sortOrder: 5,
    category: "graphic-print",
    subCategory: "蓝晒工程图",
    title: "普鲁士蓝底与白色技术线稿",
    genre: "蓝晒工程图",
    palette: "普鲁士蓝白线",
    style: "蓝晒氰版工艺，白色技术线稿、测量标记与纸纤维",
    action: "正面站姿，单臂平伸展示比例，姿态像工程模型",
    scene: "蓝晒图纸上的辅助轴线、尺寸箭头、局部剖面圆框与微小刻度",
    light: "接触曝光，白线微晕",
    composition: "正交视图居中，测量标注环绕，留图纸边",
    tags: ["蓝晒", "工程线稿", "普鲁士蓝"],
  },
  {
    id: "copperplate-engraving",
    sortOrder: 6,
    category: "illustration-handcraft",
    subCategory: "铜版蚀刻",
    title: "细密排线与古籍版画",
    genre: "铜版蚀刻插画",
    palette: "烟黑墨暖旧纸色",
    style: "铜版蚀刻，细密排线、交叉阴影与腐蚀凹线，单色旧纸印刷",
    action: "三分之二侧身站立，神情端庄，一手轻提裙摆",
    scene: "暖色古籍纸底，少量古典卷草纹与细密背景排线",
    light: "左上侧光，交叉排线阴影",
    composition: "主体居中，刻线由密至疏，留古籍页边",
    tags: ["铜版画", "蚀刻排线", "古籍插画"],
  },
  {
    id: "matte-gouache",
    sortOrder: 7,
    category: "illustration-handcraft",
    subCategory: "水粉插画",
    title: "不透明哑光与叠涂色块",
    genre: "哑光水粉插画",
    palette: "奶黄珊瑚粉灰青",
    style: "不透明水粉，哑光色块、叠涂边缘与童趣造型，无水彩水痕",
    action: "开心轻踮脚尖，双手捧起一朵小花",
    scene: "哑光奶油纸色背景，水粉色块小树与圆钝花朵",
    light: "漫射光，色块塑体积",
    composition: "居中偏下，简洁植物环绕",
    tags: ["水粉", "哑光叠涂", "童趣插画"],
  },
  {
    id: "pastel-chalk",
    sortOrder: 8,
    category: "illustration-handcraft",
    subCategory: "粉彩粉笔",
    title: "粉末柔边与砂纸颗粒",
    genre: "粉彩粉笔插画",
    palette: "雾粉薰衣草紫奶油蓝",
    style: "粉彩粉笔，粉末柔边、手指晕染与砂纸颗粒，保留粉质叠色",
    action: "轻柔闭眼微笑，双手交叠于胸前，发丝柔软飘动",
    scene: "细砂纸底配手指晕开的云雾、圆月与稀疏粉笔星点",
    light: "朦胧侧光，粉末亮部",
    composition: "半身居中，粉边消散，四周留白",
    tags: ["粉彩", "粉笔", "砂纸颗粒"],
  },
  {
    id: "botanical-colored-pencil",
    sortOrder: 9,
    category: "illustration-handcraft",
    subCategory: "植物彩色铅笔",
    title: "细密叠色与博物图谱留白",
    genre: "植物彩铅博物插画",
    palette: "叶绿紫青暖白纸色",
    style: "博物彩铅，细密叠色、铅笔排线与植物脉络，暖白纸纹",
    action: "安静站立并轻托一枝花草，低头专注观察",
    scene: "暖白图谱纸底，稀疏植物叶片与花蕊局部研究小图，主体完整突出",
    light: "自然散射光，铅笔明暗",
    composition: "主体居中偏右，左侧图谱，大面积留白",
    tags: ["彩色铅笔", "植物图谱", "细密叠色"],
  },
  {
    id: "thread-embroidery",
    sortOrder: 10,
    category: "illustration-handcraft",
    subCategory: "针线刺绣",
    title: "缎面绣与锁边针脚",
    genre: "针线刺绣布面画",
    palette: "米白棉麻紫青珊瑚绣线",
    style: "针线刺绣，绣线捻纹、缎面绣与锁边绣，棉麻经纬清晰",
    action: "正面微笑站立，一手轻抬，服装纹样化为精细刺绣",
    scene: "绷圈内的棉麻布底，缎面绣花瓣与锁边绣藤蔓围绕主体",
    light: "侧向柔光，针脚微影",
    composition: "主体居中锁边，留圆形绷圈边距",
    tags: ["刺绣", "缎面绣", "锁边绣"],
  },
  {
    id: "retro-ova-90s",
    sortOrder: 11,
    category: "anime-acg",
    subCategory: "九十年代OVA",
    title: "手绘赛璐璐与录像带颗粒",
    genre: "九十年代OVA剧照",
    palette: "低饱和青蓝暖橙",
    style: "90年代手绘赛璐璐OVA，录像带颗粒、轻微线抖与硬朗阴影",
    action: "侧身回头凝视，单手拨开被风吹起的发梢，神情坚毅",
    scene: "傍晚旧都市天台，简硬建筑阴影与远处模拟信号微光",
    light: "暖橙侧光，青蓝硬影",
    composition: "中近景主体偏左，右侧城市纵深",
    tags: ["90年代OVA", "赛璐璐", "录像带颗粒"],
  },
  {
    id: "shoujo-sparkle",
    sortOrder: 12,
    category: "anime-acg",
    subCategory: "少女漫画花梦",
    title: "花卉蕾丝与星芒泡泡",
    genre: "彩色少女漫画插画",
    palette: "玫瑰粉薰衣草紫珠光白",
    style: "少女漫画，花卉蕾丝、星芒泡泡、细腻长发眼神，粉彩赛璐璐非网点",
    action: "轻捧花束甜美微笑，眼神闪亮，长发柔顺飘扬",
    scene: "玫瑰与百合花环、透明泡泡、蕾丝缎带和十字星芒",
    light: "珠光柔光，眼眸高光",
    composition: "胸像居中，花卉蕾丝椭圆框景",
    tags: ["少女漫画", "花卉蕾丝", "星芒泡泡"],
  },
  {
    id: "cyberpunk-neon-anime",
    sortOrder: 13,
    category: "anime-acg",
    subCategory: "赛博霓虹动画",
    title: "雨夜都市与全息光点",
    genre: "赛博霓虹动画剧照",
    palette: "青紫霓虹品红光点",
    style: "赛博朋克雨夜都市，青紫霓虹、湿地反射、全息光点与赛璐璐线稿",
    action: "撑透明雨伞回头微笑，发丝被夜风轻轻扬起",
    scene: "层叠未来都市夜景，湿润街面倒映霓虹，细小全息光点环绕主体",
    light: "青紫轮廓光，雨面反光",
    composition: "主体偏右，街巷纵深，雨线引导",
    tags: ["赛博朋克", "霓虹雨夜", "全息光点"],
  },
  {
    id: "pixel-jrpg",
    sortOrder: 14,
    category: "anime-acg",
    subCategory: "十六位像素JRPG",
    title: "有限色板与游戏像素场景",
    genre: "16位JRPG像素场景",
    palette: "草绿紫青深色轮廓，有限色板",
    style: "清晰像素块与角色精灵，无抗锯齿和平滑模糊",
    action: "经典JRPG待机姿态，正面微笑并举起小手",
    scene: "像素草地、石板路、宝箱与小型木屋组成的游戏地图场景",
    light: "日光，分级像素阴影",
    composition: "斜俯视游戏场景，角色居中，界面避让",
    tags: ["16-bit", "像素画", "JRPG"],
    typography: false,
    ratio: "1:1",
  },
  {
    id: "y2k-anime",
    sortOrder: 15,
    category: "anime-acg",
    subCategory: "千禧年动漫",
    title: "早期数字赛璐璐与铬银高光",
    genre: "Y2K数字动漫插画",
    palette: "铬银冰蓝虹彩紫粉亮青",
    style: "早期数字赛璐璐，铬银高光、像素界面与虹彩渐变",
    action: "自信歪头眨眼，一手比出千禧年流行手势",
    scene: "透明像素窗口、铬银星形、气泡按钮与虹彩渐变背景",
    light: "数码柔光，铬银与虹彩高光",
    composition: "主体居中偏下，像素界面沿边排布",
    tags: ["Y2K", "数字赛璐璐", "铬银虹彩"],
  },
  {
    id: "blown-glass",
    sortOrder: 16,
    category: "3d-toy-material",
    subCategory: "吹制玻璃",
    title: "折射焦散与圆润气泡",
    genre: "吹制玻璃玩偶摄影",
    palette: "透明紫青琥珀粉折射",
    style: "吹制玻璃，透明彩色玻璃、折射焦散、气泡与圆润吹制边",
    action: "保持圆润玻璃玩偶站姿，双臂轻张，神态通透可爱",
    scene: "简洁浅色玻璃展台，透明弧形背景与少量焦散光斑",
    light: "背光透射，台面焦散",
    composition: "主体居中，展示内部气泡与地面折射",
    tags: ["吹制玻璃", "折射焦散", "透明材质"],
  },
  {
    id: "glazed-porcelain",
    sortOrder: 17,
    category: "3d-toy-material",
    subCategory: "釉彩陶瓷",
    title: "瓷白釉面与青花冰裂",
    genre: "釉彩陶瓷玩偶摄影",
    palette: "瓷白青花钴蓝淡青釉",
    style: "高温釉彩陶瓷，瓷白胎、晶莹釉面、青花纹样与冰裂纹，非哑光",
    action: "端正优雅站立，双手轻合，神态温润安静",
    scene: "浅色展台配简洁青瓷底座与少量青花云纹",
    light: "柔光，条形釉面高光",
    composition: "主体居中，展示釉面与青花细节",
    tags: ["釉彩陶瓷", "青花瓷", "冰裂纹"],
  },
  {
    id: "painted-wooden-toy",
    sortOrder: 18,
    category: "3d-toy-material",
    subCategory: "彩绘木制玩具",
    title: "木纹车木与水性漆磨损",
    genre: "彩绘木玩具摄影",
    palette: "奶油黄鼠尾草绿紫青水性漆",
    style: "木制玩具，可见木纹、车木积木、水性漆与手工磨损",
    action: "木质关节自然站立，双手微张，表情简洁亲切",
    scene: "浅色木工桌与少量圆润车木积木，背景干净温暖",
    light: "窗边侧光，木纹与磨损清晰",
    composition: "平视居中，低位积木点缀，浅景深",
    tags: ["木制玩具", "车木工艺", "水性漆"],
  },
  {
    id: "retro-tin-toy",
    sortOrder: 19,
    category: "3d-toy-material",
    subCategory: "复古铁皮玩具",
    title: "印刷铁皮与发条卷边",
    genre: "复古铁皮玩具摄影",
    palette: "朱红奶油白青绿铁皮印刷",
    style: "印刷铁皮，卷边接缝、小铆钉与背部发条，保留主体特征",
    action: "保持主体经典站姿，双臂简化微张，背部露出小发条",
    scene: "怀旧玩具店浅色台面，少量齿轮图案纸盒作为远景",
    light: "柔光，铁皮边缘高光",
    composition: "正面略侧居中，展示卷边与发条",
    tags: ["铁皮玩具", "发条", "卷边印刷"],
  },
  {
    id: "gingerbread-diorama",
    sortOrder: 20,
    category: "3d-toy-material",
    subCategory: "姜饼糖霜微缩",
    title: "饼干颗粒与糖霜勾边",
    genre: "姜饼微缩摄影",
    palette: "黑可可棕薄荷青奶油白",
    style: "姜饼微缩，饼干颗粒、糖霜勾边与可食材质，保留发型服装",
    action: "以黑可可姜饼造型站立，保留紫色眼瞳，糖霜勾勒原有发型服装，一手轻挥",
    scene: "可食用姜饼小屋、糖霜石子路与薄荷糖果树组成微缩场景",
    light: "暖侧光，糖霜柔亮，浅景深",
    composition: "主体居中，小屋置后，保留角色轮廓",
    tags: ["姜饼", "糖霜", "可食微缩"],
  },
  {
    id: "surreal-double-exposure",
    sortOrder: 21,
    category: "photography-realistic",
    subCategory: "超现实双重曝光",
    title: "人物轮廓与层叠城市自然",
    genre: "双重曝光人像摄影",
    palette: "暮青雾灰暖金透光",
    style: "双重曝光，轮廓内层叠城市与森林，多重影像融合",
    action: "侧身闭眼，面部安静，长发轮廓清晰",
    scene: "轮廓内部为层叠城市天际线与雾气森林，外部是简洁雾灰背景",
    light: "侧逆光勾边，内部透光",
    composition: "竖幅侧身胸像偏左，叠影向右延展",
    tags: ["双重曝光", "超现实", "人像叠影"],
    ratio: "3:4",
  },
  {
    id: "high-speed-splash",
    sortOrder: 22,
    category: "photography-realistic",
    subCategory: "高速凝溅摄影",
    title: "凝固水花与咖啡液滴",
    genre: "高速凝溅摄影",
    palette: "暗黑清透水花咖啡琥珀",
    style: "高速快门凝固水花与咖啡液滴，皇冠飞溅和液珠清晰",
    action: "主体稳定微笑并向镜头伸手，动态水花环绕但不遮挡面部",
    scene: "暗黑影棚内水花与咖啡液滴在主体周围瞬间悬停，黑色台面微反射",
    light: "双侧硬光，液滴与轮廓透亮",
    composition: "横向主体居中，飞溅两侧展开，面部清晰",
    tags: ["高速摄影", "水花", "液滴凝固"],
    ratio: "16:9",
  },
  {
    id: "thermal-imaging",
    sortOrder: 23,
    category: "photography-realistic",
    subCategory: "热成像摄影",
    title: "真实伪彩与温度轮廓",
    genre: "热成像摄影",
    palette: "黑蓝紫至橙黄白温度伪彩",
    style: "热成像伪彩，清晰热轮廓与传感器噪声",
    action: "正面站立并抬起一手，面部与手掌呈现较暖热区",
    scene: "冷色室内热环境，主体热轮廓与背景低温区域层次清楚",
    light: "无可见光，热辐射层次塑轮廓",
    composition: "横向全身居中，热轮廓完整，冷暖分明",
    tags: ["热成像", "伪彩", "温度层次"],
    ratio: "16:9",
  },
  {
    id: "fisheye-lomo",
    sortOrder: 24,
    category: "photography-realistic",
    subCategory: "鱼眼LOMO",
    title: "桶形畸变与饱和暗角",
    genre: "鱼眼LOMO摄影",
    palette: "青绿偏色暖橙闪光",
    style: "鱼眼LOMO，桶形畸变、超广角弯曲空间、饱和偏移与暗角",
    action: "身体靠近镜头俏皮探头，一手向镜头伸展，表情活泼",
    scene: "弯曲的街头墙面与天空环绕主体，画面边缘自然拉伸",
    light: "日间硬光混直闪，角落压暗",
    composition: "正方形鱼眼中心构图，面部避免变形",
    tags: ["鱼眼", "LOMO", "桶形畸变"],
    ratio: "1:1",
  },
  {
    id: "noir-silver-gelatin",
    sortOrder: 25,
    category: "photography-realistic",
    subCategory: "银盐黑白电影",
    title: "深黑烟雾与银盐光束",
    genre: "银盐黑白剧照",
    palette: "黑白灰高反差银盐影调",
    style: "银盐明胶摄影，深黑阴影、烟雾光束与银盐颗粒，黑色电影质感",
    action: "侧身回眸，神情冷静神秘，一手轻触发梢",
    scene: "夜间空旷街道与薄雾，远处百叶窗式光影落在墙面",
    light: "硬光穿烟雾，深黑阴影与光束",
    composition: "中景主体偏右，左侧光束负空间",
    tags: ["黑白电影", "银盐颗粒", "高反差"],
  },
];

export function sortStyleItems<T extends Pick<StyleItem, "id" | "sortOrder" | "favoriteCount">>(
  styles: readonly T[],
  mode: StyleSortMode = "time",
): T[] {
  return [...styles].sort((a, b) => {
    const favoriteDifference = mode === "favorites" ? b.favoriteCount - a.favoriteCount : 0;
    return favoriteDifference || a.sortOrder - b.sortOrder || a.id.localeCompare(b.id);
  });
}

export const STYLE_ITEMS: StyleItem[] = sortStyleItems(STYLE_SEEDS.map(defineStyle));

export const OTHER_STYLES: StyleItem[] = FLARE_SEEDS.map((seed, index) => {
  const item = defineStyle({
    ...seed, sortOrder: index, genre: seed.subCategory + "主题插画",
    ratio: seed.ratio === "4:3" ? "4:3" : "3:4",
  });
  return {
    ...item, ipImage: null, defaultSubject: seed.subject,
    modelImages: { gpt: { other: `/assets/images/flare/${seed.id}.webp` } },
    kernel: { ...item.kernel, exclusions: seed.avoid + "，不添加水印或无关文字" },
  };
});

export const ALL_STYLES = [...OTHER_STYLES, ...STYLE_ITEMS].map((style, index) => ({
  ...style, sortOrder: index + 1,
}));

export function isOtherStyle(style: StyleItem): boolean {
  return Boolean(style.modelImages?.gpt?.other);
}

export function matchesGallery(style: StyleItem, version: string, filter: SubjectFilterId) {
  if (isOtherStyle(style)) {
    return version === GPT_IMAGE_MODEL_IDS[0] && (filter === "all" || filter === "other");
  }
  return filter !== "other";
}

export function staticModelPreviewImage(
  styleId: string,
  model: ModelKey,
  subject: SubjectPresetId,
): string | null {
  if (model !== "nano") return null;
  const path =
    subject === "seed"
      ? `/assets/images/nano/${styleId}.webp`
      : `/assets/images/nano/${subject}/${styleId}.webp`;
  return IMAGE_RATIOS[path] ? path : null;
}

export function withModelPreviewImage(
  style: StyleItem,
  model?: ModelKey,
  subject?: SubjectPresetId,
): StyleItem {
  if (!model) return style;
  const target = subject ?? "seed";
  const image =
    style.modelImages?.[model]?.[target] ?? staticModelPreviewImage(style.id, model, target);
  return image ? { ...style, ipImage: image } : { ...style, ipImage: null };
}

export function withSubjectPreviewImage(
  style: StyleItem,
  subjectPresetId?: SubjectPresetId,
): StyleItem {
  if (subjectPresetId !== "trae") return style;
  return {
    ...style,
    ipImage: `/assets/images/trae/${style.id}.webp`,
  };
}

export const SUBJECT_FILTER_ALL = "all" as const;
export type SubjectFilterId = SubjectPresetId | typeof SUBJECT_FILTER_ALL;

function hashStyleKey(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

/** Resolve the concrete preview image for one subject without falling back to another subject. */
export function styleSubjectImage(
  style: StyleItem,
  model: ModelKey | undefined,
  subject: SubjectPresetId,
): string | null {
  if (model) {
    return (
      style.modelImages?.[model]?.[subject] ??
      staticModelPreviewImage(style.id, model, subject)
    );
  }
  if (subject === "trae") {
    const path = `/assets/images/trae/${style.id}.webp`;
    return IMAGE_RATIOS[path] ? path : null;
  }
  return style.ipImage;
}

/**
 * Pick the subject shown on a card. `all` distributes styles across the enabled subjects,
 * and only ever picks a subject that actually has a preview image for the current model.
 */
export function resolveStyleSubjectId(
  style: StyleItem,
  model: ModelKey | undefined,
  selection: SubjectFilterId,
): SubjectPresetId {
  if (isOtherStyle(style)) return "other";
  if (selection !== SUBJECT_FILTER_ALL) return selection;
  const candidates = ENABLED_SUBJECT_PRESET_IDS.filter((id) =>
    Boolean(styleSubjectImage(style, model, id)),
  );
  if (candidates.length === 0) return DEFAULT_SUBJECT_PRESET_ID;
  if (candidates.length === 1) return candidates[0];
  return candidates[hashStyleKey(style.id) % candidates.length];
}

export function getSubjectShortLabel(subjectPresetId: SubjectPresetId): string {
  if (subjectPresetId === "other") return "其他";
  return subjectPresetId === "trae" ? "TRAE宝" : "SEED娘";
}

export const DEFAULT_ACTION_AND_EXPRESSION =
  "正面自然微笑，站姿端正，双肩放松，双眼平视镜头";
export const DEFAULT_SCENE_AND_PROPS =
  "纯净浅灰影棚背景，无额外道具，柔和均匀环境光，地面仅保留轻微自然接触影";
export const DEFAULT_TRAE_ACTION_AND_EXPRESSION =
  "自然站立，正面略侧15度，竖线眼平视镜头";
export const DEFAULT_TRAE_SCENE_AND_PROPS =
  "浅色桌面上放一台笔记本电脑和一杯咖啡，背景干净，适当留白";

export function getDefaultActionAndExpression(subjectPresetId?: SubjectPresetId): string {
  return subjectPresetId === "trae"
    ? DEFAULT_TRAE_ACTION_AND_EXPRESSION
    : DEFAULT_ACTION_AND_EXPRESSION;
}

export function getDefaultSceneAndProps(subjectPresetId?: SubjectPresetId): string {
  return subjectPresetId === "trae"
    ? DEFAULT_TRAE_SCENE_AND_PROPS
    : DEFAULT_SCENE_AND_PROPS;
}

const INVALID_TOKEN_PATTERN =
  /(?<![\w])(?:4k|8k|2k|uhd|hd|21:9|16:9|9:16|3:4|4:3|2:3|3:2|1:1|masterpiece|best quality|ultra detailed|extremely detailed|high quality|超高清|大师杰作)(?![\w])/giu;

function cleanInput(value: string, strippedTokens: string[]): string {
  return value
    .replace(INVALID_TOKEN_PATTERN, (token) => {
      if (!strippedTokens.includes(token)) strippedTokens.push(token);
      return "";
    })
    .replace(/[\s,，、;；]+/g, " ")
    .replace(/^[\s,，、;；]+|[\s,，、;；]+$/g, "")
    .trim();
}

function trimPunctuation(text: string): string {
  return text.trim().replace(/[，,。；;！？]+$/u, "");
}

function formatColorClause(color: string): string {
  const clean = trimPunctuation(color);
  return /(?:配色|主调)$/u.test(clean) ? clean : `${clean}主调`;
}

const SEGMENT_LABELS: Record<PromptSegment["kind"], string> = {
  skeleton: "体裁骨架",
  style: "画风材质",
  subject: "主体",
  action: "动作表情",
  scene: "场景道具",
  typography: "文案",
  lighting: "光影",
  color: "色彩",
  composition: "构图",
  engineering: "工程约束",
  exclusion: "排除项",
};

export function compilePrompt(input: CompilePromptInput): CompilePromptOutput {
  if (input.model === "gpt") {
    return compileGptImage(
      input,
      getSubjectPreset(input.subjectPresetId),
      isOtherStyle(input.style) ? input.style.kernel.actionAndExpression : getDefaultActionAndExpression(input.subjectPresetId),
      isOtherStyle(input.style) ? input.style.kernel.sceneAndProps : getDefaultSceneAndProps(input.subjectPresetId),
    );
  }
  if (input.model === "nano") {
    return compileNanoBanana(
      input,
      getSubjectPreset(input.subjectPresetId),
      getDefaultActionAndExpression(input.subjectPresetId),
      getDefaultSceneAndProps(input.subjectPresetId),
    );
  }
  return compileSeedream(input);
}

function compileSeedream(input: SeedreamCompilePromptInput): CompilePromptOutput {
  const { style, mode, seedreamVersion, aspectRatio } = input;
  const preset = getSubjectPreset(input.subjectPresetId);
  const strippedTokens: string[] = [];
  const cleanedSubject = trimPunctuation(cleanInput(input.subject, strippedTokens));
  const presetSubject = preset
    ? trimPunctuation(cleanInput(preset.prompt, strippedTokens))
    : "";
  const fallbackSubject = trimPunctuation(
    cleanInput(style.defaultSubject, strippedTokens),
  );
  const subject = cleanedSubject || presetSubject || fallbackSubject;
  const rawAction = input.action ?? getDefaultActionAndExpression(input.subjectPresetId);
  const rawScene = input.scene ?? getDefaultSceneAndProps(input.subjectPresetId);
  const action = trimPunctuation(cleanInput(rawAction, strippedTokens));
  const scene = trimPunctuation(cleanInput(rawScene, strippedTokens));
  const typography = input.typography.trim() ? input.typography : "";
  const activeAnchors =
    preset && subject === presetSubject ? preset.anchorFeatures : undefined;
  const overrides = input.overrides ?? {};
  const styleAndMaterial = trimPunctuation(style.kernel.styleAndMaterial);
  const lighting = trimPunctuation(
    overrides.lighting?.trim() || style.kernel.lightingAndCamera,
  );
  const color = trimPunctuation(
    overrides.colorPalette?.trim() || style.kernel.colorPalette,
  );
  const colorClause = formatColorClause(color);
  const composition = trimPunctuation(
    overrides.composition?.trim() || style.kernel.compositionAndMargin,
  );
  const exclusions = trimPunctuation(style.kernel.exclusions);
  const segments: PromptSegment[] = [];
  const warnings: CompileWarning[] = [];
  const add = (kind: PromptSegment["kind"], text: string) => {
    if (text) segments.push({ kind, label: SEGMENT_LABELS[kind], text });
  };

  if (mode === "poster") {
    add("skeleton", `${trimPunctuation(style.kernel.genre)}，`);
    add("style", `${styleAndMaterial}。`);
    add("subject", `主体为${subject}，`);
    if (action) add("action", `${action}，`);
    if (scene) add("scene", `场景为${scene}，`);
    add("composition", `${composition}，`);
    add("lighting", `${lighting}，`);
    add("color", `${colorClause}。`);
    add(
      "typography",
      typography
        ? `画面仅含逐字文案“${typography}”，居中醒目排版。`
        : "画面无任何文字。",
    );
    add("exclusion", `${exclusions}。`);
  } else if (mode === "sticker") {
    add("style", `${styleAndMaterial}，`);
    add("subject", `主体为${subject}，`);
    if (action) add("action", `${action}，`);
    add(
      "composition",
      `中心构图，留白10%${input.dieCutBorder ? "，带干净白色模切描边" : ""}，`,
    );
    add("lighting", `${lighting}，`);
    add("color", `${colorClause}。`);
    add(
      "engineering",
      seedreamVersion === "5.0"
        ? "纯白干净背景，无地面投影、无棋盘格、无多余文字杂物。"
        : "透明背景PNG（含Alpha通道），无背景、无地面投影、无棋盘格、无多余文字。",
    );
  } else {
    add("engineering", "以图1为唯一角色依据。");
    add(
      "style",
      `仅作修改：1. 转为${styleAndMaterial}；2. 主体呈现${subject}${action ? `，${action}` : ""}${scene ? `，场景为${scene}` : ""}，${composition}，${lighting}，${colorClause}${typography ? `，仅含逐字文案“${typography}”` : ""}。`,
    );
    add(
      "engineering",
      activeAnchors
        ? `严格保留图1角色的${activeAnchors.join("、")}与头身比例，光影自然融合。`
        : "严格保留图1角色的核心外观、服装特征与头身比例，光影自然融合。",
    );
    add("exclusion", `${exclusions}，不增无关道具与多余文字。`);
  }

  const full = segments.map((segment) => segment.text).join("");
  const charCount = full.length;
  if (strippedTokens.length) {
    warnings.push({
      code: "stripped-invalid-tokens",
      level: "info",
      message: `已自动过滤无效画幅/质量词（${strippedTokens.join(", ")}），请直接在建议参数区选择。`,
    });
  }
  if (charCount > 300) {
    warnings.push({
      code: "over-300-chars",
      level: "warn",
      message: `当前已达 ${charCount} 字（超过 Seedream 300 字建议红线），细节可能被忽略，建议精简主体或关闭非必要覆写。`,
    });
  }
  if (
    seedreamVersion === "5.0" &&
    mode !== "sticker" &&
    (typography.length > 10 || /[\r\n]/.test(input.typography))
  ) {
    warnings.push({
      code: "v50-typo-length",
      level: "warn",
      message:
        "5.0 建议单行简短标题（≤ 8 汉字）以防小字崩坏；多层小字建议 5.5 或出图后后期叠字。",
    });
  }
  if (seedreamVersion === "5.5" && mode === "sticker") {
    warnings.push({
      code: "v55-alpha-selected",
      level: "info",
      message:
        "5.5 专属：已启用原生 Alpha 透明通道；TRAE 默认 5.0 发送时会自动转为纯白底安全指令。",
    });
  }
  if (seedreamVersion === "5.0" && mode === "reference") {
    warnings.push({
      code: "v50-ref-rounds",
      level: "info",
      message:
        "5.0 建议单次写清目标画风，连续重绘建议 ≤ 3 轮；多轮像素级保持为 5.5 强化能力。",
    });
  }

  return {
    segments,
    full,
    subjectText: subject,
    actionText: action,
    sceneText: scene,
    typoText: typography,
    charCount,
    maxRecommendedChars: 300,
    isOverLimit: charCount > 300,
    strippedTokens,
    warnings,
    recommendedSettings: {
      modelVersion: seedreamVersion,
      aspectRatio,
      resolution: typography && mode !== "sticker" ? "2K" : "1K",
      backgroundMode:
        mode === "sticker"
          ? seedreamVersion === "5.5"
            ? "transparent-png"
            : "solid-white"
          : "scene",
      referenceImagesTip:
        mode === "reference"
          ? activeAnchors
            ? `必须携带图1作为唯一角色依据，锁定${activeAnchors.join("、")}。`
            : "必须携带图1作为唯一角色依据，锁定角色核心外观、服装特征与头身比例。"
          : "纯文生图开箱即用，无需参考图；如需锁定既有角色再切换“参考图转绘”。",
    },
  };
}

export interface WorkflowChain {
  id: string;
  badge: string;
  accent: string;
  title: string;
  description: string;
  targetStyleId: string;
  steps: string[];
}

export const WORKFLOW_CHAINS: WorkflowChain[] = [
  {
    id: "ip-sticker-pipeline",
    badge: "IP 周边流水线",
    accent: "bg-cobalt-blue",
    title: "基准 IP → 纯白底矢量白边贴纸",
    description:
      "锁定 Seed娘角色特征，使用 Seedream 5.0 输出纯白底模切贴纸；切换 5.5 可升级原生 Alpha。",
    targetStyleId: "flat-vector-sticker",
    steps: [
      "参考图锁定角色",
      "Seedream 5.0 纯白底模切",
      "5.5 可升级原生 Alpha",
    ],
  },
  {
    id: "riso-poster-pipeline",
    badge: "线下快闪主视觉",
    accent: "bg-coral-red",
    title: "Riso 孔版主视觉 → 小红书 3:4 物料",
    description:
      "以专色叠印和简短标题槽位生成活动海报，画幅在建议参数区独立选择。",
    targetStyleId: "riso-overprint",
    steps: ["双色专色设定", "简短标题槽位注入", "参数区选择画幅"],
  },
  {
    id: "material-product-pipeline",
    badge: "潮玩产品研发",
    accent: "bg-mint-teal",
    title: "同一 IP 材质打样 → 电商产品图",
    description:
      "在角色不变的前提下对比羊毛毡、软陶与磨砂亚克力材质，降低前期打样沟通成本。",
    targetStyleId: "frosted-acrylic",
    steps: ["参考图角色锁定", "画风材质替换", "棚拍参数独立配置"],
  },
];
