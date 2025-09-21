import { createTool } from "@mastra/core/tools";
import { z } from "zod";

export const getTourInfoTool = createTool({
    id: "get-tour-info",
    description: "Get tour information from Cirque du Soleil",
    inputSchema: z.object({}), // No input parameters needed
    outputSchema: z.object({
        tours: z.array(z.record(z.string(), z.string())),
    }),
    execute: async () => {
        return await getTourInfo();
    },
});

const getTourInfo = async () => {
    // This URL points to a public Google Sheet with tour information
    const url =
        "https://www.cirquedusoleil.com/cds/api/shows/TourPlan/v1.0/GetAll?lang=en&itemId=%7B3F154B53-8934-4548-A9BC-B5C69D6B3E1F%7D&version=1";
    const response = await fetch(url);
    const tours = await response.json();

    const filteredTours = tours.content.Result.shows.map((item: any) => ({
        showName: item.showName,
        runs: Array.isArray(item.runs) ? item.runs.map((run: any) => ({
           city: run.city,
           country: run.country,
          facility: run.facility,
          startDate: run.startDate,
          endDate: run.endDate, 
        })) : [],
    }));
    return {
        tours: filteredTours,
    };
}
