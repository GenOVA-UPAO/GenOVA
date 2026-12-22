import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BrandMotionProvider } from "@/core/components/brand/brand-motion-provider";

import { AuthIntro } from "./auth-intro";

function renderIntro(onDone: () => void) {
  return render(
    <BrandMotionProvider>
      <AuthIntro onDone={onDone} />
    </BrandMotionProvider>,
  );
}

describe("AuthIntro", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("muestra el lema y termina sola", () => {
    const onDone = vi.fn();
    renderIntro(onDone);
    expect(screen.getByText(/modelo 5E/)).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(onDone).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("se salta con una tecla", () => {
    const onDone = vi.fn();
    renderIntro(onDone);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("se salta con el botón y no avisa dos veces", () => {
    const onDone = vi.fn();
    renderIntro(onDone);
    fireEvent.click(screen.getByRole("button", { name: /presiona una tecla/ }));
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("las fases y el escenario quedan fuera del árbol accesible", () => {
    renderIntro(vi.fn());
    expect(screen.getByText("Enganche").closest("[aria-hidden='true']")).not.toBeNull();
  });
});
