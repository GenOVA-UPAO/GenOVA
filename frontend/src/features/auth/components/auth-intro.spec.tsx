import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AuthIntro } from "./auth-intro";

describe("AuthIntro", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("muestra el lema y termina sola", () => {
    const onDone = vi.fn();
    render(<AuthIntro onDone={onDone} />);
    expect(screen.getByText(/modelo 5E/)).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(2800);
    });
    expect(onDone).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("se salta con una tecla", () => {
    const onDone = vi.fn();
    const { container } = render(<AuthIntro onDone={onDone} />);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(container.firstElementChild).toHaveClass("genova-intro--leaving");
    // jsdom no emite animationend: termina por el margen de seguridad.
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("se salta con el botón y no avisa dos veces", () => {
    const onDone = vi.fn();
    render(<AuthIntro onDone={onDone} />);
    fireEvent.click(screen.getByRole("button", { name: /presiona una tecla/ }));
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
