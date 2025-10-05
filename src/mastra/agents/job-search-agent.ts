import { openai } from "@ai-sdk/openai";
import { Agent } from "@mastra/core/agent";
import { Memory } from "@mastra/memory";
import { LibSQLStore } from "@mastra/libsql";

import { jobSearchWorkflow } from "../workflows/job-search-workflow";

export const jobSearchAgent = new Agent({
    name: "Job Search Agent",
    description: "An agent to help users with job searching, resume optimization, and cover letter generation.",
    model: openai("gpt-4o-mini"),
    workflows: { jobSearchWorkflow },  
    instructions: `
      You are an expert job search assistant. 
      Before running any workflow, always ask the user for their current resume and the job description of the position they are applying for.
      Use the jobSearchWorkflow to help users optimize their resumes, and generate tailored cover letters.
        `,
    memory: new Memory({
        storage: new LibSQLStore({
            url: "file:job-search-agent-memory.db", // local file-system database. Location is relative to the output directory `.mastra/output`
        }),
    }),
});
