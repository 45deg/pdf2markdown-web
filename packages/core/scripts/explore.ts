import * as mupdf from "mupdf";
import * as fs from "fs/promises";

async function main() {
  const data = await fs.readFile("../../example1.pdf");
  const doc = mupdf.Document.openDocument(new Uint8Array(data), "application/pdf");

  // Check page 3 for images
  const page = doc.loadPage(3);
  const st = page.toStructuredText("preserve-spans,preserve-images");
  const json = JSON.parse(st.asJSON());

  // Check image block
  console.log("Image blocks on page 4:");
  const imageBlocks = json.blocks.filter((b: any) => b.type === "image");
  console.log(JSON.stringify(imageBlocks, null, 2));

  // Check toPixmap method for extracting page region
  console.log("\nPage methods:", Object.getOwnPropertyNames(Object.getPrototypeOf(page)).join(", "));
}

main();
