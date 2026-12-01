// @vitest-environment jsdom
import "../setup/dom";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Link, RouterProvider } from "react-router-dom";
import { z } from "zod";
import { Form, FormActions, FormField, FormSection } from "../../src/admin/cms/forms/Form";
import { FormSubmitError, useZodForm } from "../../src/admin/cms/forms/useZodForm";
import { Input } from "../../src/admin/ui/Input";

const schema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  slug: z.string().regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and dashes only"),
});
type V = z.infer<typeof schema>;

function Demo({ onSubmit, defaults = { title: "", slug: "" } }: { onSubmit: (v: V) => unknown; defaults?: V }) {
  const form = useZodForm(schema, defaults);
  return (
    <Form form={form} onSubmit={onSubmit as never}>
      <FormSection title="General">
        <FormField<V> name="title" label="Title" required description="Shown in lists.">
          {(f) => <Input {...f.inputProps} />}
        </FormField>
        <FormField<V> name="slug" label="Slug" required>
          {(f) => <Input {...f.inputProps} />}
        </FormField>
      </FormSection>
      <FormActions />
      <Link to="/elsewhere">leave</Link>
    </Form>
  );
}

function renderInRouter(ui: React.ReactElement) {
  const router = createMemoryRouter(
    [
      { path: "/", element: ui },
      { path: "/elsewhere", element: <p>elsewhere page</p> },
    ],
    { initialEntries: ["/"] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe("form validation", () => {
  it("shows required markers and associates labels, hints and errors for assistive tech", async () => {
    const user = userEvent.setup();
    renderInRouter(<Demo onSubmit={vi.fn()} />);
    const title = screen.getByRole("textbox", { name: /Title/ });
    expect(title).toHaveAttribute("aria-required", "true");
    expect(title).not.toHaveAttribute("aria-invalid");
    expect(title.getAttribute("aria-describedby")).toBeTruthy(); // hint

    await user.type(title, "ab");
    await user.tab();
    const msg = await screen.findByText("Title must be at least 3 characters");
    expect(title).toHaveAttribute("aria-invalid", "true");
    expect(title.getAttribute("aria-describedby")!.split(" ")).toContain(msg.id);
    expect(msg).toHaveAttribute("role", "alert");
  });

  it("does not call onSubmit while invalid, and focuses the first invalid field", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderInRouter(<Demo onSubmit={onSubmit} />);
    await user.type(screen.getByRole("textbox", { name: /Title/ }), "x");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(onSubmit).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByRole("textbox", { name: /Title/ })).toHaveFocus());
    expect(await screen.findAllByRole("alert")).not.toHaveLength(0);
  });

  it("submits typed, trimmed values once everything is valid", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderInRouter(<Demo onSubmit={onSubmit} />);
    await user.type(screen.getByRole("textbox", { name: /Title/ }), "  Hello  ");
    await user.type(screen.getByRole("textbox", { name: /Slug/ }), "hello-world");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual({ title: "Hello", slug: "hello-world" });
  });
});

describe("dirty state and reset", () => {
  it("Save and Reset start disabled and enable only when something changed", async () => {
    const user = userEvent.setup();
    renderInRouter(<Demo onSubmit={vi.fn()} defaults={{ title: "Saved", slug: "saved" }} />);
    const save = screen.getByRole("button", { name: "Save changes" });
    const reset = screen.getByRole("button", { name: "Reset" });
    expect(save).toBeDisabled();
    expect(reset).toBeDisabled();
    expect(screen.queryByText("Unsaved changes")).not.toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: /Title/ }), "!");
    expect(save).toBeEnabled();
    expect(reset).toBeEnabled();
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
  });

  it("Reset restores the last saved values and clears errors and the form banner", async () => {
    const user = userEvent.setup();
    renderInRouter(
      <Demo
        onSubmit={() => {
          throw new FormSubmitError("Could not save", { slug: "Already used" });
        }}
        defaults={{ title: "Saved", slug: "saved" }}
      />,
    );
    await user.type(screen.getByRole("textbox", { name: /Title/ }), "x");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Already used")).toBeInTheDocument();
    expect(screen.getByText("Could not save")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByRole("textbox", { name: /Title/ })).toHaveValue("Saved");
    await waitFor(() => expect(screen.queryByText("Could not save")).not.toBeInTheDocument());
    expect(screen.queryByText("Already used")).not.toBeInTheDocument();
  });

  it("a successful save becomes the new baseline (not dirty any more)", async () => {
    const user = userEvent.setup();
    renderInRouter(<Demo onSubmit={vi.fn()} defaults={{ title: "Old", slug: "old" }} />);
    await user.type(screen.getByRole("textbox", { name: /Title/ }), "er");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled());
    expect(screen.getByRole("textbox", { name: /Title/ })).toHaveValue("Older");
  });
});

describe("server-side errors", () => {
  it("maps field errors onto the fields and shows a form-level message", async () => {
    const user = userEvent.setup();
    renderInRouter(
      <Demo
        onSubmit={() => {
          throw new FormSubmitError("Could not save", { slug: "This slug is already in use" });
        }}
      />,
    );
    await user.type(screen.getByRole("textbox", { name: /Title/ }), "Valid");
    await user.type(screen.getByRole("textbox", { name: /Slug/ }), "taken");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("This slug is already in use")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /Slug/ })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Could not save")).toBeInTheDocument();
  });

  it("surfaces unexpected errors as a form message without losing input", async () => {
    const user = userEvent.setup();
    renderInRouter(
      <Demo
        onSubmit={() => {
          throw new Error("Network down");
        }}
      />,
    );
    await user.type(screen.getByRole("textbox", { name: /Title/ }), "Valid");
    await user.type(screen.getByRole("textbox", { name: /Slug/ }), "ok");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Network down")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /Title/ })).toHaveValue("Valid");
  });
});

describe("submission state", () => {
  it("prevents duplicate submissions and disables fields while saving", async () => {
    const user = userEvent.setup();
    let release!: () => void;
    const onSubmit = vi.fn(() => new Promise<void>((r) => (release = r)));
    renderInRouter(<Demo onSubmit={onSubmit} />);
    await user.type(screen.getByRole("textbox", { name: /Title/ }), "Valid");
    await user.type(screen.getByRole("textbox", { name: /Slug/ }), "ok");

    const save = screen.getByRole("button", { name: "Save changes" });
    await user.click(save);
    await user.click(save); // second click while in flight
    await user.keyboard("{Enter}"); // Enter inside a field also submits the form
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(save).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("textbox", { name: /Title/ })).toBeDisabled();

    release();
    await waitFor(() => expect(screen.getByRole("textbox", { name: /Title/ })).toBeEnabled());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe("unsaved changes guard", () => {
  it("clean form: navigation is not blocked", async () => {
    const user = userEvent.setup();
    renderInRouter(<Demo onSubmit={vi.fn()} />);
    await user.click(screen.getByText("leave"));
    expect(await screen.findByText("elsewhere page")).toBeInTheDocument();
  });

  it("dirty form: asks first; Stay keeps the page and the typed values", async () => {
    const user = userEvent.setup();
    renderInRouter(<Demo onSubmit={vi.fn()} />);
    await user.type(screen.getByRole("textbox", { name: /Title/ }), "draft");
    await user.click(screen.getByText("leave"));

    const dialog = await screen.findByRole("dialog", { name: "Leave without saving?" });
    expect(dialog).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Stay" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.queryByText("elsewhere page")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /Title/ })).toHaveValue("draft");
  });

  it("dirty form: Leave page discards and navigates", async () => {
    const user = userEvent.setup();
    renderInRouter(<Demo onSubmit={vi.fn()} />);
    await user.type(screen.getByRole("textbox", { name: /Title/ }), "draft");
    await user.click(screen.getByText("leave"));
    await user.click(await screen.findByRole("button", { name: "Leave page" }));
    expect(await screen.findByText("elsewhere page")).toBeInTheDocument();
  });

  it("registers a beforeunload handler only while dirty", async () => {
    const user = userEvent.setup();
    renderInRouter(<Demo onSubmit={vi.fn()} />);
    const fire = () => {
      const e = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(fire()).toBe(false);
    await user.type(screen.getByRole("textbox", { name: /Title/ }), "x");
    expect(fire()).toBe(true);
  });
});
