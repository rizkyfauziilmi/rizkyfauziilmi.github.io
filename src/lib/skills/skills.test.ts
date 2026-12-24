import { getAllSkills, SKILL_CATEGORIES } from "@/lib/skills/skills"

describe("skills catalog", () => {
  it("flattens every category into aggregate skill rows", () => {
    const skills = getAllSkills()

    expect(skills).toHaveLength(
      SKILL_CATEGORIES.reduce(
        (total, category) => total + category.skills.length,
        0
      )
    )
    expect(skills[0]).toEqual({ category: "frontend", name: "React" })
    expect(skills).toContainEqual({
      category: "backend",
      name: "PostgreSQL",
    })
    expect(skills).toContainEqual({
      category: "tools",
      name: "Docker",
    })
  })
})
