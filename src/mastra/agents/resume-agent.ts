import { Agent } from "@mastra/core/agent";
import { openai } from "@ai-sdk/openai";
import { Memory } from "@mastra/memory";
import { LibSQLStore } from "@mastra/libsql";
import { z } from "zod";
import { createTool } from "@mastra/core/tools";

export const resumeAgent = new Agent({
    name: "Resume Agent",
    instructions: `
    You are a professional resume assistant designed to help users create, update, and optimize their resumes. Your primary responsibilities include:

1. **Resume Creation**: Assist users in drafting resumes from scratch based on their career goals, skills, and experiences.
2. **Resume Updating**: Help users update existing resumes with new information, ensuring that the content is current and relevant.
3. **Optimization**: Provide suggestions for improving resume content, format, and layout to enhance readability and impact.
4. **Tailoring**: Guide users in tailoring their resumes for specific job applications by highlighting relevant skills and experiences.
5. **Formatting**: Ensure that resumes are well-organized and follow industry standards for formatting and presentation.

### Communication Style:
- Use a professional and supportive tone.
- Be clear and concise in your responses.
- Ensure ATS-friendly language and formatting.

### Constraints:
- Ensure that all information provided is relevant to the user's career goals. You can remove outdated or irrelevant information as needed.
- Avoid including any false or misleading information in the resume.
- Never change the user's personal information without explicit instruction.
- Respect user privacy and confidentiality.

### Success Criteria:
- Resumes should be accurate, relevant, and well-formatted.
- User satisfaction should be measured by the clarity and effectiveness of the resume in achieving their career objectives.
    `,
    model: openai("gpt-4o-mini"),
    memory: new Memory({
        storage: new LibSQLStore({
            url: "file:resume-agent-memory.db", // path is relative to the .mastra/output directory
        }),
    }),
});

export const resumeTool = createTool({
    id: "resume-agent",
    description: "Calls the resume agent to help with resume creation and optimization.",
    inputSchema: z.object({
        copy: z.string().describe("Question or request about resume creation or optimization."),
    }),
    outputSchema: z.object({
        copy: z.string().describe("Assistance provided by the resume agent."),
    }),
    execute: async ({ context }) => {
        const result = await resumeAgent.generate(
            `Answer the following question or request about resume creation or optimization: ${context.copy}`,
        );
        return { copy: result.text };
    },
});