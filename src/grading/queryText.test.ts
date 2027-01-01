import { expect, test } from "vitest";
import { catalog, validateLab, type Lab } from "../content";
import { execute } from "../runner/engine";
import {
  checkTest,
  expectation,
  hasInvalidExpected,
  type Assertion,
} from "./roles";

const search = catalog.find((l) => l.id === "premature-search-result")!;

// A synthetic lab: Clear resets the results but leaves the old query.
function staleQueryLab(): Lab {
  const lab = structuredClone(search);
  lab.view.fields.push({ path: "query", label: "Query", format: "text" });
  lab.original = lab.reference.replace('query: "", ', "");
  return validateLab(lab);
}

const actions: Assertion["actions"] = [
  { type: "search", query: "ca", id: 1 },
  { type: "clear" },
];
const signal = new AbortController().signal;

test("an empty query catches a Clear that keeps the old text", async () => {
  const lab = staleQueryLab();
  expect(lab.original).not.toBe(lab.reference);

  const verdict = await checkTest(
    lab,
    { actions, field: "query", value: "" },
    signal,
    execute,
  );
  expect(verdict).toMatchObject({
    passed: true,
    original: "ca",
    reference: "",
    comparison: { expected: "Empty", original: '"ca"', reference: "Empty" },
  });
});

test("any text is a valid expected query, including none", () => {
  const lab = staleQueryLab();
  for (const value of ["", "ca"]) {
    const assertion = { actions, field: "query", value };
    expect(expectation(lab, assertion)).toBe(value);
    expect(hasInvalidExpected(lab, assertion)).toBe(false);
  }
});

test("shipped search lessons do not observe the query", () => {
  expect(search.view.fields.map((f) => f.path)).not.toContain("query");
});
