import type { CaseStudy } from "@/types/case-study";

export const quranicOnTheGo: CaseStudy = {
  slug: "quranic-on-the-go",
  thumbnailUrl: "/saltmarsh-mockup.png",
  heroImageUrl: "/quranic-on-the-go-hero.png",
  client: { name: "Quranic" },
  overline: "Edtech · Language Learning",
  title: "Quranic On-The-Go",
  sections: [
    {
      id: "role-timeline",
      title: "Role & Timeline",
      markdown: `### Role

Product Designer. I owned the interaction model for hands-free vocabulary practice, from the commute scenarios through the mobile UI, audio cues, and illustration.

### Timeline

**Duration:** 2 weeks

**Deliverables:** User flows, mobile UI, interaction design, and illustration.`,
    },
    {
      id: "problem",
      title: "Problem Statement & Background",
      markdown: `### Problem statement

Active learners often lose 30–60 minutes while commuting. Reviewing vocabulary still required looking at the screen, which is unsafe while driving. Review backlogs grew, and that backlog turned into learning fatigue.

### Background

The feature is for people who want to practice on the move without staring at a phone. It has to work while driving, cooking, or exercising, where visual attention is already spoken for.`,
    },
    {
      id: "approach",
      title: "Design Approach",
      markdown: `The interaction had to stay reachable without asking for the screen.

### Everyday contexts

I mapped Handsfree Mode across driving, cooking, and exercise, then repositioned controls so they could be found by feel.

### Accidental input

Everyday movement creates stray taps. The controls were tightened so a bump does not skip a card or drop the session.

### Why audio first

If the learner cannot look, progress has to be heard. Speaker cues and synchronized recitation carry the review when the screen stays down.`,
    },
    {
      id: "solution",
      title: "Design Solution",
      markdown: `Handsfree Mode turns a commute into a review session. Vocabulary and recitation continue without requiring the learner to watch the screen.

![Quranic On-The-Go audio recitation interface](/saltmarsh-mockup.png)

### Visual audio cues

Live speaker rings illuminate with soft gradients so a glance, when it is safe, confirms that audio is active.

### Surah sync

Ayah text stays aligned with the recitation, so anyone who does look down is still in the same place as the audio.`,
    },
    {
      id: "outcome",
      title: "Outcome",
      markdown: `Unintended microphone interruptions dropped by 68%. Average room dwell time rose from 11 to 29 minutes, and daily group sessions grew by 3.2× across time zones.

Hands-free review also lifted 30-day retention by 16% and free-to-premium conversion by 87%.`,
    },
    {
      id: "learning",
      title: "Learning",
      markdown: `Practice that depends on looking at a screen simply does not happen in the moments people actually have free. Designing for hearing, and for accidental input, made those minutes usable.`,
    },
  ],
};
