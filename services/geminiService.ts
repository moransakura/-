
import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from "@google/genai";

// Standardizing Gemini API calls following @google/genai guidelines
export const callGeminiAPI = async (promptText: string, jsonMode = true) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Configure safety settings to be permissive for creative writing context
  // This prevents the game from breaking due to false positives in combat or dramatic scenarios
  const safetySettings = [
    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  ];

  const config: any = {
    temperature: 0.9,
    topP: 0.95,
    safetySettings: safetySettings,
  };

  if (jsonMode) {
    config.responseMimeType = "application/json";
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: promptText,
    config,
  });

  const text = response.text || "";
  return jsonMode ? text.replace(/```json/g, '').replace(/```/g, '').trim() : text;
};

// Image to text generation for character appearance
export const describeImageAppearance = async (base64Image: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const imagePart = {
    inlineData: {
      mimeType: 'image/jpeg',
      data: base64Image.split(',')[1] || base64Image,
    },
  };
  
  const textPart = {
    text: "请以武侠风、唯美的中文笔触，描述这张图片中人物的容貌、穿着和气质。要求：描述要细致且富有古风韵味，适合作为武侠RPG角色的描述。字数控制在60-100字左右。只需返回描述文字。"
  };

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: { parts: [imagePart, textPart] },
  });

  return response.text || "容颜如画，气质出尘，行走江湖间自有一番风采。";
};

// Image generation using Imagen 4
export const generateImage = async (prompt: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateImages({
    model: 'imagen-4.0-generate-001',
    prompt: `Traditional Chinese ink wash and anime art style blend: ${prompt}. High quality, detailed, 2D illustration.`,
    config: {
      numberOfImages: 1,
      aspectRatio: '1:1',
      outputMimeType: 'image/png'
    },
  });

  const base64 = response.generatedImages[0].image.imageBytes;
  return `data:image/png;base64,${base64}`;
};
