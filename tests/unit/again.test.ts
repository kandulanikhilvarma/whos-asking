import { expect, test, vi } from "vitest";
import { again } from "../../adapters/again.ts";

test("a download that drops once still arrives", async () => {
  const work = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error("dropped")).mockResolvedValue("model");
  await expect(again(work, [0, 0])).resolves.toBe("model");
  expect(work).toHaveBeenCalledTimes(2);
});

test("a download that never works says why", async () => {
  const work = vi.fn<() => Promise<string>>().mockRejectedValue(new Error("offline"));
  await expect(again(work, [0, 0])).rejects.toThrow("offline");
  expect(work).toHaveBeenCalledTimes(3);
});
