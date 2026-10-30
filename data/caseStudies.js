import { quranicOnTheGo } from "./case-studies/quranic-on-the-go";
import { quranicGamification } from "./case-studies/quranic-gamification";
import { todoima } from "./case-studies/todoima";
import { serinaAi } from "./case-studies/serina-ai";

export { quranicOnTheGo } from "./case-studies/quranic-on-the-go";
export { quranicGamification } from "./case-studies/quranic-gamification";
export { todoima } from "./case-studies/todoima";
export { serinaAi } from "./case-studies/serina-ai";

export const caseStudies = {
  [quranicOnTheGo.slug]: quranicOnTheGo,
  [quranicGamification.slug]: quranicGamification,
  [todoima.slug]: todoima,
  [serinaAi.slug]: serinaAi,
};
