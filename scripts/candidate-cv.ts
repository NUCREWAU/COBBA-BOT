import { candidateCvHref, cvFileName } from "../src/lib/hire/cv";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

assert(cvFileName({ first_name: "Jordan", last_initial: "M" }) === "Jordan-M-CV.pdf", "CV file name should stay first name and last initial");
assert(candidateCvHref("abc") === "/api/portal/hire/cv?candidate=abc", "View CV should open the portal CV route");
assert(candidateCvHref("abc", true).includes("download=1"), "Download CV should request a download");

console.log("candidate cv ok");
