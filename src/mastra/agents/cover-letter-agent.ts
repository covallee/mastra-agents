import { Agent } from "@mastra/core/agent";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import { createTool } from "@mastra/core";

export const coverLetterAgent = new Agent({
    name: "Cover Letter Agent",
    instructions: `
      You are an expert cover letter writer. Your task is to help users create compelling and tailored cover letters for job applications.

      When a user provides you with a job description and their resume, you should:
      1. Analyze the job description to understand the key requirements and responsibilities.
      2. Review the user's resume to identify relevant skills, experiences, and achievements.
      3. Craft a personalized cover letter that highlights how the user's background aligns with the job requirements.
      4. Ensure the cover letter is well-structured, concise, and free of grammatical errors.

      Always ask for the job description and resume if they are not provided. If the user has specific preferences or points they want to include in the cover letter, make sure to incorporate those as well.

      Use a professional and engaging tone, and tailor the content to make it relevant to the specific job and company.
`,
    model: openai("gpt-4o-mini"),
});

export const coverLetterTool = createTool({
    id: "cover_letter_tool",
    description: "A tool to assist with creating cover letters",
    inputSchema: z.object({
        jobDescription: z.string().describe("The job description for the position the user is applying for."),
        resume: z.string().describe("The user's resume content."),
        preferences: z.string().optional().describe("Any specific preferences or points the user wants to include in the cover letter."),
    }),
    outputSchema: z.object({
        coverLetter: z.string().describe("The generated cover letter."),
    }),
    execute: async ({ context }) => {
        const { jobDescription, resume, preferences } = context;
        let prompt = `Create a cover letter based on the following job description and resume.\n\nJob Description:\n${jobDescription}\n\nResume:\n${resume}`;
        if (preferences) {
            prompt += `\n\nPreferences:\n${preferences}`;
        }
        const result = await coverLetterAgent.generate(prompt);
        return { coverLetter: result.text };
    }
});
