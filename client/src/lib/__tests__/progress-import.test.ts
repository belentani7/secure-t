import { describe, expect, it } from "vitest";
import { campusItems, mergeProgress, parseImportedProgress, MAX_PROGRESS_IMPORT_BYTES } from "../progress";

const programs = [{ slug: "defense", items: campusItems(2) }];
describe("safe campus progress import", () => {
  it("adds only real completed curriculum items without replacing local progress", () => {
    const incoming = parseImportedProgress('{"defense/semana-02":true,"defense/quiz":false}', programs);
    expect(mergeProgress({"defense/semana-01":true}, incoming)).toEqual({"defense/semana-01":true,"defense/semana-02":true});
  });
  it("rejects malformed, non-object, unknown and malicious identifiers", () => {
    for (const raw of ["{", "null", "[]", '{"unknown":true}', '{"__proto__":true}', '{"defense/semana-01":"true"}']) {
      expect(() => parseImportedProgress(raw, programs)).toThrow();
    }
  });
  it("accepts legacy HTML exports without importing the device token", () => {
    expect(parseImportedProgress('{"version":1,"token":"anon-example","estado":{"defense/quiz":true}}', programs)).toEqual({"defense/quiz":true});
    for (const raw of ['{"version":2,"estado":{}}', '{"version":1,"estado":null}', '{"version":1,"estado":{},"unknown":true}']) {
      expect(() => parseImportedProgress(raw, programs)).toThrow();
    }
  });
  it("empty backups are non-destructive", () => {
    expect(mergeProgress({"defense/semana-01":true}, parseImportedProgress("{}", programs))).toEqual({"defense/semana-01":true});
  });
  it("rejects oversized UTF-8 data", () => {
    expect(() => parseImportedProgress(" ".repeat(MAX_PROGRESS_IMPORT_BYTES + 1), programs)).toThrow();
  });
});
