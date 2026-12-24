// @vitest-environment jsdom
import { isEditableTarget } from "@/lib/common/dom"

describe("isEditableTarget", () => {
  it("returns false for non-element targets and plain elements", () => {
    expect(isEditableTarget(null)).toBe(false)
    expect(isEditableTarget(document)).toBe(false)
    expect(isEditableTarget(document.createElement("div"))).toBe(false)
  })

  it("returns true for form controls and contenteditable targets", () => {
    expect(isEditableTarget(document.createElement("input"))).toBe(true)
    expect(isEditableTarget(document.createElement("textarea"))).toBe(true)
    expect(isEditableTarget(document.createElement("select"))).toBe(true)

    const editable = document.createElement("div")
    Object.defineProperty(editable, "isContentEditable", { value: true })
    expect(isEditableTarget(editable)).toBe(true)

    const editor = document.createElement("div")
    editor.setAttribute("contenteditable", "true")
    const child = document.createElement("span")
    editor.appendChild(child)
    expect(isEditableTarget(child)).toBe(true)
  })
})
