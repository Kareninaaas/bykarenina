import type { CaseStudy } from "@/types/case-study";

export const quranicGamification: CaseStudy = {
  slug: "quranic-gamification",
  thumbnailUrl: "/quranic-gamification-mockup.png",
  heroImageUrl: "/quranic-gamification-mockup.png",
  client: { name: "Quranic" },
  overline: "Edtech · Mobile App",
  title: "Quranic Gamification",
  sections: [
    {
      id: "role-timeline",
      title: "Role & Timeline",
      markdown: `### Role

Lead Product Designer. I led research, the reading journey, and the mobile UI for a retention loop that stays quiet enough for a spiritual practice.

### Timeline

**Duration:** 8 weeks

**Deliverables:** Research, journey mapping, and mobile UI.`,
    },
    {
      id: "problem",
      title: "Problem Statement & Background",
      markdown: `### Problem statement

Readers struggled to keep a daily habit. After Day 3, 62% had dropped off. Interviews pointed to unstructured plans and bookmarking that asked for too many decisions before a person could simply read.

### Background

The goal was a gentle loop: attainable sessions, visible progress, and none of the noise of points, badges, or an arcade.`,
    },
    {
      id: "approach",
      title: "Design Approach",
      markdown: `Progress had to feel like a path, not a scoreboard.

### One journey

Endless lists were replaced with a single continuous track. Each stop is a 3–5 minute session, small enough to finish.

### Quiet feedback

Milestones use organic indicators instead of flashy badges, so the reading stays the main event.

### Why a linear path

A list of unfinished plans makes the backlog the first thing a reader sees. A single next step answers only one question: what do I read now?`,
    },
    {
      id: "solution",
      title: "Design Solution",
      markdown: `The journey track turns consistency into a sequence of short, finishable sessions.

![Quranic Gamification challenge and weekly quest](/quranic-gamification-mockup.png)

### Session stops

Each stop is a 3–5 minute goal. Finishing one reveals the next, so the plan never arrives as a wall of content.

### Tactile feedback

Paper textures, monochrome state changes, and haptic page notches make progress feel physical. Supplementary tafsir opens at a milestone, when the reader is already in the text.`,
    },
    {
      id: "outcome",
      title: "Outcome",
      markdown: `30-day retention improved by 34%. Average daily sessions climbed from 1.2 to 2.8.

A simpler loop outperformed a points system. People came back because the next session was obvious, not because a badge was waiting.`,
    },
    {
      id: "learning",
      title: "Learning",
      markdown: `For a practice people already care about, progress should lower the effort to begin. Reward mechanics that ask for attention compete with the reading itself.`,
    },
  ],
};
