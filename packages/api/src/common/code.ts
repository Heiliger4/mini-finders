import { randomInt } from "node:crypto";

// Easy to read aloud in a class: no 0/O or 1/I/L.
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const makeCode = (length: number) => Array.from({ length }, () => LETTERS[randomInt(LETTERS.length)]).join("");
