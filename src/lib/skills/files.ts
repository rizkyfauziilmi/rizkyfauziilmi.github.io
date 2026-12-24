import {
  SKILL_CATEGORIES,
  type Skill,
  type SkillCategory,
  type SkillCategoryId,
  type SkillFileLanguage,
} from "@/lib/skills/skills"

/** Path and format of the aggregate skill file at the workspace root. */
export const SKILLS_AGGREGATE_PATH = "skills.json"

/** Generated read-only virtual file content for the Code editor and terminal. */
export type SkillFile = {
  path: string
  name: string
  language: SkillFileLanguage
  content: string
  categoryId: SkillCategoryId | null
}

function compactSkill(skill: Skill) {
  return {
    name: skill.name,
    level: skill.level,
    years_of_experience: skill.years_of_experience,
  }
}

function getFileName(path: string) {
  return path.split("/").at(-1) ?? path
}

function escapeTableCell(value: string) {
  return value.replaceAll("|", "\\|")
}

/** Serializes one ordered skill list as pretty JSON with a trailing newline. */
export function serializeSkillsJson(skills: Skill[]): string {
  return `${JSON.stringify(skills.map(compactSkill), null, 2)}\n`
}

/** Serializes one ordered skill list as deterministic YAML with a trailing newline. */
export function serializeSkillsYaml(skills: Skill[]): string {
  const lines = ["skills:"]
  for (const skill of skills) {
    lines.push(`  - name: ${JSON.stringify(skill.name)}`)
    lines.push(`    level: ${JSON.stringify(skill.level)}`)
    lines.push(`    years_of_experience: ${skill.years_of_experience}`)
  }
  return `${lines.join("\n")}\n`
}

/** Serializes one category as a Markdown table with a trailing newline. */
export function serializeSkillsMarkdown(category: SkillCategory): string {
  const lines = [
    `# ${category.title}`,
    "",
    "| Skill | Level | Years |",
    "| --- | --- | ---: |",
    ...category.skills.map(
      (skill) =>
        `| ${escapeTableCell(skill.name)} | ${escapeTableCell(skill.level)} | ${skill.years_of_experience} |`
    ),
  ]
  return `${lines.join("\n")}\n`
}

/** Serializes every category into one flat JSON list with trailing newline. */
export function serializeAllSkillsJson(
  categories: SkillCategory[] = SKILL_CATEGORIES
): string {
  const rows = categories.flatMap((category) =>
    category.skills.map((skill) => ({
      category: category.id,
      ...compactSkill(skill),
    }))
  )
  return `${JSON.stringify(rows, null, 2)}\n`
}

/** Chooses the category serializer that matches the declared file language. */
export function serializeSkillCategory(category: SkillCategory): string {
  switch (category.language) {
    case "json":
      return serializeSkillsJson(category.skills)
    case "yaml":
      return serializeSkillsYaml(category.skills)
    case "markdown":
      return serializeSkillsMarkdown(category)
  }
}

/** Builds every virtual skill file: one per category plus `skills.json`. */
export function buildSkillFiles(): SkillFile[] {
  const categoryFiles = SKILL_CATEGORIES.map((category) => ({
    path: category.path,
    name: getFileName(category.path),
    language: category.language,
    content: serializeSkillCategory(category),
    categoryId: category.id,
  }))
  const aggregate: SkillFile = {
    path: SKILLS_AGGREGATE_PATH,
    name: SKILLS_AGGREGATE_PATH,
    language: "json",
    content: serializeAllSkillsJson(),
    categoryId: null,
  }
  return [...categoryFiles, aggregate]
}

/** All generated skill files consumed by the virtual filesystem and editor. */
export const SKILL_FILES: SkillFile[] = buildSkillFiles()

/** Generated skill files keyed by their virtual path. */
export const SKILL_FILE_BY_PATH: Record<string, SkillFile> = Object.fromEntries(
  SKILL_FILES.map((file) => [file.path, file])
)

/** Total number of skill rows across all categories. */
export const SKILL_COUNT = SKILL_CATEGORIES.reduce(
  (total, category) => total + category.skills.length,
  0
)
