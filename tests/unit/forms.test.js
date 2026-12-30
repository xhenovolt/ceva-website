import { describe, expect, it } from "vitest";
import { TRAP } from "@/lib/forms/kinds";
import { formSchema, looksLikeSpam, readAnswers, STARTERS, toCsv } from "@/lib/forms/rules";

const send = (entries) => { const d = new FormData(); entries.forEach(([k, v]) => d.append(k, v)); return d; };
const q = (id, kind, more) => ({ id, kind, label: id, help: "", required: false, options: [], ...more });

describe("form settings", () => {
  it("accepts every starting point except the blank one, which has no reason yet", () => {
    for (const [key, form] of Object.entries(STARTERS)) expect(formSchema.safeParse(form).success, key).toBe(key !== "blank");
  });
  it("needs two different choices, and unique questions", () => {
    const check = (fields) => formSchema.safeParse({ ...STARTERS.contact, fields }).error?.issues[0].message;
    expect(check([q("a", "choice", { options: ["One"] })])).toMatch(/at least two/);
    expect(check([q("a", "choice", { options: ["One", "One"] })])).toMatch(/same choice twice/);
    expect(check([q("a", "email"), q("a", "phone")])).toMatch(/share an id/);
    expect(check([])).toMatch(/at least one question/);
  });
});

describe("answers", () => {
  const read = (field, ...values) => readAnswers([field], send(values.map((v) => [field.id, v])));
  it("keeps the question with each answer, and ignores anything not asked", () => {
    const { answers } = readAnswers([q("name", "shortText"), q("work", "several", { options: ["A", "B"] })], send([["name", " Ann "], ["work", "B"], ["work", "Z"], ["role", "admin"]]));
    expect(answers).toEqual([{ id: "name", kind: "shortText", label: "name", value: "Ann" }, { id: "work", kind: "several", label: "work", value: ["B"] }]);
  });
  it("refuses missing, wrong and oversized answers", () => {
    expect(read(q("a", "shortText", { required: true }), "  ").problem.field).toBe("a");
    expect(read(q("a", "tick", { required: true })).problem.message).toMatch(/tick/);
    expect(read(q("a", "email"), "nobody").problem).toBeTruthy();
    expect(read(q("a", "phone"), "call me").problem).toBeTruthy();
    expect(read(q("a", "date"), "2026-02-31").problem).toBeTruthy();
    expect(read(q("a", "choice", { options: ["A", "B"] }), "C").problem).toBeTruthy();
    expect(read(q("a", "shortText"), "x".repeat(201)).problem.message).toMatch(/200/);
    expect(read(q("a", "shortText")).problem.message).toMatch(/fill in the form/);
  });
  it("accepts Ugandan phone numbers", () => {
    for (const number of ["+256 700 000000", "0700000000"]) expect(read(q("a", "phone"), number).answers).toHaveLength(1);
  });
});

it("sets likely spam apart, but not a normal message", () => {
  const spam = (entries, value = "Hello") => looksLikeSpam(send(entries), [{ value }]);
  expect(spam([["took", "9000"]])).toBe(false);
  expect(spam([])).toBe(false);
  expect(spam([[TRAP, "x"]])).toBe(true);
  expect(spam([["took", "300"]])).toBe(true);
  expect(spam([], "http://a http://b http://c http://d")).toBe(true);
});

it("writes a spreadsheet that cannot run formulas", () => {
  const csv = toCsv([{ createdAt: 0, form: { name: "F" }, data: { answers: [{ label: "Q", value: '=HYPERLINK("x")' }, { label: "P", value: "+256 700 000000" }, { label: "W", value: ["A", "B"] }] } }], () => "now");
  expect(csv).toBe('\uFEFF"Received","Form","Q","P","W"\r\n"now","F","\'=HYPERLINK(""x"")","+256 700 000000","A; B"\r\n');
});
