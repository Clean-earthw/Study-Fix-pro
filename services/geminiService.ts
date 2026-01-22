
import { GoogleGenAI, Type } from "@google/genai";
import { AspectRatio, InfographicPrompt } from "../types";

const IMAGE_MODEL = 'gemini-2.5-flash-image';
const TEXT_MODEL = 'gemini-3-flash-preview';

export const splitStudyMaterial = async (text: string): Promise<InfographicPrompt[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: `Analyze this study material. Determine if it covers one central topic or multiple distinct sub-topics. 
               Break it down into 1 to 5 distinct, high-impact visual segments. 
               For each segment, write a detailed prompt for an image generator to create an educational infographic.
               Include key headers, bullet points, and diagram descriptions in the prompt.
               
               Material: ${text.substring(0, 18000)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "A short, descriptive title for this specific infographic." },
            prompt: { type: Type.STRING, description: "Detailed visual and text instructions for the infographic generator." }
          },
          required: ["title", "prompt"]
        }
      }
    }
  });

  try {
    const data = JSON.parse(response.text || "[]");
    return data;
  } catch (e) {
    console.error("Failed to parse split material", e);
    return [{ title: "Main Topic", prompt: response.text || "Create an infographic of the material." }];
  }
};

export const generateInfographic = async (
  prompt: string, 
  aspectRatio: AspectRatio,
  base64Image?: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const contents: any[] = [];
  
  if (base64Image) {
    contents.push({
      inlineData: {
        data: base64Image.split(',')[1],
        mimeType: 'image/png'
      }
    });
    contents.push({ text: `Update this study infographic with these new notes or style changes: ${prompt}. Keep it educational and clear.` });
  } else {
    contents.push({ text: `Create a professional educational study infographic. 
                           Content to visualize: ${prompt}. 
                           Aspect ratio ${aspectRatio}. 
                           Use a clean, academic layout with high contrast, clear headers, and minimalist diagrams.` });
  }

  const response = await ai.models.generateContent({
    model: IMAGE_MODEL,
    contents: { parts: contents },
    config: {
      imageConfig: {
        aspectRatio: aspectRatio
      }
    }
  });

  if (!response.candidates || response.candidates.length === 0) {
    throw new Error("No image generated.");
  }

  const imagePart = response.candidates[0].content.parts.find(p => p.inlineData);
  if (!imagePart || !imagePart.inlineData) {
    throw new Error("Invalid API response format.");
  }

  return `data:image/png;base64,${imagePart.inlineData.data}`;
};
