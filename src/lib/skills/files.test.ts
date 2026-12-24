import { describe, expect, it } from "vitest"

import { SKILL_CATEGORIES } from "@/lib/skills/skills"
import {
  serializeSkillsJson,
  serializeSkillsMarkdown,
  serializeSkillsYaml,
} from "@/lib/skills/files"

describe("skill serializers", () => {
  const frontend = SKILL_CATEGORIES[0]
  const backend = SKILL_CATEGORIES[1]
  const tools = SKILL_CATEGORIES[2]

  it("serializes JSON with only the public skill fields", () => {
    const parsed = JSON.parse(serializeSkillsJson(frontend.skills))

    expect(parsed).toEqual(
      frontend.skills.map((skill) => ({
        name: skill.name,
        level: skill.level,
        years_of_experience: skill.years_of_experience,
      }))
    )
    expect(serializeSkillsJson(frontend.skills).endsWith("\n")).toBe(true)
    expect(serializeSkillsJson(frontend.skills)).toContain(
      '"years_of_experience": 4'
    )
  })

  it("serializes YAML in a stable block-list shape", () => {
    const yaml = serializeSkillsYaml(backend.skills)

    expect(yaml).toBe(
      [
        "skills:",
        '  - name: "Node.js"',
        '    level: "advanced"',
        "    years_of_experience: 4",
        '  - name: "PostgreSQL"',
        '    level: "intermediate"',
        "    years_of_experience: 3",
        '  - name: "REST APIs"',
        '    level: "advanced"',
        "    years_of_experience: 4",
        '  - name: "Prisma"',
        '    level: "intermediate"',
        "    years_of_experience: 2",
        "",
      ].join("\n")
    )
  })

  it("serializes a markdown table with every skill row", () => {
    const markdown = serializeSkillsMarkdown(tools)

    expect(markdown).toContain("# Tools & Workflow")
    expect(markdown).toContain("| Skill | Level | Years |")
    for (const skill of tools.skills) {
      expect(markdown).toContain(
        `| ${skill.name} | ${skill.level} | ${skill.years_of_experience} |`
      )
    }
  })
})
