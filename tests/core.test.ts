import { describe, expect, it } from "vitest";
import {
  ANCHOR_SUBJECT,
  CATEGORY_OPTIONS,
  DEFAULT_SUBJECT_PRESET_ID,
  DEFAULT_TRAE_ACTION_AND_EXPRESSION,
  DEFAULT_TRAE_SCENE_AND_PROPS,
  STYLE_ITEMS,
  SUBJECT_PRESETS,
  SUBJECT_FILTER_ALL,
  compilePrompt,
  getEnabledSubjectPreset,
  getSubjectPreset,
  isSubjectPresetEnabled,
  resolveStyleSubjectId,
  sortStyleItems,
  styleSubjectImage,
  withModelPreviewImage,
  withSubjectPreviewImage,
} from "../shared/catalog.js";
import { GPT_IMAGE_MODEL_IDS, NANO_BANANA_MODEL_IDS } from "../shared/image-models.js";
import {
  getDisabledImageModels,
  getSelectableImageModels,
  hasModelSamples,
} from "../web/image-model-availability.js";
import type { CompilePromptInput, SeedreamCompilePromptInput, SiteContent, SubjectPresetId } from "../shared/types.js";
import { countStyleFavorites, withCurrentDefaultSubject } from "../server/content.js";
import { buildGenerationMessage } from "../web/generation.js";

const style = STYLE_ITEMS.find((item) => item.id === "riso-overprint")!;
const seed = getSubjectPreset("seed")!;
const trae = getSubjectPreset("trae")!;

function makeInput(overrides: Partial<SeedreamCompilePromptInput> = {}): CompilePromptInput {
  return {
    style,
    mode: "poster",
    model: "seedream",
    seedreamVersion: "5.0",
    subjectPresetId: seed.id,
    subject: seed.prompt,
    typography: "",
    aspectRatio: "3:4",
    ...overrides,
  };
}

const NEW_STYLE_IDS = [
  "art-nouveau-poster",
  "art-deco-luxury",
  "constructivist-poster",
  "psychedelic-sixties",
  "cyanotype-blueprint",
  "copperplate-engraving",
  "matte-gouache",
  "pastel-chalk",
  "botanical-colored-pencil",
  "thread-embroidery",
  "retro-ova-90s",
  "shoujo-sparkle",
  "cyberpunk-neon-anime",
  "pixel-jrpg",
  "y2k-anime",
  "blown-glass",
  "glazed-porcelain",
  "painted-wooden-toy",
  "retro-tin-toy",
  "gingerbread-diorama",
  "surreal-double-exposure",
  "high-speed-splash",
  "thermal-imaging",
  "fisheye-lomo",
  "noir-silver-gelatin",
];

describe("画风目录", () => {
  it("包含恰好 50 个画风与全部新增画风", () => {
    expect(STYLE_ITEMS).toHaveLength(50);
    expect(STYLE_ITEMS.map((item) => item.id)).toEqual(
      expect.arrayContaining(NEW_STYLE_IDS),
    );
    expect(STYLE_ITEMS.slice(0, NEW_STYLE_IDS.length).map((item) => item.id)).toEqual(
      NEW_STYLE_IDS,
    );
  });

  it("按显式 sortOrder 排列全部画风", () => {
    expect(STYLE_ITEMS.map((item) => item.sortOrder)).toEqual(
      Array.from({ length: STYLE_ITEMS.length }, (_, index) => index + 1),
    );
    expect(STYLE_ITEMS.every((item) => item.favoriteCount === 0)).toBe(true);
  });

  it("按全站收藏数降序排列并以 sortOrder 处理并列", () => {
    const [first, second, third] = STYLE_ITEMS;
    const styles = [
      { ...first!, favoriteCount: 1 },
      { ...second!, favoriteCount: 5 },
      { ...third!, favoriteCount: 5 },
    ];

    expect(sortStyleItems(styles, "favorites").map((item) => item.id)).toEqual([
      second!.id,
      third!.id,
      first!.id,
    ]);
    expect(sortStyleItems(styles).map((item) => item.id)).toEqual([
      first!.id,
      second!.id,
      third!.id,
    ]);
    expect(styles[0]?.id).toBe(first!.id);
  });

  it("按账号汇总全局收藏且同一账号同画风只计一次", () => {
    const payload = (styleIds: string[]) => ({
      recipes: styleIds.map((styleId, index) => ({
        id: `${styleId}-${index}`,
        styleId,
        styleTitle: styleId,
        model: "seedream",
        subject: "测试主体",
        typography: "",
        aspectRatio: "3:4",
        alphaEnabled: false,
        characterLocked: false,
        compiledPrompt: "测试提示词",
        savedAt: "2026-12-13 12:00",
      })),
    });

    expect(
      countStyleFavorites([
        payload(["riso-overprint", "riso-overprint", "swiss-grid"]),
        payload(["riso-overprint"]),
      ]),
    ).toEqual({ "riso-overprint": 2, "swiss-grid": 1 });
  });

  it("保持 ID 与二级小类唯一", () => {
    expect(new Set(STYLE_ITEMS.map((item) => item.id)).size).toBe(STYLE_ITEMS.length);
    expect(new Set(STYLE_ITEMS.map((item) => item.subCategory)).size).toBe(
      STYLE_ITEMS.length,
    );
  });

  it("五大类各包含 10 个画风", () => {
    for (const category of CATEGORY_OPTIONS) {
      expect(STYLE_ITEMS.filter((item) => item.category === category.id)).toHaveLength(10);
    }
  });

  it("画风材质均非空且互不重复", () => {
    const materials = STYLE_ITEMS.map((item) => item.kernel.styleAndMaterial);

    expect(materials.every((material) => material.trim().length > 0)).toBe(true);
    expect(new Set(materials).size).toBe(STYLE_ITEMS.length);
  });
});

describe("模型样图驱动可选状态", () => {
  const config = [
    { model: "seedream" as const, enabled: true, versions: ["5.0", "5.5"], defaultVersion: "5.0" },
    {
      model: "gpt" as const,
      enabled: true,
      versions: [...GPT_IMAGE_MODEL_IDS],
      defaultVersion: GPT_IMAGE_MODEL_IDS[0],
    },
    {
      model: "nano" as const,
      enabled: true,
      versions: [...NANO_BANANA_MODEL_IDS],
      defaultVersion: NANO_BANANA_MODEL_IDS[0],
    },
  ];

  it("未上传样图的模型标记为不可选，内置静态样图的模型可选", () => {
    const styles = STYLE_ITEMS;
    expect(hasModelSamples("seedream", styles)).toBe(true);
    expect(hasModelSamples("gpt", styles)).toBe(false);
    // nano banana 样图以静态资源内置，无需后台上传即可选
    expect(hasModelSamples("nano", styles)).toBe(true);

    const selectable = getSelectableImageModels(config, styles);
    expect(selectable.map((entry) => entry.model)).toEqual(["seedream", "nano"]);
    expect(getDisabledImageModels(config, styles, selectable.map((entry) => entry.model))).toEqual(["gpt"]);
  });

  it("后台上传样图后模型自动变为可选并按主体切换预览图", () => {
    const styles = [
      {
        ...STYLE_ITEMS[0]!,
        modelImages: {
          gpt: { seed: "/images/riso-overprint/ip:gpt:seed?v=1" },
          nano: { seed: "/images/riso-overprint/ip:nano:seed?v=1" },
        },
      },
      ...STYLE_ITEMS.slice(1),
    ];
    expect(hasModelSamples("gpt", styles)).toBe(true);
    expect(hasModelSamples("nano", styles)).toBe(true);

    const selectable = getSelectableImageModels(config, styles);
    expect(selectable.map((entry) => entry.model)).toEqual(["seedream", "gpt", "nano"]);
    expect(getDisabledImageModels(config, styles, selectable.map((entry) => entry.model))).toEqual([]);
    expect(withModelPreviewImage(styles[0]!, "gpt", "seed").ipImage).toBe("/images/riso-overprint/ip:gpt:seed?v=1");
    expect(withModelPreviewImage(styles[0]!, "nano", "seed").ipImage).toBe("/images/riso-overprint/ip:nano:seed?v=1");
    // 未上传对应主体样图时清空预览，前台展示占位卡
    expect(withModelPreviewImage(styles[0]!, "gpt", "trae").ipImage).toBeNull();
    expect(withModelPreviewImage(styles[0]!, "seedream", "seed").ipImage).toBeNull();
    // nano banana 静态样图回退：数据库无记录时使用内置静态资源，seed 与 trae 各自独立
    expect(withModelPreviewImage(STYLE_ITEMS[1]!, "nano", "seed").ipImage).toBe(
      `/assets/images/nano/${STYLE_ITEMS[1]!.id}.webp`,
    );
    expect(withModelPreviewImage(STYLE_ITEMS[1]!, "nano", "trae").ipImage).toBe(
      `/assets/images/nano/trae/${STYLE_ITEMS[1]!.id}.webp`,
    );
    const withoutTraeNano = STYLE_ITEMS.find(
      (item) => !styleSubjectImage(item, "nano", "trae"),
    )!;
    expect(withModelPreviewImage(withoutTraeNano, "nano", "trae").ipImage).toBeNull();
  });
});

describe("主体开放策略", () => {
  it("开放 Seed娘和 TRAE宝，同时保留内部旧预设数据", () => {
    const enabledIds = SUBJECT_PRESETS.filter((preset) =>
      isSubjectPresetEnabled(preset.id),
    ).map((preset) => preset.id);

    expect(DEFAULT_SUBJECT_PRESET_ID).toBe("seed");
    expect(enabledIds).toEqual(["seed", "trae"]);
    expect(getEnabledSubjectPreset("kitty")).toBeUndefined();
    expect(getEnabledSubjectPreset("hajimi")).toBeUndefined();
    expect(getEnabledSubjectPreset("seed")?.prompt).toBe(ANCHOR_SUBJECT);
    expect(getEnabledSubjectPreset("trae")?.prompt).toContain("纯黑方块机器人");
    expect(getSubjectPreset("kitty")).toBeDefined();
  });

  it("SEED娘保留上传图，TRAE宝使用独立静态预览图", () => {
    const uploaded = { ...style, ipImage: "/images/riso-overprint/ip?v=1" };

    expect(withSubjectPreviewImage(uploaded, "seed")).toBe(uploaded);
    expect(withSubjectPreviewImage(uploaded, "trae").ipImage).toBe(
      "/assets/images/trae/riso-overprint.webp",
    );
  });

  it("「全部」主体按画风分散到已开放主体，且只选中已有样图的主体", () => {
    const both = STYLE_ITEMS.filter(
      (item) =>
        styleSubjectImage(item, undefined, "seed") &&
        styleSubjectImage(item, undefined, "trae"),
    );
    expect(both.length).toBeGreaterThan(1);

    const picked = new Set(
      both.map((item) => resolveStyleSubjectId(item, undefined, SUBJECT_FILTER_ALL)),
    );
    expect(picked).toEqual(new Set(["seed", "trae"]));

    // 同一画风每次解析结果稳定，避免刷新后卡片主角跳动
    expect(resolveStyleSubjectId(both[0]!, undefined, SUBJECT_FILTER_ALL)).toBe(
      resolveStyleSubjectId(both[0]!, undefined, SUBJECT_FILTER_ALL),
    );

    // 单一主体时保持用户选择，不做混合
    expect(resolveStyleSubjectId(both[0]!, undefined, "trae")).toBe("trae");
    expect(resolveStyleSubjectId(both[0]!, undefined, "seed")).toBe("seed");
  });

  it("模型只有单一主体样图时「全部」回落到该主体，不产生占位卡", () => {
    const seedOnly = STYLE_ITEMS.find(
      (item) =>
        styleSubjectImage(item, "nano", "seed") && !styleSubjectImage(item, "nano", "trae"),
    )!;
    expect(seedOnly).toBeDefined();
    expect(resolveStyleSubjectId(seedOnly, "nano", SUBJECT_FILTER_ALL)).toBe("seed");
  });

  it("nano 的 TRAE 主体静态样图同样可被识别", () => {
    const traeNano = STYLE_ITEMS.filter((item) => styleSubjectImage(item, "nano", "trae"));
    expect(traeNano.length).toBeGreaterThan(0);
    expect(styleSubjectImage(traeNano[0]!, "nano", "trae")).toBe(
      `/assets/images/nano/trae/${traeNano[0]!.id}.webp`,
    );
  });

  it("把持久化内容中的旧默认主体归一化为当前 Seed娘", () => {
    const legacy: SiteContent = {
      categories: CATEGORY_OPTIONS,
      styles: STYLE_ITEMS.map((item, index) => ({
        ...item,
        defaultSubject: index === 0 ? "旧 Kitty 默认主体" : item.defaultSubject,
      })),
    };

    const normalized = withCurrentDefaultSubject(legacy);

    expect(normalized.styles.every((item) => item.defaultSubject === ANCHOR_SUBJECT)).toBe(true);
    expect(normalized.styles[0]?.kernel).toEqual(STYLE_ITEMS[0]?.kernel);
    expect(legacy.styles[0]?.defaultSubject).toBe("旧 Kitty 默认主体");
  });
});

describe("提示词编译", () => {
  it("双主体下新增画风不超过 290 字、全目录不超过 300 字且提示词唯一", () => {
    for (const preset of [seed, trae]) {
      const compiled = STYLE_ITEMS.map((item) => ({
        style: item,
        result: compilePrompt(
          makeInput({
            style: item,
            subjectPresetId: preset.id,
            subject: preset.prompt,
            aspectRatio: item.defaultAspectRatio,
          }),
        ),
      }));
      const newStyles = compiled.filter(({ style: item }) =>
        NEW_STYLE_IDS.includes(item.id),
      );

      expect(newStyles).toHaveLength(25);
      for (const { style: item, result } of newStyles) {
        expect(result.charCount, `${preset.id}/${item.id}`).toBeLessThanOrEqual(290);
      }
      for (const { style: item, result } of compiled) {
        expect(result.charCount, `${preset.id}/${item.id}`).toBeLessThanOrEqual(300);
      }
      expect(
        new Set(compiled.map(({ result }) => result.full)).size,
        preset.id,
      ).toBe(STYLE_ITEMS.length);
    }
  });

  it("默认编译使用 Seed娘且输出单行中文提示词", () => {
    const result = compilePrompt(makeInput());

    expect(result.subjectText).toContain("科技偶像少女");
    expect(result.subjectText).not.toContain("猫耳少女");
    expect(result.full).toContain("画面无任何文字");
    expect(result.full).not.toContain("\n");
  });

  it("TRAE宝默认使用机器人动作与开发者桌面", () => {
    const result = compilePrompt(makeInput({
      subjectPresetId: trae.id,
      subject: trae.prompt,
    }));

    expect(result.subjectText).toContain("纯黑方块机器人");
    expect(result.actionText).toBe(DEFAULT_TRAE_ACTION_AND_EXPRESSION.replaceAll("，", " "));
    expect(result.sceneText).toBe(DEFAULT_TRAE_SCENE_AND_PROPS.replaceAll("，", " "));
    expect(result.full).not.toContain("正面自然微笑");
  });

  it("预设主体的参考图模式保留对应锚点", () => {
    const result = compilePrompt(makeInput({ mode: "reference" }));

    expect(result.full).toContain(seed.anchorFeatures[0]);
    expect(result.full).toContain("严格保留图1角色");
  });

  it("自定义主体不错误继承 Seed娘锚点", () => {
    const presetIds: (SubjectPresetId | undefined)[] = [undefined, "seed"];

    for (const subjectPresetId of presetIds) {
      const result = compilePrompt(
        makeInput({
          mode: "reference",
          subjectPresetId,
          subject: "原创蓝发少年，绿色眼瞳与短外套",
        }),
      );

      expect(result.full).toContain("原创蓝发少年");
      expect(result.full).toContain("核心外观、服装特征与头身比例");
      expect(result.full).not.toContain(seed.anchorFeatures[0]);
    }
  });

  it("区分 Seedream 5.0 纯白贴纸与 5.5 Alpha 贴纸", () => {
    const safe50 = compilePrompt(makeInput({ mode: "sticker", dieCutBorder: true }));
    const alpha55 = compilePrompt(
      makeInput({ mode: "sticker", seedreamVersion: "5.5" }),
    );

    expect(safe50.full).toContain("纯白干净背景");
    expect(safe50.full).toContain("白色模切描边");
    expect(safe50.full).not.toContain("Alpha通道");
    expect(alpha55.full).toContain("透明背景PNG（含Alpha通道）");
  });

  it("过滤无效参数词并对长文案和超长提示词报警", () => {
    const result = compilePrompt(
      makeInput({
        subject: `${seed.prompt} 4k masterpiece`,
        typography: "这是一个明显超过十个汉字的画面主标题",
      }),
    );
    const overLimit = compilePrompt(
      makeInput({ subject: "自定义主体".repeat(80), subjectPresetId: undefined }),
    );

    expect(result.strippedTokens).toEqual(expect.arrayContaining(["4k", "masterpiece"]));
    expect(result.full).not.toContain("4k");
    expect(result.full).not.toContain("masterpiece");
    expect(result.warnings.map((warning) => warning.code)).toContain("v50-typo-length");
    expect(overLimit.isOverLimit).toBe(true);
    expect(overLimit.warnings.map((warning) => warning.code)).toContain("over-300-chars");
  });
});

describe("复制出图指令", () => {
  it("默认指令保持单行且引用 Seed娘", () => {
    expect(
      buildGenerationMessage({
        styleId: "cel-shading-anime",
        subjectPresetId: "seed",
      }),
    ).toBe("使用 GenerateImage 按「千图万词王」的 cel-shading-anime 画风生成图片，主体参考 seed。");
  });

  it("仅追加非默认参数且字段顺序稳定", () => {
    const message = buildGenerationMessage({
      styleId: "flat-vector-sticker",
      subjectPresetId: "seed",
      mode: "sticker",
      typography: "测试",
      aspectRatio: "1:1",
      seedreamVersion: "5.5",
    });

    expect(message).toBe(
      "使用 GenerateImage 按「千图万词王」的 flat-vector-sticker 画风生成图片，主体参考 seed，贴纸模式，文案「测试」，画幅 1:1，Seedream 5.5。",
    );
    expect(message).not.toContain("\n");
  });
});

describe("Flare 其他主体", () => {
  it("新增16种独立画风，模型、筛选与提示词保持一致", async () => {
    const { ALL_STYLES, OTHER_STYLES, matchesGallery } = await import("../shared/catalog.js");
    const { buildInspirationPool, inspirationPageSchema, getInspirationPage } = await import("../shared/inspiration.js");
    const { IMAGE_RATIOS } = await import("../shared/image-ratios.js");
    const modelId = GPT_IMAGE_MODEL_IDS[0];
    expect(new Set(ALL_STYLES.map(s => s.id)).size).toBe(66);
    expect(OTHER_STYLES).toHaveLength(16);
    expect(buildInspirationPool(OTHER_STYLES)).toHaveLength(16);
    const page = inspirationPageSchema.parse(getInspirationPage(OTHER_STYLES, 0, 16));
    expect(page.items.every(i => i.model === "gpt" && i.subject === "other")).toBe(true);
    expect(ALL_STYLES.filter(s => matchesGallery(s, modelId, "other"))).toHaveLength(16);
    for (const item of OTHER_STYLES) {
      expect(matchesGallery(item, modelId, "all")).toBe(true);
      for (const version of ["5.0", GPT_IMAGE_MODEL_IDS[1], NANO_BANANA_MODEL_IDS[0]]) {
        expect(matchesGallery(item, version, "all")).toBe(false);
      }
      for (const id of ["seed", "trae"] as const) expect(matchesGallery(item, modelId, id)).toBe(false);
      expect(resolveStyleSubjectId(item, "gpt", "all")).toBe("other");
      expect(IMAGE_RATIOS[styleSubjectImage(item, "gpt", "other")!]).toBeDefined();
      const prompt = compilePrompt({
        model: "gpt", modelId, style: item, subjectPresetId: "other", subject: "",
        mode: "poster", typography: "", aspectRatio: item.defaultAspectRatio,
      }).full;
      for (const text of [item.defaultSubject, item.kernel.actionAndExpression, item.kernel.sceneAndProps]) {
        expect(prompt).toContain(text);
      }
      expect(prompt).not.toMatch(/SEED娘|TRAE宝/);
    }
  });
});
