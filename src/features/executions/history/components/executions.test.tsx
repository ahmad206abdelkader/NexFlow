import "@/test/setup-dom";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { cleanup, render, screen } from "@testing-library/react";
import {
  ExecutionsEmpty,
  ExecutionsError,
  ExecutionsLoading,
} from "./executions";

afterEach(cleanup);

describe("execution history states", () => {
  it("renders the empty state", () => {
    render(<ExecutionsEmpty />);
    assert.ok(screen.getByText("No items"));
    assert.match(
      screen.getByText(/No executions match/).textContent ?? "",
      /durable execution history/,
    );
  });

  it("renders the loading state", () => {
    render(<ExecutionsLoading />);
    assert.ok(screen.getByText("Loading executions..."));
  });

  it("renders the error state", () => {
    render(<ExecutionsError />);
    assert.ok(screen.getByText("Error loading executions"));
  });
});
