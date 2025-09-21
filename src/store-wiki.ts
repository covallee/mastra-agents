import { openai } from "@ai-sdk/openai";
import { MDocument } from "@mastra/rag";
import { embedMany } from "ai";
import { mastra } from "./mastra";

// List of Wikipedia page titles to load
const wikiTitles = [
  "Alegría_(Cirque_du_Soleil)",
  "Cirque_du_Soleil",
  "Cirque_du_Soleil_(company)",
  "Corteo",
  "Kà",
  "Ovo_(Cirque_du_Soleil)",
  "Luzia_(Cirque_du_Soleil)",
  "Drawn_to_Life_(Cirque_du_Soleil)",
  "Mad_Apple",
  "Echo_(Cirque_du_Soleil)",
  "Joyà",
  "O_(Cirque_du_Soleil)",
  "Mystère_(Cirque_du_Soleil)",
  "Love_(Cirque_du_Soleil)",
  "Koozå",
];

// Helper to fetch plain text from Wikipedia API
type WikiPage = { title: string; text: string };
async function fetchWikiPage(title: string): Promise<WikiPage> {
  const url = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext&format=json&origin=*&titles=${encodeURIComponent(
    title
  )}`;
  const resp = await fetch(url);
  const data = await resp.json();
  const page = Object.values(data.query.pages)[0] as any;
  return { title, text: page.extract };
}

async function processWikiPages() {
  // Fetch all pages
  const pages = await Promise.all(wikiTitles.map(fetchWikiPage));

  // Prepare all chunks and metadata
  let allChunks: { text: string; source: string }[] = [];
  for (const page of pages) {
    const doc = MDocument.fromText(page.text);
    const chunks = await doc.chunk({
      strategy: "recursive",
      size: 512,
      overlap: 50,
      separator: "\n",
    });
    allChunks.push(
      ...chunks.map((chunk) => ({
        text: chunk.text,
        source: `wikipedia:${page.title}`,
      }))
    );
  }
  console.log("Total chunks:", allChunks.length);

  // Generate embeddings
  const { embeddings } = await embedMany({
    model: openai.embedding("text-embedding-3-small"),
    values: allChunks.map((c) => c.text),
  });

  // Get the vector store instance
  const vectorStore = mastra.getVector("pgVector");

  // Create an index for Wikipedia chunks
  await vectorStore.createIndex({
    indexName: "wikipedia",
    dimension: 1536,
  });

  // Store embeddings
  await vectorStore.upsert({
    indexName: "wikipedia",
    vectors: embeddings,
    metadata: allChunks.map((c) => ({
      text: c.text,
      source: c.source,
    })),
  });

  console.log("Wikipedia pages loaded into vector store.");
}

processWikiPages();
