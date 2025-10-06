
import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { LibSQLStore } from '@mastra/libsql';
import { weatherWorkflow } from './workflows/weather-workflow';
import { weatherAgent } from './agents/weather-agent';
import { financialAgent } from './agents/financial-agent';
import { personalAssistantAgent } from './agents/personal-agent';
import { memoryAgent } from './agents';
import { learningAssistantAgent } from './agents/learning-agent';
import { contentWorkflow, aiContentWorkflow, parallelAnalysisWorkflow, conditionalWorkflow } from './workflows/content-workflow';
import { contentAgent } from './agents/content-agent';
import { cirqueAgent } from './agents/cirque-agent';
import { cirqueSupportAgent } from './agents/cirque-support-agent';
import { cirqueHistoryAgent } from './agents/cirque-history-agent';
import { cirqueOrchestreAgent } from './agents/cirque-orchestre-agent';
import { resumeAgent } from './agents/resume-agent';
import { jobSearchWorkflow } from './workflows/job-search-workflow';
import { jobSearchAgent } from './agents/job-search-agent';
import { coverLetterAgent } from './agents/cover-letter-agent';
import { jobFitEvaluationAgent } from './agents/job-fit-evaluation-agent';
import { PgVector } from '@mastra/pg';

// const pgVector = new PgVector({   connectionString: process.env.POSTGRES_CONNECTION_STRING!, });

export const mastra = new Mastra({
  workflows: { weatherWorkflow,
    contentWorkflow,
    aiContentWorkflow,
    parallelAnalysisWorkflow,
    conditionalWorkflow,
    jobSearchWorkflow
  },
  agents: { weatherAgent,
    financialAgent,
    personalAssistantAgent,
    memoryAgent,
    learningAssistantAgent,
    contentAgent,
    cirqueAgent,
    cirqueSupportAgent,
    cirqueHistoryAgent,
    cirqueOrchestreAgent,
    resumeAgent,
    jobSearchAgent,
    coverLetterAgent,
    jobFitEvaluationAgent
  },
  storage: new LibSQLStore({
    // stores telemetry, evals, ... into memory storage, if it needs to persist, change to file:../mastra.db
    url: ":memory:",
  }),
  // vectors: { pgVector },
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
});
