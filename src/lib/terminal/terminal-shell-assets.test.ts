vi.mock("@/lib/filesystem/assets", () => ({
  STATIC_ASSET_FILES: [
    {
      path: "/home/rizkyfauziilmi/Documents/cv.pdf",
      publicPath: "files/cv.pdf",
      mime: "application/pdf",
      size: 2048,
    },
    {
      path: "/home/rizkyfauziilmi/Documents/photo.png",
      publicPath: "files/photo.png",
      mime: "image/png",
      size: 512,
    },
  ],
}))

function stripAnsi(value: string) {
  let output = ""
  for (let index = 0; index < value.length; index++) {
    if (value[index] === "\x1b" && value[index + 1] === "[") {
      const end = value.indexOf("m", index + 2)
      if (end !== -1) {
        index = end
        continue
      }
    }
    output += value[index]
  }
  return output
}

describe("terminal shell with static assets", () => {
  it("lists Documents and refuses to cat binary assets", async () => {
    const { createInitialShellState, handleTerminalInput } =
      await import("@/lib/terminal/terminal-shell")
    const context = {
      now: new Date("2026-12-23T12:34:56.000Z"),
      username: "rizkyfauziilmi",
      theme: "dark" as const,
    }
    const run = (
      state: ReturnType<typeof createInitialShellState>,
      line: string
    ) => handleTerminalInput(state, `${line}\r`, context)

    let result = run(createInitialShellState(), "ls ~/Documents")
    expect(result.output).toContain("cv.pdf")
    expect(result.output).toContain("photo.png")

    result = run(result.state, "cat ~/Documents/cv.pdf")
    expect(stripAnsi(result.output)).toContain(
      "cat: ~/Documents/cv.pdf: cannot display pdf file (application/pdf)"
    )

    result = run(result.state, "cat ~/Documents/photo.png")
    expect(stripAnsi(result.output)).toContain(
      "cat: ~/Documents/photo.png: cannot display binary file (image/png)"
    )
  })
})
