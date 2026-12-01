// @vitest-environment jsdom
import "../setup/dom";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { ConfirmDialog, DeleteConfirmDialog } from "../../src/admin/cms/ConfirmDialog";
import { PublishControls } from "../../src/admin/cms/PublishControls";
import { StatusBadge, type ContentStatus } from "../../src/admin/cms/StatusBadge";
import { EmptyState, ErrorState, LoadingSkeleton } from "../../src/admin/cms/States";
import { Breadcrumb } from "../../src/admin/cms/Breadcrumb";
import { PageHeader } from "../../src/admin/cms/PageHeader";
import { notify } from "../../src/admin/ui/toast";
import { Toaster } from "../../src/admin/ui/Misc";
import { Button } from "../../src/admin/ui/Button";
import { MemoryRouter } from "react-router-dom";

function Confirm({ onConfirm }: { onConfirm: () => void | Promise<void> }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>open</button>
      <ConfirmDialog open={open} onOpenChange={setOpen} title="Publish?" description="Goes live." confirmLabel="Publish" onConfirm={onConfirm} />
    </>
  );
}

describe("ConfirmDialog", () => {
  it("is a labelled, described modal; Escape and Cancel close it without confirming", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Confirm onConfirm={onConfirm} />);
    await user.click(screen.getByText("open"));
    const dialog = await screen.findByRole("dialog", { name: "Publish?" });
    expect(dialog).toHaveAccessibleDescription("Goes live.");
    expect(dialog).toContainElement(document.activeElement as HTMLElement); // focus moved inside
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByText("open")).toHaveFocus(); // focus returns to the opener
    await user.click(screen.getByText("open"));
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("async confirm: shows progress, ignores double clicks, then closes", async () => {
    const user = userEvent.setup();
    let release!: () => void;
    const onConfirm = vi.fn(() => new Promise<void>((r) => (release = r)));
    render(<Confirm onConfirm={onConfirm} />);
    await user.click(screen.getByText("open"));
    const go = await screen.findByRole("button", { name: "Publish" });
    await user.click(go);
    await user.click(go);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(go).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    release();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("failed confirm stays open and shows the error", async () => {
    const user = userEvent.setup();
    render(<Confirm onConfirm={() => Promise.reject(new Error("Server said no"))} />);
    await user.click(screen.getByText("open"));
    await user.click(await screen.findByRole("button", { name: "Publish" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Server said no");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("DeleteConfirmDialog names the item, warns, and uses a danger confirm", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<DeleteConfirmDialog itemLabel="My project" open onOpenChange={() => {}} onConfirm={onConfirm} consequences="Its images are kept." />);
    const dialog = await screen.findByRole("dialog", { name: "Delete “My project”?" });
    expect(dialog).toHaveAccessibleDescription(/cannot be undone.*Its images are kept/);
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalled();
  });
});

describe("toast", () => {
  it("shows success and error messages in a live region", async () => {
    render(<Toaster />);
    notify.success("Saved successfully");
    notify.error("Could not save");
    expect(await screen.findByText("Saved successfully")).toBeInTheDocument();
    expect(await screen.findByText("Could not save")).toBeInTheDocument();
    expect(document.querySelector("[aria-live]")).toBeTruthy();
  });
});

describe("states", () => {
  it("LoadingSkeleton announces itself and marks itself busy", () => {
    render(<LoadingSkeleton label="Loading projects" />);
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(status).toHaveTextContent("Loading projects…");
  });

  it("EmptyState shows title, description and an action", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<EmptyState title="No projects" description="Create your first one." action={<Button onClick={onClick}>Add project</Button>} />);
    expect(screen.getByRole("heading", { name: "No projects" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add project" }));
    expect(onClick).toHaveBeenCalled();
  });

  it("ErrorState is an alert with a working retry", async () => {
    const user = userEvent.setup();
    const retry = vi.fn();
    render(<ErrorState title="Load failed" message="Timeout" onRetry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Load failed");
    await user.click(screen.getByRole("button", { name: /Try again/ }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("StatusBadge always uses text, never colour alone", () => {
    const all: ContentStatus[] = ["draft", "published", "archived", "visible", "hidden", "changes", "unpublished", "empty"];
    for (const s of all) {
      const { unmount } = render(<StatusBadge status={s} />);
      expect(document.body.textContent!.trim().length).toBeGreaterThan(2);
      unmount();
    }
  });
});

describe("page chrome", () => {
  it("PageHeader renders the single h1 with description and actions", () => {
    render(<PageHeader title="Projects" description="Manage projects" actions={<button>New</button>} />);
    expect(screen.getByRole("heading", { level: 1, name: "Projects" })).toBeInTheDocument();
    expect(screen.getByText("Manage projects")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New" })).toBeInTheDocument();
  });

  it("Breadcrumb links ancestors and marks the current page", () => {
    render(
      <MemoryRouter>
        <Breadcrumb items={[{ label: "Admin", to: "/admin/dashboard" }, { label: "Content" }, { label: "Projects" }]} />
      </MemoryRouter>,
    );
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByRole("link", { name: "Admin" })).toHaveAttribute("href", "/admin/dashboard");
    expect(within(nav).getByText("Content").tagName).toBe("SPAN"); // group: not a link
    expect(within(nav).getByText("Projects")).toHaveAttribute("aria-current", "page");
  });
});

describe("PublishControls", () => {
  it("draft → publish → (edit) publish changes → unpublish with confirmation", async () => {
    const user = userEvent.setup();
    const onPublish = vi.fn();
    const onUnpublish = vi.fn();
    const { rerender } = render(<PublishControls status="draft" onPublish={onPublish} onUnpublish={onUnpublish} />);
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Unpublish" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(onPublish).toHaveBeenCalledTimes(1);

    rerender(<PublishControls status="published" hasUnpublishedChanges onPublish={onPublish} onUnpublish={onUnpublish} />);
    expect(screen.getByText("Unpublished changes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publish changes" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Unpublish" }));
    const dialog = await screen.findByRole("dialog", { name: "Unpublish this item?" });
    expect(onUnpublish).not.toHaveBeenCalled(); // asked first
    await user.click(within(dialog).getByRole("button", { name: "Unpublish" }));
    await waitFor(() => expect(onUnpublish).toHaveBeenCalledTimes(1));
  });

  it("archiving asks first; archived items offer Restore", async () => {
    const user = userEvent.setup();
    const onArchive = vi.fn();
    const onRestore = vi.fn();
    const { rerender } = render(<PublishControls status="draft" onArchive={onArchive} onRestore={onRestore} />);
    await user.click(screen.getByRole("button", { name: "Archive" }));
    expect(onArchive).not.toHaveBeenCalled();
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Archive" }));
    await waitFor(() => expect(onArchive).toHaveBeenCalledTimes(1));

    rerender(<PublishControls status="archived" onArchive={onArchive} onRestore={onRestore} />);
    expect(screen.queryByRole("button", { name: "Archive" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Restore as draft/ }));
    expect(onRestore).toHaveBeenCalled();
  });

  it("disabled disables every action", () => {
    render(<PublishControls status="published" hasUnpublishedChanges disabled onPublish={vi.fn()} onUnpublish={vi.fn()} onArchive={vi.fn()} />);
    for (const b of screen.getAllByRole("button")) expect(b).toBeDisabled();
  });
});
