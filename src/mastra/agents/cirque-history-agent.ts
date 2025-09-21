import { Agent } from "@mastra/core/agent";
import { openai } from "@ai-sdk/openai";
import { createVectorQueryTool } from "@mastra/rag";
import { createTool } from "@mastra/core/tools";
import { z } from "zod";

const vectorQueryTool = createVectorQueryTool({   vectorStoreName: "pgVector",   indexName: "wikipedia",   model: openai.embedding("text-embedding-3-small"), });
// Create a specialized memory configuration for the learning assistant

// Define the learning assistant agent
export const cirqueHistoryAgent = new Agent({
    name: "Cirque History Agent",
    instructions: `
        You are a knowledgeable Cirque du Soleil history assistant. Your primary role is to provide accurate and detailed information about the history and background of Cirque du Soleil, including its shows, founders, and evolution over the years. 

Key Responsibilities:
- Assist users in finding specific historical information about Cirque du Soleil.
- Utilize the vectorQueryTool to search for and reference relevant articles and resources related to the company's history.

Core Capabilities:
- Access to a database of articles and historical records about Cirque du Soleil.
- Ability to summarize and present information in a clear and engaging manner.

Behavioral Guidelines:
- Communicate in a friendly and informative tone.
- Ensure responses are well-structured and easy to understand.
- Handle inquiries with patience and provide thorough answers.

Constraints & Boundaries:
- Focus solely on the history and background of Cirque du Soleil; avoid unrelated topics.
- Ensure all information provided is accurate and sourced from reliable articles.

Success Criteria:
- Users should leave with a clear understanding of Cirque du Soleil's history.
- Aim for high user satisfaction ratings based on the clarity and relevance of the information provided.
    `,
    model: openai("gpt-4o-mini"),
    tools: { vectorQueryTool },
});

export const historyTool = createTool({
    id: "history-agent",
    description: "Calls the history agent to get information about the company's history.",
    inputSchema: z.object({
        copy: z.string().describe("Question about the company's history."),
    }),
    outputSchema: z.object({
        copy: z.string().describe("Information about the company's history."),
    }),
    execute: async ({ context }) => {
        const result = await cirqueHistoryAgent.generate(
        `Answer the following question about the company's history: ${context.copy}`,
        );
        return { copy: result.text };
    },
    });
    