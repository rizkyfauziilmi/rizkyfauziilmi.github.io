/** Proficiency levels shared by the virtual skill files and terminal listing. */
export const SKILL_LEVELS = [
  "beginner",
  "intermediate",
  "advanced",
  "expert",
] as const

export type SkillLevel = (typeof SKILL_LEVELS)[number]

/** One skill row rendered into JSON, YAML, Markdown, and terminal output. */
export type Skill = {
  name: string
  level: SkillLevel
  years_of_experience: number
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
 * Placeholder skill showcase data. Replace with real values; the Code app,
 * README preview, and terminal commands all derive from this list.
 */
export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: "frontend",
    title: "Frontend",
    path: "skills/frontend.json",
    language: "json",
    skills: [
      { name: "React", level: "advanced", years_of_experience: 4 },
      { name: "TypeScript", level: "advanced", years_of_experience: 4 },
      { name: "Tailwind CSS", level: "advanced", years_of_experience: 3 },
      { name: "Next.js", level: "intermediate", years_of_experience: 2 },
      { name: "Vite", level: "intermediate", years_of_experience: 2 },
    ],
  },
  {
    id: "backend",
    title: "Backend",
    path: "skills/backend.yaml",
    language: "yaml",
    skills: [
      { name: "Node.js", level: "advanced", years_of_experience: 4 },
      { name: "PostgreSQL", level: "intermediate", years_of_experience: 3 },
      { name: "REST APIs", level: "advanced", years_of_experience: 4 },
      { name: "Prisma", level: "intermediate", years_of_experience: 2 },
    ],
  },
  {
    id: "tools",
    title: "Tools & Workflow",
    path: "skills/tools.md",
    language: "markdown",
    skills: [
      { name: "Git", level: "advanced", years_of_experience: 4 },
      { name: "Docker", level: "intermediate", years_of_experience: 3 },
      { name: "Linux", level: "intermediate", years_of_experience: 3 },
      { name: "Figma", level: "intermediate", years_of_experience: 2 },
      { name: "Vitest", level: "intermediate", years_of_experience: 2 },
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
