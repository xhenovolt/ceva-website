import { expect, it, vi } from "vitest";
import { findAnything } from "@/lib/admin/find";
import { getHome } from "@/lib/admin/dashboard";

vi.mock("server-only", () => ({}));

it.concurrent("finds pages by name and by the words written on them, and links by role", async () => {
  const [named] = await findAnything("Donate", "EDITOR");
  expect(named).toMatchObject({ title: "Pages" });
  expect(named.rows[0].href).toMatch(/^\/admin\/pages\/[^/]+\/edit$/);
  expect((await findAnything("Donate", "VIEWER"))[0].rows[0].href).not.toContain("/edit");
  expect((await findAnything("Iganga", "VIEWER")).map((group) => group.title)).toContain("Where these words are written");
  expect(await findAnything("%%%", "VIEWER")).toEqual([]);
}, 100_000);

it.concurrent("gives each role only its own part of the home screen", async () => {
  const [viewer, top] = await Promise.all([getHome("VIEWER"), getHome("SUPER_ADMIN")]);
  expect(viewer).toMatchObject({ waiting: 0, todo: [], logs: [], giving: [], weeks: null });
  expect(top.pages.length).toBe(viewer.pages.length);
  expect(top.visits.days).toHaveLength(14);
}, 100_000);
