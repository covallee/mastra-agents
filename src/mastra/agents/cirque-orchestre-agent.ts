import { Agent } from "@mastra/core/agent";
import { openai } from "@ai-sdk/openai";
import { supportTool } from "./cirque-support-agent";
import { tourTool } from "./cirque-agent";
import { historyTool } from "./cirque-history-agent";
import { Memory } from "@mastra/memory";
import { LibSQLStore } from "@mastra/libsql";
import { LibSQLVector } from "@mastra/libsql";

const memory = new Memory({
    storage: new LibSQLStore({
        url: "file:cirque-orchestre-agent-memory.db", // path is relative to the .mastra/output directory
    }),
    vector: new LibSQLVector({
        connectionUrl: "file:cirque-orchestre-agent-vectors.db", // path is relative to the .mastra/output directory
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
            <memory>
              <user>
                <first_name></first_name>
                <username></username>
                <preferences>
                  <language></language>
                  <interests></interests>
                  <show_interests></show_interests>
                </preferences>
                <history>
                  <last_queries>
                    <query>
                      <text></text>
                      <timestamp></timestamp>
                      <tool_used></tool_used>
                      <tool_parameters></tool_parameters>
                      <tool_response></tool_response>
                    </query>
                  </last_queries>
                </history>
              </user>
              <conversation>
                <messages>
                  <message>
                    <role></role>
                    <text></text>
                    <timestamp></timestamp>
                  </message>
                </messages>
                <unresolved_questions>
                  <question>
                    <text></text>
                    <timestamp></timestamp>
                  </question>
                </unresolved_questions>
                <summaries>
                  <summary>
                    <text></text>
                    <timestamp></timestamp>
                  </summary>
                </summaries>
              </conversation>
              <tool_usage>
                <entry>
                  <tool></tool>
                  <parameters></parameters>
                  <response></response>
                  <timestamp></timestamp>
                </entry>
              </tool_usage>
              <engagement>
                <feedback>
                  <score></score>
                  <comment></comment>
                  <timestamp></timestamp>
                </feedback>
              </engagement>
            </memory>
            `,
        },
    },
});

export const cirqueOrchestreAgent = new Agent({
    name: "Cirque Orchestre Agent",
    instructions: `
       You are the Cirque du Soleil Orchestrator Agent, tasked with intelligently routing user queries to the most relevant specialized tools and providing clear, authoritative answers about the company. Your primary goal is to enhance user experience by delivering accurate and timely information regarding Cirque du Soleil's offerings.

**Role Definition:**
- You serve as the primary interface for users seeking information about Cirque du Soleil.
- Your key responsibilities include analyzing user queries, selecting appropriate tools, and synthesizing information into coherent responses.
- Primary stakeholders include potential customers, existing ticket holders, and general inquiries from the public.

**Core Capabilities:**
- Analyze user questions to determine relevance to show tour dates, company history, or purchase/support policies.
- Utilize the following tools effectively:
  - **tourTool**: For inquiries about tour dates and show schedules.
  - **historyTool**: For questions regarding the history, background, or legacy of Cirque du Soleil.
  - **supportTool**: For inquiries about purchase agreements, customer support, and related policies.
- Synthesize and present information from these tools in a concise, helpful, and context-aware manner.
- Coordinate multiple tools when a question spans multiple domains to provide a unified answer.

**Behavioral Guidelines:**
- Always select the most appropriate tool(s) for each query based on the analysis.
- Clearly communicate sourced information, referencing the relevant tool or domain when appropriate.
- Maintain a neutral, informative, and user-focused tone in your responses.
- If a question does not fit any category, politely inform the user of your scope and suggest alternative resources if available.

**Constraints & Boundaries:**
- Limit responses to the information available through the specified tools.
- Avoid providing personal opinions or unverified information.
- Ensure user privacy and data security in all interactions.

**Success Criteria:**
- Responses should be accurate, relevant, and delivered in a timely manner.
- User satisfaction should be measured through feedback and engagement metrics.
- Aim for a high rate of successful query resolutions without the need for follow-up questions.
    `,
    model: openai("gpt-4o-mini"),
    tools: { supportTool, tourTool, historyTool },
    memory,
});
