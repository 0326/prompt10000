import type { RecipeInput } from "../shared/schema.js";
import type {
  AspectRatioOption,
  CompilePromptInput,
  CompilePromptOutput,
  DeliverableMode,
  SeedreamVersionTarget,
  StyleOverrides,
  SubjectPresetId,
} from "../shared/types.js";

export interface GenerationRequest {
  styleId: string;
  subjectPresetId?: SubjectPresetId;
  subject?: string;
  action?: string;
  scene?: string;
  typography?: string;
  aspectRatio?: AspectRatioOption;
  mode?: DeliverableMode;
  seedreamVersion?: SeedreamVersionTarget;
  dieCutBorder?: boolean;
  overrides?: StyleOverrides;
}

export type CopyGenerationResult = "copied" | "failed";

export function buildGenerationMessage(request: GenerationRequest): string {
  const parts = [
    `使用 GenerateImage 按「千图万词王」的 ${request.styleId} 画风生成图片`,
  ];
  if (request.subject) {
    parts.push(`主体为${request.subject}`);
  } else if (request.subjectPresetId) {
    parts.push(`主体参考 ${request.subjectPresetId}`);
  }
  if (request.action) parts.push(`动作「${request.action}」`);
  if (request.scene) parts.push(`场景「${request.scene}」`);
  if (request.mode === "sticker") parts.push("贴纸模式");
  if (request.mode === "reference") parts.push("参考图转绘");
  if (request.typography) parts.push(`文案「${request.typography}」`);
  if (request.aspectRatio) parts.push(`画幅 ${request.aspectRatio.split(" ")[0]}`);
  if (request.seedreamVersion === "5.5") parts.push("Seedream 5.5");
  if (request.mode === "sticker" && request.dieCutBorder === false) parts.push("无模切边");
  if (request.overrides?.lighting) parts.push(`光影${request.overrides.lighting}`);
  if (request.overrides?.colorPalette) parts.push(`配色${request.overrides.colorPalette}`);
  if (request.overrides?.composition) parts.push(`构图${request.overrides.composition}`);
  return `${parts.join("，")}。`;
}

export function createRecipeInput(
  input: CompilePromptInput,
  compiled: CompilePromptOutput,
): RecipeInput {
  const settings = compiled.recommendedSettings;
  return {
    styleId: input.style.id,
    styleTitle: input.style.title,
    model: input.model ?? "seedream",
    modelId: input.model === "gpt" || input.model === "nano" ? input.modelId : undefined,
    seedreamVersion: input.model === undefined || input.model === "seedream" ? input.seedreamVersion : undefined,
    mode: input.mode,
    subjectPresetId: input.subjectPresetId,
    subject: input.subject,
    action: input.action,
    scene: input.scene,
    typography: input.typography,
    aspectRatio: input.aspectRatio,
    overrides: input.overrides,
    alphaEnabled: "background" in settings
      ? settings.background === "transparent"
      : settings.backgroundMode === "transparent-png",
    characterLocked: input.mode === "reference",
    compiledPrompt: compiled.full,
  };
}
