import type { CaseStudy } from "@/types/case-study";

export const serinaAi: CaseStudy = {
  slug: "serina-ai",
  thumbnailUrl: "/bantuan-mockup.png",
  heroImageUrl: "/serina-mockup.png",
  client: { name: "SERINA" },
  overline: "Telecommunication · AI Self-Service",
  title: "SERINA AI: Customer Support",
  sections: [
    {
      id: "role-timeline",
      title: "Role & Timeline",
      markdown: `### Role

Product Designer. I designed the conversation, the diagnostic flows, and the mobile UI for an assistant that handles routine connection problems before they become a phone queue.

### Timeline

**Duration:** 12 weeks

**Deliverables:** AI conversation UX, diagnostic flows, and mobile UI.`,
    },
    {
      id: "problem",
      title: "Problem Statement & Background",
      markdown: `### Problem statement

More than 60% of inbound calls were routine resets or simple cable checks. Those calls occupied tier-2 teams, and satisfaction fell while people waited to describe a problem the network already knew.

### Background

When a connection drops, the diagnostic steps are usually buried behind a queue and an error code. The customer has to explain a failure they cannot see. SERINA had to surface the status, and the next action, without that explanation.`,
    },
    {
      id: "approach",
      title: "Design Approach",
      markdown: `The assistant should notice the fault before it asks the customer to narrate it.

### Status before conversation

Connection state is detected first. The opening screen is a status card, not a blank chat.

### One action at a time

A reboot, a cable check, and a technician visit are different decisions. Each step confirms itself before the next one is offered.

### Why guided remediation

Error codes assume technical language. A short illustrated sequence lets someone finish a reset without learning the network's vocabulary.`,
    },
    {
      id: "solution",
      title: "Design Solution",
      markdown: `SERINA opens on the connection, then walks through the smallest fix that might restore it.

![SERINA customer support assistance on mobile](/bantuan-mockup.png)

### City of one household

The first view is the line at this address: fiber status, the ONT, and whether a reboot is the right next move.

### One-tap self-care

Illustrated steps cover a modem restart and a cable check. Each step asks for a confirmation before the flow escalates.

### Technician visit

A visit is the last step, offered only after the checks that used to fill the phone queue have already been tried.`,
    },
    {
      id: "outcome",
      title: "Outcome",
      markdown: `Routine ticket escalations dropped by 38%. First-contact resolution reached 74%. Customer satisfaction for digital assistance rose by 28 points.

The queue got shorter because the common cases no longer needed a person to start the diagnosis.`,
    },
    {
      id: "learning",
      title: "Learning",
      markdown: `Support gets faster when the product already knows the fault. Asking the customer to describe it is the expensive path, and it was the default only because the status was hidden.`,
    },
  ],
};
