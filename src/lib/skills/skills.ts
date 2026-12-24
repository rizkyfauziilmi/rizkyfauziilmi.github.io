/** One skill row rendered into JSON, YAML, Markdown, and terminal output. */
export type Skill = {
  name: string
}

export type SkillCategoryId = "frontend" | "backend" | "tools"

export type SkillFileLanguage = "json" | "yaml" | "markdown"

/** Virtual skill file group: metadata plus the source skills it serializes. */
export type SkillCategory = {
  id: SkillCategoryId
  title: string
  path: string
  language: SkillFileLanguage
  skills: Skill[]
}

/**
 * Skill showcase data. The Code app, README preview, and terminal commands all
 * derive from this list.
 */
export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: "frontend",
    title: "Frontend",
    path: "skills/frontend.json",
    language: "json",
    skills: [
      { name: "React" },
      { name: "TypeScript" },
      { name: "Tailwind CSS" },
      { name: "Next.js" },
    ],
  },
  {
    id: "backend",
    title: "Backend",
    path: "skills/backend.yaml",
    language: "yaml",
    skills: [
      { name: "Node.js" },
      { name: "PostgreSQL" },
      { name: "Express.js" },
      { name: "NestJS" },
      { name: "tRPC" },
    ],
  },
  {
    id: "tools",
    title: "Tools & Workflow",
    path: "skills/tools.md",
    language: "markdown",
    skills: [
      { name: "Git" },
      { name: "Docker" },
      { name: "Linux" },
      { name: "T3 Code (Agent Orchestration)" },
      { name: "OpenCode (Agent Harness)" },
      { name: "Zed (Code Editor)" },
    ],
  },
]

/** Flattened skill rows with their category id, used by aggregate listings. */
export function getAllSkills() {
  return SKILL_CATEGORIES.flatMap((category) =>
    category.skills.map((skill) => ({
      category: category.id,
      ...skill,
    }))
  )
}
