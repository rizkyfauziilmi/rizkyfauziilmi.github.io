import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Project } from "../../data";
import { ProjectDetail } from "./project-detail";
import { ProjectsList } from "./projects-list";

const project: Project = {
  id: "demo",
  title: "Demo Project",
  description: "A sample description.",
  tech: ["React"],
  year: 2026,
  image: "demo.png",
  url: "https://example.com",
};

const renderDetail = (item: Project, onBack = vi.fn()) =>
  render(<ProjectDetail project={item} onBack={onBack} />);

describe("ProjectsList", () => {
  it("marks the selected project, forwards clicks, and exits", () => {
    const onSelect = vi.fn();
    const onExit = vi.fn();
    render(
      <ProjectsList
        projects={[project]}
        selectedIndex={0}
        onSelect={onSelect}
        onExit={onExit}
      />,
    );

    const option = screen.getByRole("option", { name: /Demo Project/ });
    expect(option.getAttribute("aria-selected")).toBe("true");

    fireEvent.click(option);
    expect(onSelect).toHaveBeenCalledWith(0, project.id);

    fireEvent.click(screen.getByRole("button", { name: /back to terminal/i }));
    expect(onExit).toHaveBeenCalledOnce();
  });

  it("scrolls the selected project into view when the cursor moves", () => {
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView");
    const projects = [
      project,
      { ...project, id: "demo-2", title: "Second Project" },
    ];
    const onSelect = vi.fn();
    const onExit = vi.fn();
    const view = render(
      <ProjectsList
        projects={projects}
        selectedIndex={0}
        onSelect={onSelect}
        onExit={onExit}
      />,
    );
    scrollIntoView.mockClear();

    view.rerender(
      <ProjectsList
        projects={projects}
        selectedIndex={1}
        onSelect={onSelect}
        onExit={onExit}
      />,
    );

    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
    expect(
      screen
        .getByRole("option", { name: /Second Project/ })
        .getAttribute("data-selected"),
    ).toBe("true");
  });
});

describe("ProjectDetail", () => {
  it("renders project data and navigates its repository action", () => {
    const onBack = vi.fn();
    renderDetail(project, onBack);

    expect(screen.getByRole("heading", { name: "Demo Project" })).toBeTruthy();
    expect(screen.getByText("A sample description.")).toBeTruthy();
    expect(screen.getByText("React")).toBeTruthy();
    const openRepository = screen.getByRole("button", {
      name: /view on GitHub/i,
    });
    expect(openRepository.querySelector("svg")).toBeTruthy();

    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    fireEvent.click(openRepository);
    expect(open).toHaveBeenCalledWith(project.url, "_blank", "noreferrer");
    open.mockRestore();

    fireEvent.click(screen.getByRole("button", { name: /back to list/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("shows a download button that opens the download URL", () => {
    const downloadUrl =
      "https://github.com/rizkyfauziilmi/nida/releases/latest";
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    renderDetail({ ...project, downloadUrl });

    const downloadButton = screen.getByRole("button", {
      name: /download Nida/i,
    });
    expect(downloadButton.querySelector("svg")).toBeTruthy();
    fireEvent.click(downloadButton);
    expect(open).toHaveBeenCalledWith(downloadUrl, "_blank", "noreferrer");
    open.mockRestore();
  });

  it("omits actions when the project has no URL", () => {
    renderDetail({ ...project, url: undefined });

    expect(
      screen.queryByRole("button", { name: /view on GitHub/i }),
    ).toBeNull();
  });
});
