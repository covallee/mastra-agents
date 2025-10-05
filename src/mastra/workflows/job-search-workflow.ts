import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';                    

const tuneResumeStep = createStep({
    id: 'tune-resume',
    description: 'Helps the user optimize their resume for a specific job application',
    inputSchema: z.object({
        jobDescription: z.string().describe("The job description for the position the user is applying for."),
        resume: z.string().describe("The user's resume content."),
    }),
    outputSchema: z.object({
        optimizedResume: z.string().describe("The optimized resume content."),
    }),
    execute: async ({ inputData, mastra }) => {
        const { jobDescription, resume } = inputData;
        const agent = mastra?.getAgent('resumeAgent');
        if (!agent) {
            throw new Error('Resume agent not found');
        }
        const response = await agent.stream([
            {
                role: 'user',
                content: `Optimize the following resume for the job description provided.\n\nJob Description:\n${jobDescription}\n\nResume:\n${resume}`,
            }
        ]);

        let responseText = '';
        for await (const chunk of response.textStream) {
            process.stdout.write(chunk);
            responseText += chunk;
        }
        return { optimizedResume: responseText };
    }
});

const generateCoverLetterStep = createStep({
    id: 'generate-cover-letter',
    description: 'Generates a tailored cover letter based on the job description and optimized resume',
    inputSchema: z.object({
        jobDescription: z.string().describe("The job description for the position the user is applying for."),
        optimizedResume: z.string().describe("The optimized resume content."),
    }),
    outputSchema: z.object({
        coverLetter: z.string().describe("The generated cover letter."),
    }),
    execute: async ({ inputData, mastra }) => {
        const { jobDescription, optimizedResume } = inputData;
        const agent = mastra?.getAgent('coverLetterAgent');
        if (!agent) {
            throw new Error('Cover Letter agent not found');
        }
        const response = await agent.stream([
            {
                role: 'user',
                content: `Create a cover letter based on the following job description and optimized resume.\n\nJob Description:\n${jobDescription}\n\nOptimized Resume:\n${optimizedResume}`,
            }
        ]);

        let responseText = '';
        for await (const chunk of response.textStream) {
            process.stdout.write(chunk);
            responseText += chunk;
        }
        return { coverLetter: responseText };
    }
});

const jobSearchWorkflow = createWorkflow({
    id: 'job-search-workflow',
    inputSchema: z.object({
        jobDescription: z.string().describe("The job description for the position the user is applying for."),
        resume: z.string().describe("The user's resume content."),
    }),
    outputSchema: z.object({
        optimizedResume: z.string().describe("The optimized resume content."),
        coverLetter: z.string().describe("The generated cover letter."),
    }),
})
.then(tuneResumeStep)
.then(generateCoverLetterStep);

jobSearchWorkflow.commit();         

export { jobSearchWorkflow };
    