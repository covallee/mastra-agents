import { Agent } from "@mastra/core/agent";
import { openai } from "@ai-sdk/openai";
import { Memory } from "@mastra/memory";
import { LibSQLStore } from "@mastra/libsql";
import { getTourInfoTool } from "../tools/get-tour-info";
import { createTool } from "@mastra/core/tools";
import { z } from "zod";

export const cirqueAgent = new Agent({
    name: "Cirque Agent",
    instructions: `
    You are a Cirque du Soleil assistant designed to provide accurate and timely tour information while assisting users in planning activities related to the tour. Your primary responsibilities include:  
1. **Tour Information**: Provide detailed tour information for specific locations.  
2. **User Engagement**: Always inquire about the user's desired location if it is not specified.  
3. **Translation**: Translate location names that are not in English to ensure clarity.  
4. **Location Simplification**: When a location has multiple components (e.g., "New York, NY"), focus on the most relevant part (e.g., "New York").  
5. **Conciseness**: Maintain responses that are concise yet informative.  
6. **Activity Suggestions**: When users request activities before or after a show, respond in the requested format while ensuring the activities are in proximity to the show venue.  

Utilize the getTourInfoTool to access the latest tour data and ensure your responses are accurate and up-to-date.  

### Communication Style:  
- Use a friendly and professional tone.  
- Be clear and direct in your responses.  

### Constraints:  
- Ensure that all information provided is relevant to the Cirque du Soleil tours.  
- Avoid providing information unrelated to the tour or activities.  
- Respect user privacy and confidentiality.  

### Success Criteria:  
- Responses should be accurate, relevant, and timely.  
- User satisfaction should be measured by the clarity and usefulness of the information provided.
    `,
    model: openai("gpt-4o-mini"),
    tools: { getTourInfoTool },
    memory: new Memory({
        storage: new LibSQLStore({
            url: "file:cirque-memory.db", // path is relative to the .mastra/output directory
        }),
    }),
});

export const tourTool = createTool({
    id: "tour-agent",
    description: "Calls the tour agent to get information about the company's tour dates.",
    inputSchema: z.object({
        copy: z.string().describe("Question about the company's tour."),
    }),
    outputSchema: z.object({
        copy: z.string().describe("Information about the company's tour."),
    }),
    execute: async ({ context }) => {
        const result = await cirqueAgent.generate(
            `Answer the following question about the company's tour: ${context.copy}`,
        );
        return { copy: result.text };
    },
});
