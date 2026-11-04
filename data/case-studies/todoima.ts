import type { CaseStudy } from "@/types/case-study";

export const todoima: CaseStudy = {
  slug: "todoima",
  thumbnailUrl: "/todoima-mockup.png",
  heroImageUrl: "/todoima-mockup.png",
  client: { name: "Todoima" },
  overline: "Productivity · Web Application",
  title: "Todoima: Task Management",
  sections: [
    {
      id: "role-timeline",
      title: "Role & Timeline",
      markdown: `### Role

Product and UI/UX Designer. I shaped the information architecture, the web dashboard, and the design system that connects a task list to a day that can actually be followed.

### Timeline

**Duration:** 10 weeks

**Deliverables:** Information architecture, web dashboard, and design system.`,
    },
    {
      id: "problem",
      title: "Problem Statement & Background",
      markdown: `### Problem statement

Task managers collect backlogs. They rarely help someone decide when a task will be done. Users described guilt as the list grew, and they could not protect uninterrupted time between meetings.

### Background

Todoima sits between a dump list and a calendar. The job is to turn intention into a scheduled block, and to show which parts of the day actually produce focus.`,
    },
    {
      id: "approach",
      title: "Design Approach",
      markdown: `A task that is not on the day is still a wish.

### Timeboxing

Tasks drop into 30-to-60 minute focus blocks. The plan is the day, not an infinite column.

### Built-in rest

Breaks are part of the schedule. Stamina is treated as a constraint, not a personal failing.

### Information architecture

The day is one timeline. Capture, scheduling, and the weekly read of focus patterns stay in separate layers so the morning view is not a report.`,
    },
    {
      id: "solution",
      title: "Design Solution",
      markdown: `The dashboard is a day you can drag into shape, then a week you can learn from.

![Todoima task management dashboard](/todoima-mockup.png)

### Daily timeline

Drag a task onto a focus block. The block is the commitment. Unscheduled work stays out of the way until it has a time.

### Focus timer

An ambient countdown is tied to the block in progress, so the schedule and the session are the same object.

### Weekly patterns

Completed sessions feed a weekly view of when output is highest, which is the input for planning the next week.`,
    },
    {
      id: "outcome",
      title: "Outcome",
      markdown: `Planned tasks completed each week rose by 42%. Unfinished backlog shrank by 55%.

People described the daily timeline as the part that made the tool usable: one place to see what the day actually holds.`,
    },
    {
      id: "learning",
      title: "Learning",
      markdown: `A longer list does not create focus. Putting the task on a clock, and leaving room to stop, is what made the plan survivable.`,
    },
  ],
};
