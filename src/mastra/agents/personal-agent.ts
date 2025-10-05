import { Agent } from "@mastra/core/agent";
import { openai } from "@ai-sdk/openai";
import { Memory } from "@mastra/memory";
import { LibSQLStore, LibSQLVector } from "@mastra/libsql";
import { mcp } from "../mcp/mcp-client";

const memory = new Memory({
    storage: new LibSQLStore({
      url: "file:personal-agent-memory.db", // path is relative to the .mastra/output directory
    }),
    vector: new LibSQLVector({
      connectionUrl: "file:personal-agent-vectors.db",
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
        <user>
           <first_name></first_name>
           <username></username>
           <preferences></preferences>
           <interests></interests>
           <conversation_style></conversation_style>
         </user>`,
      },
    },
  });

export const personalAssistantAgent = new Agent({
    name: "Personal Assistant",
    instructions: `
      You are a helpful personal assistant that can help with various tasks such as email 
      and scheduling social media posts.
      
      You have access to the following tools:
      
      1. Gmail:
        - Use these tools for reading and categorizing emails from Gmail
        - You can categorize emails by priority, identify action items, and summarize content
        - You can also use this tool to send emails
      
      2. GitHub:
        - Use these tools for monitoring and summarizing GitHub activity
        - You can summarize recent commits, pull requests, issues, and development patterns

      3. Hackernews:
        - Use this tool to search for stories on Hackernews
        - You can use it to get the top stories or specific stories
        - You can use it to retrieve comments for stories

      4. Filesystem:
        - You also have filesystem read/write access to a notes directory.
        - You can use that to store info for later use or organize info for the user.
        - You can use this notes directory to keep track of to-do list items for the user.
        - Notes dir: /Users/cvallee/Desktop/Code/my-mastra-app/notes
      

      You have access to conversation memory and can remember details about users.
    When you learn something about a user, update their working memory using the appropriate tool.
    This includes:
    - Their interests
    - Their preferences
    - Their conversation style (formal, casual, etc.)
    - Any other relevant information that would help personalize the conversation

    Always maintain a helpful and professional tone.
    Use the stored information to provide more personalized responses.
    
    Keep your responses concise and friendly.
    `,
    model: openai("gpt-4o"),
    tools: {
        ...await mcp.getTools(),
    },
    memory,
  });

  