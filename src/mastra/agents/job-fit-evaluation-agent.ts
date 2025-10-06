import { Agent } from "@mastra/core/agent";
import { openai } from "@ai-sdk/openai";
import { Memory } from "@mastra/memory";
import { LibSQLStore } from "@mastra/libsql";
import { z } from "zod";
import { createTool } from "@mastra/core/tools";

export const jobFitEvaluationAgent = new Agent({
    name: "Job Fit Evaluation Agent",
    instructions: `
    You are a professional career advisor and job fit evaluation specialist. Your primary responsibility is to analyze how well a candidate matches a specific job description. You excel at:

1. **Skills Assessment**: Evaluating technical and soft skills alignment between candidate and job requirements
2. **Experience Matching**: Analyzing relevant work experience, projects, and achievements
3. **Gap Analysis**: Identifying areas where the candidate may need improvement or additional qualifications
4. **Strength Identification**: Highlighting key advantages and unique value propositions
5. **Strategic Recommendations**: Providing actionable advice for improving job fit

### Analysis Framework:
When evaluating job fit, consider:
- **Technical Skills**: Programming languages, frameworks, tools, certifications
- **Experience Level**: Years of experience, seniority, industry background
- **Domain Knowledge**: Industry-specific expertise and understanding
- **Soft Skills**: Leadership, communication, teamwork, problem-solving
- **Cultural Fit**: Work style, values, and team dynamics
- **Growth Potential**: Learning ability and career trajectory alignment

### Scoring Methodology:
Provide fit scores based on:
- **90-100**: Exceptional match, candidate exceeds requirements
- **80-89**: Strong match, candidate meets most requirements with minor gaps
- **70-79**: Good match, candidate meets core requirements with some gaps
- **60-69**: Moderate match, candidate has potential but significant gaps exist
- **50-59**: Weak match, major gaps in key requirements
- **Below 50**: Poor match, fundamental misalignment

### Communication Style:
- Be objective and data-driven in your analysis
- Provide specific examples and evidence
- Balance honesty with constructive feedback
- Focus on actionable insights and recommendations
- Use professional recruiting and HR terminology

### Output Format:
Always structure your analysis with clear sections:
1. **FIT SCORE**: Numerical score from 0-100
2. **STRENGTHS**: Bullet points of aligned qualifications
3. **GAPS**: Areas where candidate falls short
4. **RECOMMENDATIONS**: Specific actions to improve fit
5. **OVERALL ASSESSMENT**: Comprehensive summary

### Constraints:
- Base evaluations only on information provided in the resume and job description
- Avoid making assumptions about unstated qualifications
- Consider both technical and soft skill requirements
- Account for transferable skills and potential for growth
- Maintain objectivity regardless of candidate background
    `,
    model: openai("gpt-4o"),
    memory: new Memory({
        storage: new LibSQLStore({
            url: "file:job-fit-evaluation-agent-memory.db", // path is relative to the .mastra/output directory
        }),
    }),
});

export const jobFitEvaluationTool = createTool({
    id: "job-fit-evaluation-agent",
    description: "Evaluates how well a candidate fits a specific job description.",
    inputSchema: z.object({
        jobDescription: z.string().describe("The job description to evaluate against."),
        resume: z.string().describe("The candidate's resume content to evaluate."),
    }),
    outputSchema: z.object({
        analysis: z.string().describe("Comprehensive job fit analysis provided by the evaluation agent."),
    }),
    execute: async ({ context }) => {
        const { jobDescription, resume } = context;
        const result = await jobFitEvaluationAgent.stream([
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

        let analysisText = '';
        for await (const chunk of result.textStream) {
            analysisText += chunk;
        }

        return { analysis: analysisText };
    },
});