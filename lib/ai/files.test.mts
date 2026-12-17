import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanFiles } from "./files.ts";

const host = "https://res.cloudinary.com/demo/image/upload";
const img = (n: number) => ({ url: `${host}/v1/menu${n}.heic`, kind: "image" });

test("only our own Cloudinary account is accepted", () => {
  assert.equal(cleanFiles([{ url: "https://evil.example/upload/x.jpg", kind: "image" }], "demo"), null);
  assert.equal(cleanFiles([{ url: "https://res.cloudinary.com/other/image/upload/x.jpg", kind: "image" }], "demo"), null);
});

test("up to 10 images, or exactly one PDF on its own", () => {
  assert.equal(cleanFiles(Array.from({ length: 11 }, (_, i) => img(i)), "demo"), null);
  assert.equal(cleanFiles([{ url: `${host}/v1/menu.pdf`, kind: "pdf" }, img(1)], "demo"), null);
  assert.equal(cleanFiles([], "demo"), null);
  assert.equal(cleanFiles("nope", "demo"), null);
});

test("images are fetched as resized JPGs; a PDF goes through as it is", () => {
  assert.deepEqual(cleanFiles([img(1)], "demo"), [{ url: `${host}/f_jpg,w_2000,c_limit/v1/menu1.heic`, kind: "image" }]);
  assert.deepEqual(cleanFiles([{ url: `${host}/v1/menu.pdf`, kind: "pdf" }], "demo"), [{ url: `${host}/v1/menu.pdf`, kind: "pdf" }]);
});
