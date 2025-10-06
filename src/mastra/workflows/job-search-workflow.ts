import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { readFileSync } from 'fs';
import { join } from 'path';const loadResumeStep = createStep({
    id: 'load-resume',
    description: 'Loads the resume content from a markdown file',
    inputSchema: z.object({
        jobDescription: z.string().describe("The job description for the position the user is applying for."),
        resumeFilePath: z.string().optional().describe("Optional path to the resume markdown file. Defaults to './resume.md' if not provided."),
    }),
    outputSchema: z.object({
        jobDescription: z.string().describe("The job description for the position the user is applying for."),
        resume: z.string().describe("The loaded resume content."),
    }),
    execute: async ({ inputData }) => {
        const { jobDescription, resumeFilePath } = inputData;
        
        // Default resume file path if not provided
        const filePath = resumeFilePath || './resume.md';
        
        try {
            // Load the resume content from the markdown file
            const resume = readFileSync(filePath, 'utf-8');
            
            if (!resume.trim()) {
                throw new Error(`Resume file at '${filePath}' is empty`);
            }
            
            return {
                jobDescription,
                resume: resume.trim(),
            };
        } catch (error) {
            if (error instanceof Error && error.message.includes('ENOENT')) {
                throw new Error(`Resume file not found at '${filePath}'. Please ensure the file exists or provide a valid resumeFilePath.`);
            }
            throw error;
        }
    }
});
                    
const evaluateFitStep = createStep({
    id: 'evaluate-fit',
    description: 'Evaluates how well the user fits with the job description based on their resume',
    inputSchema: z.object({
        jobDescription: z.string().describe("The job description for the position the user is applying for."),
        resume: z.string().describe("The user's resume content."),
    }),
    outputSchema: z.object({
        jobDescription: z.string().describe("The job description for the position the user is applying for."),
        resume: z.string().describe("The user's resume content."),
        fitScore: z.number().describe("A score from 0-100 indicating how well the user fits the job requirements."),
        strengths: z.array(z.string()).describe("Areas where the user's experience aligns well with the job requirements."),
        gaps: z.array(z.string()).describe("Areas where the user may lack experience or skills for the job."),
        recommendations: z.array(z.string()).describe("Specific recommendations to improve the fit or highlight relevant experience."),
        overallAssessment: z.string().describe("A comprehensive assessment of the user's fit for the position."),
    }),
    execute: async ({ inputData, mastra }) => {
        const { jobDescription, resume } = inputData;
        const agent = mastra?.getAgent('jobFitEvaluationAgent');
        if (!agent) {
            throw new Error('Job Fit Evaluation agent not found');
        }
        const response = await agent.stream([
            {
                role: 'user',
                content: `Evaluate how well this candidate fits the job description. Provide your response in the following structured format:

**FIT SCORE:** [number from 0-100]

**STRENGTHS:**
- [strength 1]
- [strength 2]
- [strength 3]

**GAPS:**
- [gap 1]
- [gap 2]
- [gap 3]

**RECOMMENDATIONS:**
- [recommendation 1]
- [recommendation 2]
- [recommendation 3]

**OVERALL ASSESSMENT:**
[Detailed assessment paragraph]

Job Description:
${jobDescription}

Resume:
${resume}

Please follow the exact format above with the headers and bullet points.`,
            }
        ]);

        let responseText = '';
        for await (const chunk of response.textStream) {
            process.stdout.write(chunk);
            responseText += chunk;
        }

        // Parse the response to extract structured data
        const fitScoreMatch = responseText.match(/\*\*FIT SCORE:\*\*\s*(\d+)/i);
        const fitScore = fitScoreMatch ? parseInt(fitScoreMatch[1]) : 50;

        const strengthsMatch = responseText.match(/\*\*STRENGTHS:\*\*([\s\S]*?)\*\*GAPS:\*\*/i);
        const strengths = strengthsMatch 
            ? strengthsMatch[1].split('\n')
                .filter(line => line.trim().startsWith('-'))
                .map(line => line.replace(/^-\s*/, '').trim())
                .filter(line => line.length > 0)
            : ["Analysis could not be parsed"];

        const gapsMatch = responseText.match(/\*\*GAPS:\*\*([\s\S]*?)\*\*RECOMMENDATIONS:\*\*/i);
        const gaps = gapsMatch 
            ? gapsMatch[1].split('\n')
                .filter(line => line.trim().startsWith('-'))
                .map(line => line.replace(/^-\s*/, '').trim())
                .filter(line => line.length > 0)
            : ["Analysis could not be parsed"];

        const recommendationsMatch = responseText.match(/\*\*RECOMMENDATIONS:\*\*([\s\S]*?)\*\*OVERALL ASSESSMENT:\*\*/i);
        const recommendations = recommendationsMatch 
            ? recommendationsMatch[1].split('\n')
                .filter(line => line.trim().startsWith('-'))
                .map(line => line.replace(/^-\s*/, '').trim())
                .filter(line => line.length > 0)
            : ["Analysis could not be parsed"];

        const assessmentMatch = responseText.match(/\*\*OVERALL ASSESSMENT:\*\*([\s\S]*?)$/i);
        const overallAssessment = assessmentMatch 
            ? assessmentMatch[1].trim()
            : responseText;

        return {
            jobDescription,
            resume,
            fitScore,
            strengths,
            gaps,
            recommendations,
            overallAssessment,
        };
    }
});

const tuneResumeStep = createStep({
    id: 'tune-resume',
    description: 'Helps the user optimize their resume for a specific job application',
    inputSchema: z.object({
        jobDescription: z.string().describe("The job description for the position the user is applying for."),
        resume: z.string().describe("The user's resume content."),
        fitScore: z.number().describe("The fit score from the evaluation step."),
        strengths: z.array(z.string()).describe("Strengths identified in the evaluation."),
        gaps: z.array(z.string()).describe("Gaps identified in the evaluation."),
        recommendations: z.array(z.string()).describe("Recommendations from the evaluation."),
        overallAssessment: z.string().describe("A comprehensive assessment of the user's fit for the position."),
    }),
    outputSchema: z.object({
        jobDescription: z.string().describe("The job description for the position the user is applying for."),
        resume: z.string().describe("The user's resume content."),
        fitScore: z.number().describe("The fit score from the evaluation step."),
        strengths: z.array(z.string()).describe("Strengths identified in the evaluation."),
        gaps: z.array(z.string()).describe("Gaps identified in the evaluation."),
        recommendations: z.array(z.string()).describe("Recommendations from the evaluation."),
        overallAssessment: z.string().describe("A comprehensive assessment of the user's fit for the position."),
        optimizedResume: z.string().describe("The optimized resume content."),
    }),
    execute: async ({ inputData, mastra }) => {
        const { jobDescription, resume, fitScore, strengths, gaps, recommendations, overallAssessment } = inputData;
        const agent = mastra?.getAgent('resumeAgent');
        if (!agent) {
            throw new Error('Resume agent not found');
        }
        
        // Add safety checks and fallbacks
        const safeStrengths = Array.isArray(strengths) ? strengths : [];
        const safeGaps = Array.isArray(gaps) ? gaps : [];
        const safeRecommendations = Array.isArray(recommendations) ? recommendations : [];
        const safeFitScore = typeof fitScore === 'number' ? fitScore : 0;
        
        const response = await agent.stream([
            {
                role: 'user',
                content: `Optimize the following resume for the job description provided. Use the evaluation insights to guide your optimization.

Job Description:
${jobDescription}

Resume:
${resume}

Evaluation Insights:
- Fit Score: ${safeFitScore}/100
- Strengths: ${safeStrengths.length > 0 ? safeStrengths.join(', ') : 'To be identified and highlighted'}
- Areas to improve: ${safeGaps.length > 0 ? safeGaps.join(', ') : 'None identified'}
- Recommendations: ${safeRecommendations.length > 0 ? safeRecommendations.join('; ') : 'Focus on general optimization'}

Focus on highlighting the strengths and addressing the gaps where possible.`,
            }
        ]);

        let responseText = '';
        for await (const chunk of response.textStream) {
            process.stdout.write(chunk);
            responseText += chunk;
        }
        return { 
            jobDescription,
            resume,
            fitScore,
            strengths,
            gaps,
            recommendations,
            overallAssessment,
            optimizedResume: responseText 
        };
    }
});

const generateCoverLetterStep = createStep({
    id: 'generate-cover-letter',
    description: 'Generates a tailored cover letter based on the job description and optimized resume',
    inputSchema: z.object({
        jobDescription: z.string().describe("The job description for the position the user is applying for."),
        resume: z.string().describe("The user's resume content."),
        fitScore: z.number().describe("The fit score from the evaluation step."),
        strengths: z.array(z.string()).describe("Strengths identified in the evaluation."),
        gaps: z.array(z.string()).describe("Gaps identified in the evaluation."),
        recommendations: z.array(z.string()).describe("Recommendations from the evaluation."),
        overallAssessment: z.string().describe("A comprehensive assessment of the user's fit for the position."),
        optimizedResume: z.string().describe("The optimized resume content."),
    }),
    outputSchema: z.object({
        coverLetter: z.string().describe("The generated cover letter."),
    }),
    execute: async ({ inputData, mastra }) => {
        const { jobDescription, optimizedResume, fitScore, strengths, gaps } = inputData;
        const agent = mastra?.getAgent('coverLetterAgent');
        if (!agent) {
            throw new Error('Cover Letter agent not found');
        }
        
        // Add safety checks and fallbacks
        const safeStrengths = Array.isArray(strengths) ? strengths : [];
        const safeGaps = Array.isArray(gaps) ? gaps : [];
        const safeFitScore = typeof fitScore === 'number' ? fitScore : 0;
        
        const response = await agent.stream([
            {
                role: 'user',
                content: `Create a compelling cover letter based on the following information:

Job Description:
${jobDescription}

Optimized Resume:
${optimizedResume}

Evaluation Insights:
- Fit Score: ${safeFitScore}/100
- Key Strengths: ${safeStrengths.length > 0 ? safeStrengths.join(', ') : 'To be highlighted in cover letter'}
- Areas to Address: ${safeGaps.length > 0 ? safeGaps.join(', ') : 'None identified'}

Use these insights to craft a cover letter that emphasizes the candidate's strengths and addresses any potential concerns about gaps in experience.`,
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
        resumeFilePath: z.string().optional().describe("Optional path to the resume markdown file. Defaults to './resume.md' if not provided."),
    }),
    outputSchema: z.object({
        fitScore: z.number().describe("A score from 0-100 indicating how well the user fits the job requirements."),
        strengths: z.array(z.string()).describe("Areas where the user's experience aligns well with the job requirements."),
        gaps: z.array(z.string()).describe("Areas where the user may lack experience or skills for the job."),
        recommendations: z.array(z.string()).describe("Specific recommendations to improve the fit or highlight relevant experience."),
        overallAssessment: z.string().describe("A comprehensive assessment of the user's fit for the position."),
        optimizedResume: z.string().describe("The optimized resume content."),
        coverLetter: z.string().describe("The generated cover letter."),
    }),
})
.then(loadResumeStep)
.then(evaluateFitStep)
.then(tuneResumeStep)
.then(generateCoverLetterStep);

jobSearchWorkflow.commit();         

export { jobSearchWorkflow };
    