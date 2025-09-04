
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { ShedConfig, ShedPlan, FramingSchematics } from "../types";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const shedPlanSchema = {
  type: Type.OBJECT,
  properties: {
    buildingSteps: {
      type: Type.ARRAY,
      description: "A detailed list of step-by-step instructions for building the shed, from foundation to finishing touches.",
      items: { type: Type.STRING }
    },
    materialsList: {
      type: Type.ARRAY,
      description: "A comprehensive list of all materials needed, including lumber, fasteners, roofing, and siding, with quantities and notes.",
      items: {
        type: Type.OBJECT,
        properties: {
          item: { type: Type.STRING, description: "Name of the material or component (e.g., '2x4x8' Pressure-Treated Lumber)." },
          quantity: { type: Type.STRING, description: "The estimated quantity needed (e.g., '15 boards', '5 lbs')." },
          notes: { type: Type.STRING, description: "Additional details, such as usage (e.g., 'For floor frame')." }
        },
        required: ["item", "quantity", "notes"]
      }
    }
  },
  required: ["buildingSteps", "materialsList"]
};

const shedConfigSchema = {
    type: Type.OBJECT,
    properties: {
        width: { type: Type.INTEGER, description: "Estimated width in feet. Must be between 4 and 24." },
        depth: { type: Type.INTEGER, description: "Estimated depth in feet. Must be between 4 and 32." },
        height: { type: Type.INTEGER, description: "Estimated wall height in feet. Must be between 6 and 12." },
        roofStyle: { type: Type.STRING, enum: ['Gable', 'Lean-to', 'Gambrel', 'Saltbox'] },
        siding: { type: Type.STRING, enum: ['T1-11 Plywood', 'Vinyl', 'Wood Lap', 'Metal'] },
        roofing: { type: Type.STRING, enum: ['Asphalt Shingles', 'Metal', 'Cedar Shakes'] },
    },
};

export const analyzeShedImages = async (images: { mimeType: string, data: string }[]): Promise<Partial<ShedConfig>> => {
    const imageParts = images.map(image => ({
        inlineData: {
            mimeType: image.mimeType,
            data: image.data,
        },
    }));

    const prompt = `
        You are an architectural analyst. Analyze the provided image(s) of a shed. 
        Based on visual details, estimate its specifications. 
        Provide your response as a JSON object matching the provided schema. 
        The valid options for roofStyle are 'Gable', 'Lean-to', 'Gambrel', 'Saltbox'.
        The valid options for siding are 'T1-11 Plywood', 'Vinyl', 'Wood Lap', 'Metal'.
        The valid options for roofing are 'Asphalt Shingles', 'Metal', 'Cedar Shakes'.
        Estimate dimensions in feet, adhering to the min/max values in the schema description.
        If a property cannot be reasonably determined from the image(s), omit it from the JSON response.
        Prioritize information from the most prominent or clearest shed if multiple are visible.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: prompt }, ...imageParts] },
            config: {
                responseMimeType: "application/json",
                responseSchema: shedConfigSchema,
                temperature: 0.1,
            },
        });

        const jsonString = response.text;
        if (!jsonString) {
          throw new Error("The AI returned an empty response. The images might be unclear or violate content policy.");
        }
        const config = JSON.parse(jsonString);

        return config as Partial<ShedConfig>;
    } catch (error) {
        console.error("Error analyzing shed images:", error);
        if (error instanceof SyntaxError) {
             throw new Error("The AI returned an invalid response. Please try again.");
        }
        throw new Error(error instanceof Error ? error.message : "An unknown error occurred during image analysis.");
    }
};

const generateDiagram = async (
    config: ShedConfig,
    images: { mimeType: string; data: string }[],
    diagramName: string,
    diagramDetails: string,
    is3D: boolean = false
): Promise<string> => {
    const prompt = `
      You are an expert architectural drafter. Your task is to create a single, clean, black-and-white framing diagram in the style of a professional blueprint. Use clear, thin black lines on a solid white background.

      **MANDATORY OVERALL SPECIFICATIONS - Adherence is CRITICAL:**
      - Overall Shed Width: ${config.width} feet
      - Overall Shed Depth: ${config.depth} feet
      - Wall Height: ${config.height} feet
      - Roof Style: ${config.roofStyle}
      
      **IMPORTANT - DISTINGUISH ENCLOSED vs. OVERALL DIMENSIONS:**
      The overall dimensions above may include open areas like porches. When creating 2D WALL ELEVATIONS and the FLOOR PLAN, you MUST draw them for the main ENCLOSED building area only.
      Analyze the user-provided images to determine the dimensions of the enclosed structure. For example, if the total depth is 16ft but 6ft of that is a porch, the enclosed side wall elevations must be drawn with a length of 10ft. The dimensions of the walls must match the dimensions of the enclosed building's floor plan.

      **DIAGRAM TO GENERATE: ${diagramName}**
      
      **VIEW STYLE:**
      ${is3D ? `Generate a 3D wireframe-style rendering of the OVERALL structure from a three-quarter perspective.` : `Generate a 2D elevation or plan view.`}

      **DIAGRAM-SPECIFIC INSTRUCTIONS:**
      ${diagramDetails}

      **DESIGN REFERENCE (Doors & Windows):**
      Analyze the user-provided images to determine the placement, style, and approximate size of doors and windows. Accurately reflect this layout in your drawing for the relevant wall. If no specific features are visible for a wall, draw a standard wall with no openings.

      **CONTENT REQUIREMENTS:**
      - Only show framing elements (studs, plates, headers, rafters, joists, etc.).
      - Do not include siding, sheathing, or roofing material.
      - ${!is3D ? `Include clear dimension callouts for all overall measurements (e.g., total wall length, wall height) and indicate standard stud spacing (e.g., '16" O.C.'). The callouts MUST be accurate and reflect the dimensions of the ENCLOSED structure.` : ''}

      Before generating the final image, double-check your work to ensure all dimensions and proportions are precise according to the specifications, paying close attention to the distinction between overall and enclosed dimensions. Errors in dimensions are unacceptable.
    `;

    const imageParts = images.map(image => ({
        inlineData: { mimeType: image.mimeType, data: image.data },
    }));
    const contents = { parts: [{ text: prompt }, ...imageParts] };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents,
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    const parts = response.candidates?.[0]?.content?.parts;
    let imageData: string | undefined;

    if (parts) {
        for (const part of parts) {
            if (part.inlineData) {
                imageData = part.inlineData.data;
                break; 
            }
        }
    }

    if (imageData) {
        return imageData;
    }
    
    console.error(`Failed to find image data for '${diagramName}'. Full response:`, JSON.stringify(response, null, 2));
    const textResponse = parts?.map(p => p.text).filter(Boolean).join(' ');
    if (textResponse) {
      throw new Error(`The AI failed to generate the '${diagramName}' diagram. Reason: ${textResponse}`);
    }

    throw new Error(`The AI failed to generate the '${diagramName}' diagram.`);
};


export const generateShedPlan = async (config: ShedConfig, images: { mimeType: string, data: string }[]): Promise<ShedPlan> => {
  const planPromise = (async () => {
    const systemInstruction = `You are an expert architect specializing in designing outdoor structures. Your purpose is to generate comprehensive, safe, and practical building plans for custom sheds suitable for DIY builders. All your output must be in a structured JSON format that strictly adheres to the provided schema. The plans should include step-by-step instructions and a complete materials list.`;
    const userPrompt = `
      Please generate a building plan for a shed with these specifications:
      - Dimensions: ${config.width}' Width x ${config.depth}' Depth x ${config.height}' Wall Height
      - Roof Style: ${config.roofStyle}
      - Siding Material: ${config.siding}
      - Roofing Material: ${config.roofing}
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: shedPlanSchema,
        temperature: 0.2,
      },
    });
    
    const jsonString = response.text;
    if (!jsonString) {
        throw new Error("The AI returned an empty response for the building plan. This may be due to a content filter, please adjust your specifications and try again.");
    }
    
    const plan = JSON.parse(jsonString);
    if (!plan.buildingSteps || !plan.materialsList) {
        throw new Error("Received incomplete plan data from the API.");
    }
    return plan;
  })();

  const schematicsPromise = (async (): Promise<FramingSchematics> => {
    const diagramConfigs = [
        { name: 'summary', title: '3D Framing Summary', details: `Show the complete skeletal structure of the OVERALL building, including any open porches. The overall structure must be exactly ${config.width}' wide, ${config.depth}' deep, with ${config.height}' high walls.`, is3D: true },
        { name: 'frontWall', title: 'Front Wall Elevation', details: `This is a 2D elevation of the front wall framing of the ENCLOSED structure. Its length must correspond to the main building's width of ${config.width} ft.` },
        { name: 'backWall', title: 'Back Wall Elevation', details: `This is a 2D elevation of the back wall framing of the ENCLOSED structure. Its length must correspond to the main building's width of ${config.width} ft.` },
        { name: 'leftWall', title: 'Left Side Wall Elevation', details: `This is a 2D elevation of a side wall framing of the ENCLOSED structure. Its length must correspond to the main building's ENCLOSED depth, which you will determine from the images (the overall depth is ${config.depth} ft).` },
        { name: 'rightWall', title: 'Right Side Wall Elevation', details: `This is a 2D elevation of the other side wall framing of the ENCLOSED structure. Its length must correspond to the main building's ENCLOSED depth.` },
        { name: 'floor', title: 'Floor Framing Plan', details: `This is a top-down plan view of the floor frame for the ENCLOSED part of the building only. Analyze the images to determine the correct enclosed dimensions. The frame should be ${config.width}' wide by the enclosed depth. Show floor joists and rim joists.` },
        { name: 'roof', title: 'Roof Framing Plan', details: `This is a top-down plan view of the roof framing for the OVERALL structure, designed to cover the full ${config.width}' by ${config.depth}' footprint. Show rafters and any central ridge board based on the '${config.roofStyle}' style.` },
    ];

    const promises = diagramConfigs.map(d => generateDiagram(config, images, d.title, d.details, d.is3D));
    const results = await Promise.all(promises);

    return diagramConfigs.reduce((acc, d, index) => {
        acc[d.name as keyof FramingSchematics] = results[index];
        return acc;
    }, {} as FramingSchematics);
  })();

  try {
    const [planData, schematicsData] = await Promise.all([planPromise, schematicsPromise]);
    
    return {
      ...planData,
      framingSchematics: schematicsData,
    } as ShedPlan;

  } catch (error) {
    console.error("Error generating shed plan:", error);
    if (error instanceof SyntaxError) {
        throw new Error("The AI returned an invalid response. Please try again.");
    }
    throw new Error(error instanceof Error ? error.message : "An unknown error occurred while generating the plan.");
  }
};