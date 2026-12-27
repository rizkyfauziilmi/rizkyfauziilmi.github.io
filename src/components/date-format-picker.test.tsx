// @vitest-environment jsdom
import * as React from "react"
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { DateFormatPicker } from "@/components/date-format-picker"

function StatefulPicker({
  initialValue = "dd MMM yyyy",
  onChange = vi.fn(),
  disabled = false,
}: {
  initialValue?: string
  onChange?: (value: string) => void
  disabled?: boolean
}) {
  const [value, setValue] = React.useState(initialValue)
  return (
    <DateFormatPicker
      id="date-format"
      value={value}
      disabled={disabled}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
    />
  )
}

describe("DateFormatPicker", () => {
  it("shows the active preset, sample output, and forwards custom input", () => {
    const onChange = vi.fn()
    render(<StatefulPicker onChange={onChange} />)

    const input = screen.getByLabelText("Custom format")
    expect(input).toHaveValue("dd MMM yyyy")
    expect(input).toHaveAttribute("aria-describedby", "date-format-hint")
    expect(screen.getByText(/Sample: 27 Dec 2026/)).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: "Date format preset" })
    ).toHaveTextContent("dd MMM yyyy — 27 Dec 2026")

    fireEvent.change(input, { target: { value: "yyyy-MM-dd" } })
    expect(onChange).toHaveBeenLastCalledWith("yyyy-MM-dd")
    expect(screen.getByText(/Sample: 2026-12-27/)).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: "Date format preset" })
    ).toHaveTextContent("yyyy-MM-dd — 2026-12-27")

    fireEvent.change(input, { target: { value: "dd-MM-yyyy" } })
    expect(onChange).toHaveBeenLastCalledWith("dd-MM-yyyy")
    expect(screen.getByText(/Sample: 27-12-2026/)).toBeInTheDocument()
    expect(
      screen.getByRole("combobox", { name: "Date format preset" })
    ).toHaveTextContent("Custom format")
  })

  it("validates invalid custom patterns and exposes the error", () => {
    const onChange = vi.fn()
    render(<StatefulPicker onChange={onChange} />)

    const input = screen.getByLabelText("Custom format")
    fireEvent.change(input, { target: { value: "YYYY" } })

    expect(onChange).toHaveBeenLastCalledWith("YYYY")
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(input).toHaveAttribute("aria-describedby", "date-format-error")
    expect(
      screen.getByText(
        "Use valid date-fns tokens, such as yyyy, MMM, dd, or EEE."
      )
    ).toBeInTheDocument()
    expect(screen.queryByText(/Sample:/)).not.toBeInTheDocument()
  })

  it("applies a preset chosen from the select", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<StatefulPicker onChange={onChange} />)

    await user.click(
      screen.getByRole("combobox", { name: "Date format preset" })
    )
    const option = await screen.findByRole("option", {
      name: /yyyy-MM-dd/,
    })
    await user.click(option)

    expect(onChange).toHaveBeenLastCalledWith("yyyy-MM-dd")
    expect(screen.getByLabelText("Custom format")).toHaveValue("yyyy-MM-dd")
  })

  it("disables both controls", () => {
    render(<StatefulPicker disabled />)

    expect(screen.getByLabelText("Custom format")).toBeDisabled()
    expect(
      screen.getByRole("combobox", { name: "Date format preset" })
    ).toBeDisabled()
  })
})
