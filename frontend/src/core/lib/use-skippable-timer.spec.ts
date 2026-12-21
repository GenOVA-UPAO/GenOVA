import { act, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSkippableTimer } from "./use-skippable-timer";

describe("useSkippableTimer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("avisa al cumplirse el tiempo", () => {
    const onDone = vi.fn();
    renderHook(() => useSkippableTimer(1000, onDone));
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(onDone).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("se adelanta con una tecla o un toque y avisa una sola vez", () => {
    const onDone = vi.fn();
    renderHook(() => useSkippableTimer(1000, onDone));
    fireEvent.pointerDown(window);
    fireEvent.keyDown(window, { key: "Escape" });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("deja de escuchar al desmontarse", () => {
    const onDone = vi.fn();
    const { unmount } = renderHook(() => useSkippableTimer(1000, onDone));
    unmount();
    fireEvent.keyDown(window, { key: "Enter" });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(onDone).not.toHaveBeenCalled();
  });

  it("devuelve una función para terminar a mano", () => {
    const onDone = vi.fn();
    const { result } = renderHook(() => useSkippableTimer(1000, onDone));
    act(() => {
      result.current();
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
