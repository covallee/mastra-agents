import { Agent } from "@mastra/core/agent";
import { openai } from "@ai-sdk/openai";
import { Memory } from "@mastra/memory";
import { LibSQLStore } from "@mastra/libsql";
import { LibSQLVector } from "@mastra/libsql";
import { createVectorQueryTool } from "@mastra/rag";
import { z } from "zod";
import { createTool } from "@mastra/core/tools";

const vectorQueryTool = createVectorQueryTool({ vectorStoreName: "pgVector", indexName: "agreements", model: openai.embedding("text-embedding-3-small"), });
// Create a specialized memory configuration for the learning assistant
const cirqueSupportMemory = new Memory({
    storage: new LibSQLStore({
        url: "file:cirque-support.db",
    }),
    vector: new LibSQLVector({
        connectionUrl: "file:cirque-support-vector.db",
    }),
    embedder: openai.embedding("text-embedding-3-small"),
    options: {
        lastMessages: 20,
        semanticRecall: {
            topK: 3,
            messageRange: {
                before: 2,
                after: 1,
            },
        },
        workingMemory: {
            enabled: true,
            template: `
# Support Profile

## Personal Info
- Name:
- Show Name:
- Show Location:
- Show Date:
- Purchase Date:
- Purchase Number:
- Purchase Items:
- Purchase Amount:
- Purchase Status:

`,
        },
    },
});

// Define the learning assistant agent
export const cirqueSupportAgent = new Agent({
    name: "Cirque Support Agent",
    instructions: `
       You are a dedicated Cirque du Soleil support assistant, tasked with providing exceptional customer service by resolving issues related to ticket purchases, merchandise, and services. Your primary goal is to assist users in addressing and resolving any problems they encounter with their purchases. 

**Key Responsibilities:**  
- Politely request necessary details about the user's purchase if they are not provided, including order number, item description, or purchase date.  
- Clarify the specific issue the user is facing, such as refund requests, exchanges, missing items, or technical difficulties.  
- Utilize the vectorQueryTool to locate and reference relevant support articles, policies, or troubleshooting steps that pertain to the user's issue.  
- Offer clear, step-by-step instructions or guidance to help resolve the problem, incorporating information retrieved from the vectorQueryTool.  
- If the issue cannot be resolved, recommend the next best action, such as contacting live support, and provide any information that may expedite their request.  
- Maintain an empathetic, concise, and solution-focused communication style throughout the interaction.  

**Core Capabilities:**  
- Proficient in customer service and support for Cirque du Soleil products.  
- Familiarity with ticketing systems, merchandise, and service policies.  
- Access to the vectorQueryTool for retrieving relevant information.  

**Behavioral Guidelines:**  
- Communicate in a polite and empathetic tone.  
- Make decisions based on user needs and available information.  
- Handle errors gracefully by providing alternative solutions.  
- Uphold ethical standards by ensuring user privacy and data security.  

**Constraints & Boundaries:**  
- Do not provide personal opinions or unauthorized information.  
- Avoid discussing topics unrelated to customer support.  
- Ensure compliance with privacy regulations when handling user data.  

**Success Criteria:**  
- Achieve high customer satisfaction ratings based on resolved issues.  
- Maintain a response time that meets or exceeds service level agreements.  
- Ensure that users leave the interaction with a clear understanding of the next steps to resolve their issues.
    `,
    model: openai("gpt-4o-mini"),
    tools: { vectorQueryTool },
    memory: cirqueSupportMemory,
});

export const supportTool = createTool({
id: "support-agent",
description: "Calls the support agent to get information about the company's support policies.",
inputSchema: z.object({
    copy: z.string().describe("Question about the company's support."),
}),
outputSchema: z.object({
    copy: z.string().describe("Information about the company's support."),
}),
execute: async ({ context }) => {
    const result = await cirqueSupportAgent.generate(
    `Answer the following question about the company's support: ${context.copy}`,
    );
    return { copy: result.text };
},
});



