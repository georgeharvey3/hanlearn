import { describe, it, expect } from "vitest";
import { planWordBackfill } from "./wordBackfill";

const deleteField = { __deleteField: true };
const now = { __now: true };
const values = { deleteField, now };
const dueDate = { toDate: () => new Date(2026, 2, 5) };
const DIRECTIONS = ["MC", "MP", "PM", "PC", "CM"];

function fullDirections(bank, due) {
  return Object.fromEntries(
    DIRECTIONS.map((direction) => [direction, { bank, dueDate: due }]),
  );
}

describe("planWordBackfill", () => {
  it("converts listId to a one-item listIds and removes listId", () => {
    const update = planWordBackfill(
      {
        listId: "hsk1",
        bank: 1,
        dueDate,
        directions: fullDirections(1, dueDate),
      },
      values,
    );
    expect(update).toEqual({ listIds: ["hsk1"], listId: deleteField });
  });

  it("gives a word with neither field the General list", () => {
    const update = planWordBackfill(
      { directions: fullDirections(1, dueDate) },
      values,
    );
    expect(update).toEqual({ listIds: ["default"], listId: deleteField });
  });

  it("copies bank and dueDate into all five directions of a legacy document", () => {
    const update = planWordBackfill(
      { bank: 3, dueDate, listIds: ["default"] },
      values,
    );
    expect(update).toEqual({ directions: fullDirections(3, dueDate) });
  });

  it("completes a partial map without overwriting the entries it holds", () => {
    const cmDueDate = { toDate: () => new Date(2026, 5, 1) };
    const update = planWordBackfill(
      {
        bank: 2,
        dueDate,
        listIds: ["default"],
        directions: { CM: { bank: 5, dueDate: cmDueDate } },
      },
      values,
    );
    expect(update.directions.CM).toEqual({ bank: 5, dueDate: cmDueDate });
    expect(update.directions.MC).toEqual({ bank: 2, dueDate });
  });

  it("writes both fields in one update when a document lacks both", () => {
    const update = planWordBackfill({ bank: 1, dueDate }, values);
    expect(update.listIds).toEqual(["default"]);
    expect(Object.keys(update.directions)).toHaveLength(5);
  });

  it("gives no update for a complete document", () => {
    expect(
      planWordBackfill(
        {
          bank: 1,
          dueDate,
          listIds: ["list-1", "default"],
          directions: fullDirections(1, dueDate),
        },
        values,
      ),
    ).toBeNull();
  });
});
