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
      }))
    )
    expect(serializeSkillsJson(frontend.skills).endsWith("\n")).toBe(true)
    expect(serializeSkillsJson(frontend.skills)).toContain('"name": "React"')
  })

  it("serializes YAML in a stable block-list shape", () => {
    const yaml = serializeSkillsYaml(backend.skills)

    expect(yaml).toBe(
      [
        "skills:",
        '  - name: "Node.js"',
        '  - name: "PostgreSQL"',
        '  - name: "Express.js"',
        '  - name: "NestJS"',
        '  - name: "tRPC"',
        "",
      ].join("\n")
    )
  })

  it("serializes a markdown table with every skill row", () => {
    const markdown = serializeSkillsMarkdown(tools)

    expect(markdown).toContain("# Tools & Workflow")
    expect(markdown).toContain("| Skill |")
    for (const skill of tools.skills) {
      expect(markdown).toContain(`| ${skill.name} |`)
    }
  })
})
