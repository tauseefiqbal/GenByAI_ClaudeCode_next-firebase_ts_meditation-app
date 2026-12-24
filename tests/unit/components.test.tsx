// @vitest-environment jsdom
import "../setup";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const sendContactMessage = vi.hoisted(() => vi.fn());
vi.mock("@/actions/contact", () => ({ sendContactMessage }));
vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ status: "signed-out", user: null }),
}));

import { ContactForm } from "@/components/layout/contact-form";
import { BreathingExercise } from "@/components/breathing/breathing-exercise";
import { ConfirmDialog } from "@/components/ui/overlays";

describe("contact form", () => {
  it("shows errors next to their fields and doesn't submit", async () => {
    render(<ContactForm />);
    await userEvent.click(screen.getByRole("button", { name: "Send message" }));
    const email = screen.getByLabelText("Email");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription("Enter a valid email address.");
    expect(sendContactMessage).not.toHaveBeenCalled();
  });
  it("confirms once sent", async () => {
    sendContactMessage.mockResolvedValue({ ok: true });
    render(<ContactForm />);
    await userEvent.type(screen.getByLabelText("Name"), "Sam");
    await userEvent.type(screen.getByLabelText("Email"), "sam@example.com");
    await userEvent.type(screen.getByLabelText("Subject"), "Hello");
    await userEvent.type(screen.getByLabelText("Message"), "I like the rain sounds.");
    await userEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("status")).toHaveTextContent("we've got your message");
  });
});

describe("breathing exercise", () => {
  it("starts, pauses, resumes and resets", async () => {
    render(<BreathingExercise />);
    expect(screen.getByTestId("phase")).toHaveTextContent("Ready");
    await userEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(screen.getByTestId("phase")).toHaveTextContent("Breathe in");
    expect(screen.getByRole("radio", { name: "4-7-8 Breathing" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Pause" }));
    await userEvent.click(screen.getByRole("button", { name: "Resume" }));
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByTestId("phase")).toHaveTextContent("Ready");
  });
});

describe("confirmation dialog", () => {
  it("only acts after confirming", async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        trigger={<button>Delete</button>}
        title="Sure?"
        description="Gone for good."
        confirmLabel="Yes, delete"
        onConfirm={onConfirm}
      />,
    );
    await userEvent.click(screen.getByText("Delete"));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onConfirm).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText("Delete"));
    await userEvent.click(screen.getByRole("button", { name: "Yes, delete" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
