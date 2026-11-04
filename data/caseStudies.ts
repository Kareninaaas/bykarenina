import type { CaseStudy } from "@/types/case-study";
import { quranicGamification } from "./case-studies/quranic-gamification";
import { quranicOnTheGo } from "./case-studies/quranic-on-the-go";
import { serinaAi } from "./case-studies/serina-ai";
import { todoima } from "./case-studies/todoima";

export { quranicGamification, quranicOnTheGo, serinaAi, todoima };

export const caseStudies: Record<string, CaseStudy> = {
  [quranicOnTheGo.slug]: quranicOnTheGo,
  [quranicGamification.slug]: quranicGamification,
  [todoima.slug]: todoima,
  [serinaAi.slug]: serinaAi,
};
